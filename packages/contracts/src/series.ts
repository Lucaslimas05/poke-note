import type { z } from 'zod';

import type { GameResult } from './enums.ts';

/**
 * Regras da série (quantidade de jogos, série decidida, resultado), puras e sem dependência de banco.
 * O app usa para saber quando parar de pedir jogos e mostrar o placar ao vivo;
 * a API usa para validar a entrada e gravar `Match.result`. Uma regra, um lugar.
 */

export type BestOf = 1 | 3;

export type SeriesGame = { result: GameResult };

export type Series = {
  bestOf: BestOf;
  endedOnTime: boolean;
  games: readonly SeriesGame[];
};

export type SeriesScore = { wins: number; losses: number; ties: number };

export type SeriesIssue = { path: (string | number)[]; message: string };

/** Vitórias necessárias para vencer uma MD3. */
export const MD3_WINS_NEEDED = 2;

/** Quantidade máxima de jogos por formato. */
export const MAX_GAMES: Record<BestOf, number> = { 1: 1, 3: 3 };

/** Placar da série ("2-1"): vitórias, derrotas e empates de jogo. */
export function seriesScore(games: readonly SeriesGame[]): SeriesScore {
  const score: SeriesScore = { wins: 0, losses: 0, ties: 0 };
  for (const game of games) {
    if (game.result === 'WIN') score.wins++;
    else if (game.result === 'LOSS') score.losses++;
    else score.ties++;
  }
  return score;
}

/** Alguém já chegou às vitórias necessárias (só faz sentido em MD3). */
function hasWinner(score: SeriesScore): boolean {
  return score.wins >= MD3_WINS_NEEDED || score.losses >= MD3_WINS_NEEDED;
}

/**
 * A série acabou e não cabe mais nenhum jogo.
 * MD1: depois do único jogo. MD3: quando alguém chega a 2 vitórias ou no 3º jogo.
 */
export function isSeriesOver(series: Pick<Series, 'bestOf' | 'games'>): boolean {
  const { bestOf, games } = series;
  if (games.length >= MAX_GAMES[bestOf]) return true;
  return bestOf === 3 && hasWinner(seriesScore(games));
}

/** Lista os problemas da série. Vazia = série válida. */
export function getSeriesIssues(series: Series): SeriesIssue[] {
  const { bestOf, endedOnTime, games } = series;
  const issues: SeriesIssue[] = [];

  // MD1 tem exatamente 1 jogo; MD3 tem de 1 a 3.
  if (games.length < 1 || games.length > MAX_GAMES[bestOf]) {
    issues.push({
      path: ['games'],
      message: bestOf === 1 ? 'MD1 tem exatamente 1 jogo' : 'MD3 tem de 1 a 3 jogos',
    });
    return issues;
  }

  if (bestOf === 1) {
    // Tempo esgotado em MD1 grava o jogo como TIE.
    if (endedOnTime && games[0]?.result !== 'TIE') {
      issues.push({
        path: ['endedOnTime'],
        message: 'Tempo esgotado em MD1 exige o jogo como empate',
      });
    }
    return issues;
  }

  // Nenhum jogo depois que a série foi decidida.
  for (let i = 1; i < games.length; i++) {
    if (hasWinner(seriesScore(games.slice(0, i)))) {
      issues.push({
        path: ['games', i],
        message: `Jogo ${i + 1} registrado depois de a série já estar decidida`,
      });
      return issues;
    }
  }

  // Tempo esgotado só vale se ninguém chegou a 2 vitórias.
  if (endedOnTime && hasWinner(seriesScore(games))) {
    issues.push({
      path: ['endedOnTime'],
      message: 'Tempo esgotado não vale numa série já decidida',
    });
  }

  return issues;
}

/** `superRefine` dos schemas de partida: converte os problemas da série em issues do Zod. */
export function validateSeries(series: Series, ctx: z.RefinementCtx): void {
  for (const issue of getSeriesIssues(series)) {
    ctx.addIssue({ code: 'custom', path: issue.path, message: issue.message });
  }
}

/**
 * Resultado da série, calculado sempre na API e gravado em `Match.result`.
 * Supõe série válida (ver `getSeriesIssues`).
 * - MD1: o resultado do único jogo (com tempo esgotado, o jogo já é TIE).
 * - MD3: quem tiver mais vitórias de jogo vence; vitórias iguais, TIE.
 *   Cobre 2-0 e 2-1, e também o tempo esgotado com 1-0 (vence quem tem a vitória)
 *   ou 1-1 (empate). Jogos empatados não contam para nenhum lado.
 */
export function computeSeriesResult(series: Series): GameResult {
  if (series.bestOf === 1) {
    return series.endedOnTime ? 'TIE' : (series.games[0]?.result ?? 'TIE');
  }

  const { wins, losses } = seriesScore(series.games);
  if (wins > losses) return 'WIN';
  if (losses > wins) return 'LOSS';
  return 'TIE';
}
