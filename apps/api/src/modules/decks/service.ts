import {
  winRate,
  type Deck as DeckDto,
  type DeckInput,
  type DeckListQuery,
  type DeckListResponse,
  type DeckUpdateInput,
  type RecordSummary,
} from '@pokenote/contracts';

import type { Archetype, Deck, Prisma, PrismaClient } from '../../generated/prisma/client.js';
import { AppError } from '../../lib/errors.js';
import { paginate } from '../../lib/pagination.js';
import { assertActiveArchetype, toArchetypeRef } from '../archetypes/service.js';

type DeckWithArchetype = Deck & { archetype: Archetype };

const EMPTY_SUMMARY: RecordSummary = { total: 0, wins: 0, losses: 0, ties: 0, winRate: 0 };

function toDeck(deck: DeckWithArchetype, summary: RecordSummary = EMPTY_SUMMARY): DeckDto {
  return {
    id: deck.id,
    name: deck.name,
    listText: deck.listText,
    archetype: toArchetypeRef(deck.archetype),
    archivedAt: deck.archivedAt,
    isActive: deck.isActive,
    createdAt: deck.createdAt,
    updatedAt: deck.updatedAt,
    summary,
  };
}

/**
 * Resumo V-D-E de vários decks numa consulta agregada só.
 * Nunca uma consulta por deck nem `include` de partidas.
 * Conta só partidas com resultado: as em andamento ficam de fora.
 */
async function summariesByDeck(
  prisma: PrismaClient,
  userId: string,
  deckIds: string[],
): Promise<Map<string, RecordSummary>> {
  const map = new Map<string, RecordSummary>();
  if (deckIds.length === 0) return map;

  const rows = await prisma.match.groupBy({
    by: ['deckId', 'result'],
    where: { userId, deletedAt: null, deckId: { in: deckIds }, result: { not: null } },
    _count: { _all: true },
  });

  for (const { deckId, result, _count } of rows) {
    const s = map.get(deckId) ?? { ...EMPTY_SUMMARY };
    if (result === 'WIN') s.wins += _count._all;
    else if (result === 'LOSS') s.losses += _count._all;
    else s.ties += _count._all;
    s.total += _count._all;
    map.set(deckId, s);
  }
  for (const s of map.values()) s.winRate = winRate(s.wins, s.total);
  return map;
}

/** Deck do usuário, ainda não excluído; de outro usuário ou excluído responde 404. */
async function findOwnedDeck(prisma: PrismaClient, userId: string, id: string): Promise<Deck> {
  const deck = await prisma.deck.findFirst({ where: { id, userId, deletedAt: null } });
  if (!deck) throw new AppError('NOT_FOUND', 'Deck não encontrado');
  return deck;
}

/**
 * Garante que o deck é do usuário, não foi excluído nem arquivado (deck arquivado não entra em
 * partida nova nem em troca de deck); senão, erro no campo informado.
 */
export async function assertActiveDeck(
  prisma: PrismaClient,
  userId: string,
  id: string,
  path = '/deckId',
): Promise<void> {
  const found = await prisma.deck.findFirst({
    where: { id, userId, deletedAt: null, archivedAt: null },
    select: { id: true },
  });
  if (!found) {
    throw new AppError('VALIDATION_ERROR', 'Dados inválidos', [
      { path, message: 'Deck não encontrado ou arquivado' },
    ]);
  }
}

/**
 * Garante que o deck é do usuário e não foi excluído, arquivado ou não (filtros de consulta, como
 * as estatísticas); senão, erro no campo informado.
 */
export async function assertOwnedDeck(
  prisma: PrismaClient,
  userId: string,
  id: string,
  path = '/deckId',
): Promise<void> {
  const found = await prisma.deck.findFirst({
    where: { id, userId, deletedAt: null },
    select: { id: true },
  });
  if (!found) {
    throw new AppError('VALIDATION_ERROR', 'Dados inválidos', [
      { path, message: 'Deck não encontrado' },
    ]);
  }
}

/**
 * Garante o deck ativo: se o usuário não tem nenhum, o deck não arquivado mais recente vira o
 * ativo (sem deck não arquivado, fica sem). Chamar dentro da transação de toda operação que pode
 * deixar o usuário sem ativo: criar, arquivar, desarquivar e excluir deck. Quem arquiva ou exclui
 * o ativo desmarca `isActive` no mesmo update, antes desta chamada.
 */
async function ensureActiveDeck(tx: Prisma.TransactionClient, userId: string): Promise<void> {
  const active = await tx.deck.findFirst({
    where: { userId, isActive: true },
    select: { id: true },
  });
  if (active) return;

  const next = await tx.deck.findFirst({
    where: { userId, deletedAt: null, archivedAt: null },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    select: { id: true },
  });
  if (next) await tx.deck.update({ where: { id: next.id }, data: { isActive: true } });
}

