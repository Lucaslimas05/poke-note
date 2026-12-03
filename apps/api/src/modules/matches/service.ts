import {
  computeSeriesResult,
  getAddGameIssues,
  getRemoveGameIssues,
  getSeriesIssues,
  OTHER_ARCHETYPE_SLUG,
  type BestOf,
  type Game as GameDto,
  type GameInput,
  type GameUpdateInput,
  type Match as MatchDto,
  type MatchCreateInput,
  type MatchListQuery,
  type MatchListResponse,
  type MatchUpdateInput,
  type Series,
  type SeriesIssue,
} from '@pokenote/contracts';

import { Prisma, type PrismaClient } from '../../generated/prisma/client.js';
import { AppError } from '../../lib/errors.js';
import { paginate } from '../../lib/pagination.js';
import { assertActiveArchetype, toArchetypeRef } from '../archetypes/service.js';
import { assertActiveDeck } from '../decks/service.js';

/** Relações que toda resposta de partida traz: deck com arquétipo, oponente e jogos em ordem. */
const MATCH_INCLUDE = {
  deck: { include: { archetype: true } },
  opponentArchetype: true,
  games: { orderBy: { index: 'asc' } },
} as const satisfies Prisma.MatchInclude;

type MatchFull = Prisma.MatchGetPayload<{ include: typeof MATCH_INCLUDE }>;

function toMatch(match: MatchFull): MatchDto {
  return {
    id: match.id,
    deck: {
      id: match.deck.id,
      name: match.deck.name,
      archetype: toArchetypeRef(match.deck.archetype),
    },
    opponentArchetype: match.opponentArchetype ? toArchetypeRef(match.opponentArchetype) : null,
    opponentCustomName: match.opponentCustomName,
    context: match.context,
    bestOf: toBestOf(match.bestOf),
    endedOnTime: match.endedOnTime,
    result: match.result,
    notes: match.notes,
    playedAt: match.playedAt,
    createdAt: match.createdAt,
    updatedAt: match.updatedAt,
    games: match.games.map((g) => ({
      index: g.index as GameDto['index'],
      result: g.result,
      wentFirst: g.wentFirst,
    })),
  };
}

/** O banco guarda `bestOf` como Int; a entrada só aceita 1 ou 3. */
function toBestOf(value: number): BestOf {
  return value === 1 ? 1 : 3;
}

function seriesOf(match: MatchFull): Series {
  return { bestOf: toBestOf(match.bestOf), endedOnTime: match.endedOnTime, games: match.games };
}

/** Converte os problemas da série em `VALIDATION_ERROR`, com `path` no formato dos erros do Zod. */
function throwIfIssues(issues: SeriesIssue[]): void {
  if (issues.length === 0) return;
  throw new AppError(
    'VALIDATION_ERROR',
    'Dados inválidos',
    issues.map((issue) => ({ path: `/${issue.path.join('/')}`, message: issue.message })),
  );
}

/** O nome livre só vale com o arquétipo "Outro". */
function assertCustomName(opponentSlug: string | null, customName: string | null): void {
  if (customName !== null && opponentSlug !== OTHER_ARCHETYPE_SLUG) {
    throw new AppError('VALIDATION_ERROR', 'Dados inválidos', [
      { path: '/opponentCustomName', message: 'Nome livre só vale com o arquétipo "Outro"' },
    ]);
  }
}

/** Partida do usuário, ainda não excluída, com as relações; senão, 404. */
async function findOwnedMatch(
  prisma: PrismaClient,
  userId: string,
  id: string,
): Promise<MatchFull> {
  const match = await prisma.match.findFirst({
    where: { id, userId, deletedAt: null },
    include: MATCH_INCLUDE,
  });
  if (!match) throw new AppError('NOT_FOUND', 'Partida não encontrada');
  return match;
}

