import {
  isLowSample,
  NON_OFFICIAL_CONTEXTS,
  winRate,
  type GameResult,
  type MatchContext,
  type MatchupRow,
  type RecordSummary,
  type StatsMatchupsQuery,
  type StatsMatchupsResponse,
  type StatsOverviewQuery,
  type StatsOverviewResponse,
  type StatsQuery,
  type StatsTurnOrderResponse,
} from '@pokenote/contracts';

import { Prisma, type Archetype, type PrismaClient } from '../../generated/prisma/client.js';
import { paginate, type Page, type PageArgs } from '../../lib/pagination.js';
import { toArchetypeRef } from '../archetypes/service.js';
import { assertOwnedDeck } from '../decks/service.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const PERIOD_DAYS = { '30D': 30, '90D': 90 } as const;

/**
 * Filtros dos relatórios já resolvidos, num formato neutro. Traduzidos para o `where` do Prisma
 * (`toMatchWhere`) e para SQL (`toSqlWhere`, nas consultas que o `groupBy` não cobre), para as
 * duas formas filtrarem sempre as mesmas partidas.
 */
type StatsFilter = {
  userId: string;
  deckId?: string;
  /** Sem `deckId` e sem `includeArchived`: só partidas de decks não arquivados. */
  activeDecksOnly: boolean;
  contextIn?: MatchContext[];
  contextNotIn?: MatchContext[];
  since?: Date;
};

async function resolveFilter(
  prisma: PrismaClient,
  userId: string,
  query: StatsQuery,
): Promise<StatsFilter> {
  // Deck escolhido entra mesmo arquivado; o `includeArchived` só vale para "todos os decks".
  if (query.deckId) await assertOwnedDeck(prisma, userId, query.deckId);
  return {
    userId,
    deckId: query.deckId,
    activeDecksOnly: !query.deckId && !query.includeArchived,
    contextIn: query.scope === 'TRAINING' ? ['TRAINING'] : undefined,
    contextNotIn: query.scope === 'OFFICIAL' ? [...NON_OFFICIAL_CONTEXTS] : undefined,
    since:
      query.period === 'ALL'
        ? undefined
        : new Date(Date.now() - PERIOD_DAYS[query.period] * DAY_MS),
  };
}

/** Partidas do usuário, não excluídas, com os filtros. Não filtra o resultado. */
function toMatchWhere(f: StatsFilter): Prisma.MatchWhereInput {
  return {
    userId: f.userId,
    deletedAt: null,
    deckId: f.deckId,
    deck: f.activeDecksOnly ? { archivedAt: null } : undefined,
    context: f.contextIn
      ? { in: f.contextIn }
      : f.contextNotIn
        ? { notIn: f.contextNotIn }
        : undefined,
    playedAt: f.since ? { gte: f.since } : undefined,
  };
}

/** O mesmo filtro em SQL, sobre os aliases `m` ("Match") e `d` ("Deck"). */
function toSqlWhere(f: StatsFilter): Prisma.Sql {
  const conditions = [
    Prisma.sql`m."userId" = ${f.userId}::uuid`,
    Prisma.sql`m."deletedAt" IS NULL`,
  ];
  if (f.deckId) conditions.push(Prisma.sql`m."deckId" = ${f.deckId}::uuid`);
  if (f.activeDecksOnly) conditions.push(Prisma.sql`d."archivedAt" IS NULL`);
  if (f.contextIn) {
    conditions.push(Prisma.sql`m."context" = ANY(${f.contextIn}::"MatchContext"[])`);
  }
  if (f.contextNotIn) {
    conditions.push(Prisma.sql`NOT (m."context" = ANY(${f.contextNotIn}::"MatchContext"[]))`);
  }
  if (f.since) conditions.push(Prisma.sql`m."playedAt" >= ${f.since}`);
  return Prisma.join(conditions, ' AND ');
}

/** Partidas que contam por partida: só as com resultado (as em andamento ficam de fora). */
function finishedMatches(f: StatsFilter): Prisma.MatchWhereInput {
  return { ...toMatchWhere(f), result: { not: null } };
}

type ResultCount = { result: GameResult | null; count: number };

/** Soma as contagens por resultado num resumo V-D-E. */
function toRecordSummary(rows: ResultCount[]): RecordSummary {
  const summary: RecordSummary = { total: 0, wins: 0, losses: 0, ties: 0, winRate: 0 };
  for (const { result, count } of rows) {
    if (result === 'WIN') summary.wins += count;
    else if (result === 'LOSS') summary.losses += count;
    else if (result === 'TIE') summary.ties += count;
    else continue;
    summary.total += count;
  }
  summary.winRate = winRate(summary.wins, summary.total);
  return summary;
}