async function withSummary(
  prisma: PrismaClient,
  userId: string,
  deck: DeckWithArchetype,
): Promise<DeckDto> {
  const summaries = await summariesByDeck(prisma, userId, [deck.id]);
  return toDeck(deck, summaries.get(deck.id));
}

export async function listDecks(
  prisma: PrismaClient,
  userId: string,
  query: DeckListQuery,
): Promise<DeckListResponse> {
  const where = {
    userId,
    deletedAt: null,
    ...(query.includeArchived ? {} : { archivedAt: null }),
  };
  const page = await paginate(query, {
    findMany: (args) =>
      prisma.deck.findMany({
        where,
        include: { archetype: true },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        ...args,
      }),
    count: () => prisma.deck.count({ where }),
  });

  const summaries = await summariesByDeck(
    prisma,
    userId,
    page.items.map((d) => d.id),
  );
  return { ...page, items: page.items.map((d) => toDeck(d, summaries.get(d.id))) };
}

export async function createDeck(
  prisma: PrismaClient,
  userId: string,
  input: DeckInput,
): Promise<DeckDto> {
  await assertActiveArchetype(prisma, input.archetypeId);
  const deck = await prisma.$transaction(async (tx) => {
    const { id } = await tx.deck.create({
      data: {
        userId,
        name: input.name,
        archetypeId: input.archetypeId,
        listText: input.listText || null,
      },
    });
    // Primeiro deck (ou nenhum ativo): o novo vira o ativo.
    await ensureActiveDeck(tx, userId);
    return tx.deck.findUniqueOrThrow({ where: { id }, include: { archetype: true } });
  });
  return toDeck(deck);
}

export async function updateDeck(
  prisma: PrismaClient,
  userId: string,
  id: string,
  input: DeckUpdateInput,
): Promise<DeckDto> {
  const current = await findOwnedDeck(prisma, userId, id);
  if (input.archetypeId !== undefined && input.archetypeId !== current.archetypeId) {
    await assertActiveArchetype(prisma, input.archetypeId);
  }

  const deck = await prisma.$transaction(async (tx) => {
    await tx.deck.update({
      where: { id },
      data: {
        name: input.name,
        archetypeId: input.archetypeId,
        // "" limpa a lista; ausente mantém.
        listText: input.listText === undefined ? undefined : input.listText || null,
        // Arquivar de novo mantém a data original.
        archivedAt:
          input.archived === undefined
            ? undefined
            : input.archived
              ? (current.archivedAt ?? new Date())
              : null,
        // Deck arquivado nunca é o ativo.
        isActive: input.archived ? false : undefined,
      },
    });
    // Arquivar o ativo passa o posto ao mais recente; desarquivar sem ativo torna este o ativo.
    if (input.archived !== undefined) await ensureActiveDeck(tx, userId);
    return tx.deck.findUniqueOrThrow({ where: { id }, include: { archetype: true } });
  });
  return withSummary(prisma, userId, deck);
}

/**
 * Torna o deck o ativo do usuário, desmarcando o anterior. Deck arquivado não pode ser o ativo.
 * Ativar o que já é o ativo não muda nada.
 */
export async function activateDeck(
  prisma: PrismaClient,
  userId: string,
  id: string,
): Promise<DeckDto> {
  const current = await findOwnedDeck(prisma, userId, id);
  if (current.archivedAt) {
    throw new AppError('VALIDATION_ERROR', 'Dados inválidos', [
      { path: '/id', message: 'Deck arquivado não pode ser o ativo' },
    ]);
  }

  if (!current.isActive) {
    // Desmarca antes de marcar: o índice único parcial não aceita dois ativos nem por um instante.
    await prisma.$transaction([
      prisma.deck.updateMany({ where: { userId, isActive: true }, data: { isActive: false } }),
      prisma.deck.update({ where: { id }, data: { isActive: true } }),
    ]);
  }
  const deck = await prisma.deck.findUniqueOrThrow({ where: { id }, include: { archetype: true } });
  return withSummary(prisma, userId, deck);
}

/**
 * Soft delete do deck e das partidas dele, com o mesmo `deletedAt`, numa transação. Se era o
 * ativo, o deck não arquivado mais recente assume.
 */
export async function deleteDeck(prisma: PrismaClient, userId: string, id: string): Promise<void> {
  await findOwnedDeck(prisma, userId, id);
  const now = new Date();
  await prisma.$transaction(async (tx) => {
    await tx.match.updateMany({
      where: { userId, deckId: id, deletedAt: null },
      data: { deletedAt: now },
    });
    await tx.deck.update({ where: { id }, data: { deletedAt: now, isActive: false } });
    await ensureActiveDeck(tx, userId);
  });
}