/**
 * Só o último jogo pode ser alterado ou excluído: evita buracos na sequência e evita que corrigir
 * um jogo do meio invalide os seguintes. Jogo que não existe responde 404.
 */
function assertLastGame(match: MatchFull, index: number): void {
  if (index > match.games.length) throw new AppError('NOT_FOUND', 'Jogo não encontrado');
  if (index < match.games.length) {
    throw new AppError('VALIDATION_ERROR', 'Dados inválidos', [
      { path: '/index', message: 'Só o último jogo pode ser alterado ou excluído' },
    ]);
  }
}

export async function listMatches(
  prisma: PrismaClient,
  userId: string,
  query: MatchListQuery,
): Promise<MatchListResponse> {
  const where = {
    userId,
    deletedAt: null,
    deckId: query.deckId,
    opponentArchetypeId: query.opponentArchetypeId,
    context: query.context,
  };
  const page = await paginate(query, {
    findMany: (args) =>
      prisma.match.findMany({
        where,
        include: MATCH_INCLUDE,
        orderBy: [{ playedAt: 'desc' }, { id: 'desc' }],
        ...args,
      }),
    count: () => prisma.match.count({ where }),
  });
  return { ...page, items: page.items.map(toMatch) };
}

export async function getMatch(
  prisma: PrismaClient,
  userId: string,
  id: string,
): Promise<MatchDto> {
  return toMatch(await findOwnedMatch(prisma, userId, id));
}

/** Cria a partida sem jogos: fica em andamento (`result` vazio) até a série acabar. */
export async function createMatch(
  prisma: PrismaClient,
  userId: string,
  input: MatchCreateInput,
): Promise<MatchDto> {
  await assertActiveDeck(prisma, userId, input.deckId);
  const opponent = input.opponentArchetypeId
    ? await assertActiveArchetype(prisma, input.opponentArchetypeId, '/opponentArchetypeId')
    : null;
  assertCustomName(opponent?.slug ?? null, input.opponentCustomName ?? null);

  const match = await prisma.match.create({
    data: {
      userId,
      deckId: input.deckId,
      opponentArchetypeId: opponent?.id ?? null,
      opponentCustomName: input.opponentCustomName ?? null,
      context: input.context,
      bestOf: input.bestOf,
      endedOnTime: false,
      result: null,
      notes: input.notes || null,
      playedAt: input.playedAt ?? new Date(),
    },
    include: MATCH_INCLUDE,
  });
  return toMatch(match);
}

/**
 * Altera só os campos enviados. Trocar o formato ou o tempo esgotado revalida a série com os jogos
 * atuais, e o resultado é sempre recalculado.
 */
export async function updateMatch(
  prisma: PrismaClient,
  userId: string,
  id: string,
  input: MatchUpdateInput,
): Promise<MatchDto> {
  const current = await findOwnedMatch(prisma, userId, id);

  if (input.deckId !== undefined && input.deckId !== current.deckId) {
    await assertActiveDeck(prisma, userId, input.deckId);
  }

  // Oponente final: o enviado (null = não informado) ou o atual.
  let opponentId = current.opponentArchetypeId;
  let opponentSlug = current.opponentArchetype?.slug ?? null;
  if (input.opponentArchetypeId !== undefined && input.opponentArchetypeId !== opponentId) {
    const opponent =
      input.opponentArchetypeId === null
        ? null
        : await assertActiveArchetype(prisma, input.opponentArchetypeId, '/opponentArchetypeId');
    opponentId = opponent?.id ?? null;
    opponentSlug = opponent?.slug ?? null;
  }
  // Trocar o oponente sem mandar o nome livre apaga o nome antigo.
  const customName =
    input.opponentCustomName !== undefined
      ? input.opponentCustomName
      : opponentId !== current.opponentArchetypeId
        ? null
        : current.opponentCustomName;
  assertCustomName(opponentSlug, customName);

  const series: Series = {
    bestOf: input.bestOf ?? toBestOf(current.bestOf),
    endedOnTime: input.endedOnTime ?? current.endedOnTime,
    games: current.games,
  };
  throwIfIssues(getSeriesIssues(series));

  const match = await prisma.match.update({
    where: { id },
    data: {
      deckId: input.deckId,
      opponentArchetypeId: opponentId,
      opponentCustomName: customName,
      context: input.context,
      bestOf: series.bestOf,
      endedOnTime: series.endedOnTime,
      result: computeSeriesResult(series),
      // "" ou null limpa as notas; ausente mantém.
      notes: input.notes === undefined ? undefined : input.notes || null,
      playedAt: input.playedAt,
    },
    include: MATCH_INCLUDE,
  });
  return toMatch(match);
}

