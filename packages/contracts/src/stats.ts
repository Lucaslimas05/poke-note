import { z } from 'zod';

import { QueryBoolean } from './common.ts';
import { StatsPeriod, StatsScope } from './enums.ts';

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

/** GET /stats?deckId=&scope=&period=&includeArchived= */
export const StatsQuery = z.object({
  deckId: z.uuid().optional(),
  scope: StatsScope.default('ALL'),
  period: StatsPeriod.default('ALL'),
  includeArchived: QueryBoolean.default(false),
});
export type StatsQuery = z.infer<typeof StatsQuery>;

const TurnOrderRow = z.object({ games: Count, wins: Count, winRate: Percent });

/** Visão geral, matchups e quem começa numa resposta só. */
export const StatsResponse = z.object({
  overview: RecordSummary,
  /** Ordenado por `total` decrescente. */
  matchups: z.array(
    RecordSummary.extend({
      archetypeId: z.uuid(),
      /** Em "Outro", o nome livre normalizado que agrupa a linha; nos demais, null. */
      customName: z.string().nullable(),
      name: z.string(),
      iconNames: z.array(z.string()),
      lowSample: z.boolean(),
    }),
  ),
  /** Por jogo (não por série), sem os jogos com "não sei". */
  turnOrder: z.object({
    goingFirst: TurnOrderRow,
    goingSecond: TurnOrderRow,
  }),
});
export type StatsResponse = z.infer<typeof StatsResponse>;