/**
 * Total, V-D-E e taxa de vitória. Por partida (`unit=MATCH`): partidas com resultado. Por jogo
 * (`unit=GAME`): os jogos de qualquer partida, com resultado ou em andamento.
 */
export async function getOverview(
  prisma: PrismaClient,
  userId: string,
  query: StatsOverviewQuery,
): Promise<StatsOverviewResponse> {
  const filter = await resolveFilter(prisma, userId, query);

  if (query.unit === 'GAME') {
    const rows = await prisma.game.groupBy({
      by: ['result'],
      where: { match: toMatchWhere(filter) },
      _count: { _all: true },
    });
    return toRecordSummary(rows.map((r) => ({ result: r.result, count: r._count._all })));
  }

  const rows = await prisma.match.groupBy({
    by: ['result'],
    where: finishedMatches(filter),
    _count: { _all: true },
  });
  return toRecordSummary(rows.map((r) => ({ result: r.result, count: r._count._all })));
}

/** Agrupa as contagens por arquétipo. */
function groupCounts(
  rows: { id: string | null; result: GameResult | null; count: number }[],
): Map<string, ResultCount[]> {
  const countsById = new Map<string, ResultCount[]>();
  for (const { id, result, count } of rows) {
    if (id === null) continue;
    const counts = countsById.get(id) ?? [];
    counts.push({ result, count });
    countsById.set(id, counts);
  }
  return countsById;
}

/** Monta as linhas na ordem da página, com o V-D-E de cada arquétipo. */
function toMatchupRows(
  ids: string[],
  countsById: Map<string, ResultCount[]>,
  archetypes: Archetype[],
): MatchupRow[] {
  const archetypeById = new Map(archetypes.map((a) => [a.id, a]));
  const items: MatchupRow[] = [];
  for (const id of ids) {
    const archetype = archetypeById.get(id);
    if (!archetype) continue;
    const summary = toRecordSummary(countsById.get(id) ?? []);
    items.push({
      ...summary,
      archetype: toArchetypeRef(archetype),
      lowSample: isLowSample(summary.total),
    });
  }
  return items;
}

type MatchupPage = {
  page: Omit<Page<unknown>, 'items'>;
  /** Ids dos arquétipos da página, na ordem. */
  ids: string[];
  counts: Map<string, ResultCount[]>;
};

/**
 * V-D-E por arquétipo do oponente, paginado, por partida ou por jogo (`unit`). Partidas sem
 * oponente ficam de fora; "Outro" é uma linha só; arquétipos desativados continuam aparecendo.
 * Ordem: n decrescente, desempate pelo id do arquétipo. Duas consultas:
 * 1. agrupa só por arquétipo, ordenado e paginado: define quais arquétipos estão na página;
 * 2. agrupa por arquétipo e resultado, só com os ids da página: monta o V-D-E de cada linha.
 */
export async function getMatchups(
  prisma: PrismaClient,
  userId: string,
  query: StatsMatchupsQuery,
): Promise<StatsMatchupsResponse> {
  const filter = await resolveFilter(prisma, userId, query);
  const { page, ids, counts } =
    query.unit === 'GAME'
      ? await gameMatchups(prisma, filter, query)
      : await matchMatchups(prisma, filter, query);
  if (ids.length === 0) return { ...page, items: [] };

  const archetypes = await prisma.archetype.findMany({ where: { id: { in: ids } } });
  return { ...page, items: toMatchupRows(ids, counts, archetypes) };
}

/** Matchups por partida, com `groupBy` do Prisma: partidas com resultado e com oponente. */
async function matchMatchups(
  prisma: PrismaClient,
  filter: StatsFilter,
  query: StatsMatchupsQuery,
): Promise<MatchupPage> {
  const where: Prisma.MatchWhereInput = {
    ...finishedMatches(filter),
    opponentArchetypeId: { not: null },
  };

  const { items: groups, ...page } = await paginate(query, {
    findMany: (args) =>
      prisma.match.groupBy({
        by: ['opponentArchetypeId'],
        where,
        _count: { opponentArchetypeId: true },
        orderBy: [{ _count: { opponentArchetypeId: 'desc' } }, { opponentArchetypeId: 'asc' }],
        ...args,
      }),
    // O Prisma não tem count distinct: o total é a quantidade de grupos, sem `take`.
    count: async () => (await prisma.match.groupBy({ by: ['opponentArchetypeId'], where })).length,
  });

  const ids = groups.map((g) => g.opponentArchetypeId).filter((id): id is string => id !== null);
  if (ids.length === 0) return { page, ids, counts: new Map() };

  const rows = await prisma.match.groupBy({
    by: ['opponentArchetypeId', 'result'],
    where: { ...where, opponentArchetypeId: { in: ids } },
    _count: { _all: true },
  });
  const counts = groupCounts(
    rows.map((r) => ({ id: r.opponentArchetypeId, result: r.result, count: r._count._all })),
  );
  return { page, ids, counts };
}