/** Soft delete; os jogos seguem a partida. */
export async function deleteMatch(prisma: PrismaClient, userId: string, id: string): Promise<void> {
  await findOwnedMatch(prisma, userId, id);
  await prisma.match.update({ where: { id }, data: { deletedAt: new Date() } });
}

/** Adiciona o próximo jogo (o número é a posição na série) e recalcula a partida. */
export async function addGame(
  prisma: PrismaClient,
  userId: string,
  id: string,
  input: GameInput,
): Promise<MatchDto> {
  const current = await findOwnedMatch(prisma, userId, id);
  const series = seriesOf(current);
  throwIfIssues(getAddGameIssues(series));
  const next: Series = { ...series, games: [...series.games, input] };
  throwIfIssues(getSeriesIssues(next));

  try {
    const [, match] = await prisma.$transaction([
      prisma.game.create({
        data: { matchId: id, index: next.games.length, ...input },
      }),
      prisma.match.update({
        where: { id },
        data: { result: computeSeriesResult(next) },
        include: MATCH_INCLUDE,
      }),
    ]);
    return toMatch(match);
  } catch (error) {
    // Dois jogos enviados ao mesmo tempo disputam o mesmo número.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new AppError('VALIDATION_ERROR', 'A partida mudou; atualize e tente de novo');
    }
    throw error;
  }
}

/** Altera o resultado ou quem começou, só no último jogo, e recalcula a partida. */
export async function updateGame(
  prisma: PrismaClient,
  userId: string,
  id: string,
  index: number,
  input: GameUpdateInput,
): Promise<MatchDto> {
  const current = await findOwnedMatch(prisma, userId, id);
  assertLastGame(current, index);

  const series = seriesOf(current);
  const games = current.games.map((g) => (g.index === index ? { ...g, ...input } : g));
  const next: Series = { ...series, games };
  throwIfIssues(getSeriesIssues(next));

  const [, match] = await prisma.$transaction([
    prisma.game.update({
      where: { matchId_index: { matchId: id, index } },
      data: { result: input.result, wentFirst: input.wentFirst },
    }),
    prisma.match.update({
      where: { id },
      data: { result: computeSeriesResult(next) },
      include: MATCH_INCLUDE,
    }),
  ]);
  return toMatch(match);
}

/**
 * Exclui o último jogo (de fato; jogo não tem soft delete) e recalcula a partida, que pode voltar
 * a ficar em andamento. Com tempo esgotado, o resultado é recalculado com os jogos que sobram.
 */
export async function deleteGame(
  prisma: PrismaClient,
  userId: string,
  id: string,
  index: number,
): Promise<MatchDto> {
  const current = await findOwnedMatch(prisma, userId, id);
  assertLastGame(current, index);

  const series = seriesOf(current);
  throwIfIssues(getRemoveGameIssues(series));
  const next: Series = { ...series, games: series.games.slice(0, -1) };

  const [, match] = await prisma.$transaction([
    prisma.game.delete({ where: { matchId_index: { matchId: id, index } } }),
    prisma.match.update({
      where: { id },
      data: { result: computeSeriesResult(next) },
      include: MATCH_INCLUDE,
    }),
  ]);
  return toMatch(match);
}
