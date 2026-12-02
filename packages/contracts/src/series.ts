import type { GameResult } from './enums.ts';

/**
 * Regras da série (quantidade de jogos, série decidida, tempo esgotado, resultado), puras e sem
 * dependência de banco. A partida é registrada jogo a jogo, então a série pode estar em andamento
 * (de 0 jogos até o fim). O app usa estas funções para saber quando parar de pedir jogos e mostrar
 * o placar ao vivo; a API usa para validar cada operação e gravar `Match.result`. Uma regra, um lugar.
 */

export type BestOf = 1 | 3;

export type SeriesGame = { result: GameResult };

export type Series = {
  bestOf: BestOf;
  endedOnTime: boolean;
  games: readonly SeriesGame[];
};

export type SeriesScore = { wins: number; losses: number; ties: number };

/** Problema de validação; `path` aponta o campo da partida que causou o problema. */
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
 * Os jogos já decidiram a série e não cabe mais nenhum jogo.
 * MD1: depois do único jogo. MD3: quando alguém chega a 2 vitórias ou no 3º jogo.
 * Não considera o tempo esgotado (ver `isSeriesFinished`).
 */
export function isSeriesOver(series: Pick<Series, 'bestOf' | 'games'>): boolean {
  const { bestOf, games } = series;
  if (games.length >= MAX_GAMES[bestOf]) return true;
  return bestOf === 3 && hasWinner(seriesScore(games));
}

/**
 * A partida terminou: os jogos decidiram a série ou a rodada acabou no tempo.
 * Falso = partida em andamento (`Match.result` vazio).
 */
export function isSeriesFinished(series: Series): boolean {
  return isSeriesOver(series) || (series.endedOnTime && series.games.length > 0);
}

/**
 * Lista os problemas de uma série em qualquer estado, inclusive em andamento. Vazia = válida.
 * A API monta o estado que a operação produziria (jogo alterado, formato novo, tempo esgotado)
 * e valida com esta função antes de gravar.
 */
export function getSeriesIssues(series: Series): SeriesIssue[] {
  const { bestOf, endedOnTime, games } = series;
  const issues: SeriesIssue[] = [];

  // Só acontece ao trocar o formato de uma partida que já tem jogos (ex.: MD3 com 2 jogos → MD1).
  if (games.length > MAX_GAMES[bestOf]) {
    issues.push({
      path: ['bestOf'],
      message: `A partida já tem ${games.length} jogos; MD${bestOf} aceita no máximo ${MAX_GAMES[bestOf]}`,
    });
    return issues;
  }

  // Nenhum jogo depois que a série foi decidida.
  if (bestOf === 3) {
    for (let i = 1; i < games.length; i++) {
      if (hasWinner(seriesScore(games.slice(0, i)))) {
        issues.push({
          path: ['games', i],
          message: `Jogo ${i + 1} registrado depois de a série já estar decidida`,
        });
        return issues;
      }
    }
  }

  if (!endedOnTime) return issues;

  if (games.length === 0) {
    issues.push({ path: ['endedOnTime'], message: 'Tempo esgotado exige ao menos 1 jogo' });
  } else if (bestOf === 1 && games[0]?.result !== 'TIE') {
    // Tempo esgotado em MD1: o jogo fica como empate.
    issues.push({
      path: ['endedOnTime'],
      message: 'Tempo esgotado em MD1 exige o jogo como empate',
    });
  } else if (bestOf === 3 && hasWinner(seriesScore(games))) {
    // Tempo esgotado em MD3 só vale se ninguém chegou a 2 vitórias.
    issues.push({
      path: ['endedOnTime'],
      message: 'Tempo esgotado não vale numa série já decidida',
    });
  }

  return issues;
}

/** Problemas para adicionar o próximo jogo. Vazia = pode adicionar. */
export function getAddGameIssues(series: Series): SeriesIssue[] {
  if (isSeriesFinished(series)) {
    return [{ path: ['games'], message: 'A partida já terminou; não cabe outro jogo' }];
  }
  return [];
}

/**
 * Problemas para excluir o último jogo. Vazia = pode excluir.
 * Com tempo esgotado marcado, o usuário desmarca antes de excluir.
 */
export function getRemoveGameIssues(series: Series): SeriesIssue[] {
  if (series.games.length === 0) {
    return [{ path: ['games'], message: 'A partida não tem jogos' }];
  }
  if (series.endedOnTime) {
    return [
      {
        path: ['endedOnTime'],
        message: 'Desmarque o tempo esgotado antes de excluir o jogo',
      },
    ];
  }
  return [];
}

/**
 * Resultado da série, calculado sempre na API e gravado em `Match.result`.
 * `null` = partida em andamento. Supõe série válida (ver `getSeriesIssues`).
 * - MD1: o resultado do único jogo (com tempo esgotado, empate).
 * - MD3: quem tiver mais vitórias de jogo vence; vitórias iguais, empate.
 *   Cobre 2-0 e 2-1, e também o tempo esgotado com 1-0 (vence quem tem a vitória)
 *   ou 1-1 (empate). Jogos empatados não contam para nenhum lado.
 */
export function computeSeriesResult(series: Series): GameResult | null {
  if (!isSeriesFinished(series)) return null;

  if (series.bestOf === 1) {
    return series.endedOnTime ? 'TIE' : (series.games[0]?.result ?? 'TIE');
  }

  const { wins, losses } = seriesScore(series.games);
  if (wins > losses) return 'WIN';
  if (losses > wins) return 'LOSS';
  return 'TIE';
}