/** Jogos com a partida e o deck, para o SQL dos matchups por jogo. */
const GAMES_FROM = Prisma.sql`
  FROM "Game" g
  JOIN "Match" m ON m."id" = g."matchId"
  JOIN "Deck" d ON d."id" = m."deckId"`;

/**
 * Matchups por jogo, em SQL: o `groupBy` do Prisma só agrupa por campos da própria tabela, e o
 * oponente fica na partida, não no jogo. Conta os jogos de qualquer partida com oponente, com
 * resultado ou em andamento.
 */
async function gameMatchups(
  prisma: PrismaClient,
  filter: StatsFilter,
  query: StatsMatchupsQuery,
): Promise<MatchupPage> {
  const where = Prisma.sql`${toSqlWhere(filter)} AND m."opponentArchetypeId" IS NOT NULL`;
  const limit = (args: PageArgs) =>
    args.take === undefined
      ? Prisma.empty
      : Prisma.sql`LIMIT ${args.take} OFFSET ${args.skip ?? 0}`;

  const { items: groups, ...page } = await paginate(query, {
    findMany: (args) => prisma.$queryRaw<{ id: string }[]>`
      SELECT m."opponentArchetypeId"::text AS id
      ${GAMES_FROM}
      WHERE ${where}
      GROUP BY m."opponentArchetypeId"
      ORDER BY COUNT(*) DESC, m."opponentArchetypeId" ASC
      ${limit(args)}`,
    // Aqui o SQL tem count distinct direto.
    count: async () => {
      const [row] = await prisma.$queryRaw<{ total: number }[]>`
        SELECT COUNT(DISTINCT m."opponentArchetypeId")::int AS total
        ${GAMES_FROM}
        WHERE ${where}`;
      return row?.total ?? 0;
    },
  });

  const ids = groups.map((g) => g.id);
  if (ids.length === 0) return { page, ids, counts: new Map() };

  const rows = await prisma.$queryRaw<{ id: string; result: GameResult; count: number }[]>`
    SELECT m."opponentArchetypeId"::text AS id, g."result"::text AS result, COUNT(*)::int AS count
    ${GAMES_FROM}
    WHERE ${where} AND m."opponentArchetypeId" = ANY(${ids}::uuid[])
    GROUP BY m."opponentArchetypeId", g."result"`;
  return { page, ids, counts: groupCounts(rows) };
}

/**
 * Taxa de vitória por jogo quando eu começo e quando o oponente começa, num `groupBy` só nos jogos
 * de qualquer partida (com resultado ou em andamento), como o `unit=GAME`. Jogos com "não sei"
 * ficam de fora; empate conta como não vitória.
 */
export async function getTurnOrder(
  prisma: PrismaClient,
  userId: string,
  query: StatsQuery,
): Promise<StatsTurnOrderResponse> {
  const filter = await resolveFilter(prisma, userId, query);
  const rows = await prisma.game.groupBy({
    by: ['wentFirst', 'result'],
    where: { wentFirst: { not: 'UNKNOWN' }, match: toMatchWhere(filter) },
    _count: { _all: true },
  });

  const response: StatsTurnOrderResponse = {
    goingFirst: { games: 0, wins: 0, winRate: 0 },
    goingSecond: { games: 0, wins: 0, winRate: 0 },
  };
  for (const row of rows) {
    const side = row.wentFirst === 'ME' ? 'goingFirst' : 'goingSecond';
    response[side].games += row._count._all;
    if (row.result === 'WIN') response[side].wins += row._count._all;
  }
  response.goingFirst.winRate =  winRate(response.goingFirst.wins, response.goingFirst.games)
  response.goingSecond.winRate =  winRate(response.goingSecond.wins, response.goingSecond.games)

  return response;
}
