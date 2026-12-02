import { z } from 'zod';

/** Onde a partida aconteceu. */
export const MatchContext = z.enum([
  'TRAINING',
  'LOCAL_LEAGUE',
  'LEAGUE_CHALLENGE',
  'LEAGUE_CUP',
  'REGIONAL',
  'OTHER',
]);
export type MatchContext = z.infer<typeof MatchContext>;

/** Resultado de um jogo ou de uma série. */
export const GameResult = z.enum(['WIN', 'LOSS', 'TIE']);
export type GameResult = z.infer<typeof GameResult>;

/** Quem começou o jogo. */
export const WentFirst = z.enum(['ME', 'OPPONENT', 'UNKNOWN']);
export type WentFirst = z.infer<typeof WentFirst>;

/** Filtro de contexto nas estatísticas (OFFICIAL = tudo menos TRAINING e OTHER). */
export const StatsScope = z.enum(['ALL', 'TRAINING', 'OFFICIAL']);
export type StatsScope = z.infer<typeof StatsScope>;

/** Filtro de período nas estatísticas. */
export const StatsPeriod = z.enum(['30D', '90D', 'ALL']);
export type StatsPeriod = z.infer<typeof StatsPeriod>;

/** Unidade de contagem da visão geral e dos matchups: partidas (séries) ou jogos. */
export const StatsUnit = z.enum(['MATCH', 'GAME']);
export type StatsUnit = z.infer<typeof StatsUnit>;
