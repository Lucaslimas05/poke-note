import { z } from 'zod';

import { ArchetypeRef } from './archetype.ts';
import { PageQuery, pageOf, QueryBoolean } from './common.ts';
import { StatsPeriod, StatsScope, StatsUnit, type MatchContext } from './enums.ts';

/** Abaixo disso a linha ganha o selo "poucos dados". */
export const LOW_SAMPLE_THRESHOLD = 5;

/** Vitórias ÷ total, em porcentagem inteira. Empate conta como não vitória. */
export function winRate(wins: number, total: number): number {
  return total > 0 ? Math.round((wins / total) * 100) : 0;
}

/** Amostra pequena demais para a porcentagem ser confiável. */
export function isLowSample(total: number): boolean {
  return total < LOW_SAMPLE_THRESHOLD;
}

const Count = z.int().nonnegative();
const Percent = z.int().min(0).max(100);

/** Totais V-D-E de um conjunto de partidas. Usado no resumo do deck e na visão geral. */
export const RecordSummary = z.object({
  total: Count,
  wins: Count,
  losses: Count,
  ties: Count,
  winRate: Percent,
});
export type RecordSummary = z.infer<typeof RecordSummary>;

/**
 * Filtros das três rotas de estatísticas: GET /stats/overview, /stats/matchups e /stats/turn-order.
 * Todas contam só partidas com resultado (as em andamento ficam de fora).
 * - `deckId`: só esse deck, arquivado ou não (o `includeArchived` não se aplica).
 * - `scope`: OFFICIAL = todos os contextos exceto TRAINING e OTHER.
 * - `period`: últimos 30 ou 90 dias pela data da partida, ou tudo.
 * - `includeArchived`: sem `deckId`, inclui as partidas dos decks arquivados.
 */
export const StatsQuery = z.object({
  deckId: z.uuid().optional(),
  scope: StatsScope.default('ALL'),
  period: StatsPeriod.default('ALL'),
  includeArchived: QueryBoolean.default(false),
});
export type StatsQuery = z.infer<typeof StatsQuery>;

/** Contextos que não contam como oficiais. */
export const NON_OFFICIAL_CONTEXTS = ['TRAINING', 'OTHER'] as const satisfies MatchContext[];

/**
 * Unidade de contagem, padrão MATCH. MATCH conta partidas com resultado; GAME conta os jogos de
 * qualquer partida (com resultado ou em andamento). Com GAME, `total` é o número de jogos.
 */
const UnitQuery = z.object({ unit: StatsUnit.default('MATCH') });

/** GET /stats/overview?(filtros de StatsQuery)&unit= */
export const StatsOverviewQuery = StatsQuery.extend(UnitQuery.shape);
export type StatsOverviewQuery = z.infer<typeof StatsOverviewQuery>;

/** GET /stats/overview: total, V-D-E e taxa de vitória, por partida ou por jogo (`unit`). */
export const StatsOverviewResponse = RecordSummary;
export type StatsOverviewResponse = z.infer<typeof StatsOverviewResponse>;

/**
 * Uma linha por arquétipo do oponente. Partidas sem oponente ficam de fora; todas as partidas
 * contra "Outro" formam uma linha só, qualquer que seja o nome livre.
 */
export const MatchupRow = RecordSummary.extend({
  archetype: ArchetypeRef,
  lowSample: z.boolean(),
});
export type MatchupRow = z.infer<typeof MatchupRow>;

/** GET /stats/matchups?(filtros de StatsQuery)&unit=&page=&limit=&inc_total= */
export const StatsMatchupsQuery = StatsQuery.extend(UnitQuery.shape).extend(PageQuery.shape);
export type StatsMatchupsQuery = z.infer<typeof StatsMatchupsQuery>;

/**
 * Ordenado por `total` decrescente, com desempate pelo id do arquétipo.
 * `total` da página (com `inc_total=true`) = quantos arquétipos foram enfrentados com os filtros.
 */
export const StatsMatchupsResponse = pageOf(MatchupRow);
export type StatsMatchupsResponse = z.infer<typeof StatsMatchupsResponse>;

const TurnOrderRow = z.object({ games: Count, wins: Count, winRate: Percent });

/**
 * GET /stats/turn-order: taxa de vitória por jogo (não por série) quando eu começo e quando o
 * oponente começa. Conta os jogos de qualquer partida (com resultado ou em andamento), mesmo sem
 * oponente; jogos com "não sei" ficam de fora.
 */
export const StatsTurnOrderResponse = z.object({
  goingFirst: TurnOrderRow,
  goingSecond: TurnOrderRow,
});
export type StatsTurnOrderResponse = z.infer<typeof StatsTurnOrderResponse>;
