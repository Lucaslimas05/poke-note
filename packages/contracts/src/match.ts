import { z } from 'zod';

import { ArchetypeRef, CUSTOM_NAME_MAX } from './archetype.ts';
import { IsoDate, PageQuery, pageOf } from './common.ts';
import { GameResult, MatchContext, WentFirst } from './enums.ts';
import { MAX_GAMES } from './series.ts';

/**
 * A partida é registrada jogo a jogo: cria-se a partida sem jogos, os jogos entram um a um e o
 * oponente, as notas e o tempo esgotado podem ser preenchidos depois. As regras da série ficam em
 * `series.ts` e são aplicadas pela API a cada operação.
 */

/** Tolerância para o relógio do aparelho adiantado. */
export const PLAYED_AT_FUTURE_TOLERANCE_MS = 5 * 60 * 1000;

export const NOTES_MAX = 1000;

const BestOf = z.literal([1, 3]);

const OpponentArchetypeId = z.uuid();

/** Só faz sentido com o arquétipo "Outro"; a API confere. */
const OpponentCustomName = z
  .string()
  .trim()
  .min(1)
  .max(CUSTOM_NAME_MAX, `Máximo de ${CUSTOM_NAME_MAX} caracteres`);

const Notes = z.string().trim().max(NOTES_MAX, `Máximo de ${NOTES_MAX} caracteres`);

const PlayedAt = IsoDate.refine(
  (date) => date.getTime() <= Date.now() + PLAYED_AT_FUTURE_TOLERANCE_MS,
  'A data da partida não pode estar no futuro',
);

/**
 * POST /matches: cria a partida sem jogos (fica em andamento).
 * Oponente opcional; `playedAt` ausente = agora.
 */
export const MatchCreateInput = z.object({
  deckId: z.uuid(),
  opponentArchetypeId: OpponentArchetypeId.optional(),
  opponentCustomName: OpponentCustomName.optional(),
  context: MatchContext,
  bestOf: BestOf,
  notes: Notes.optional(),
  playedAt: PlayedAt.optional(),
});
export type MatchCreateInput = z.infer<typeof MatchCreateInput>;

/**
 * PATCH /matches/:id: altera só os campos enviados e recalcula o resultado.
 * `deckId` troca o deck usado (precisa ser um deck ativo do usuário; a API confere).
 * `null` limpa o oponente, o nome livre ou as notas. Trocar o formato ou o tempo esgotado
 * revalida a série com os jogos que a partida já tem.
 */
export const MatchUpdateInput = z
  .object({
    deckId: z.uuid(),
    opponentArchetypeId: OpponentArchetypeId.nullable(),
    opponentCustomName: OpponentCustomName.nullable(),
    context: MatchContext,
    bestOf: BestOf,
    endedOnTime: z.boolean(),
    notes: Notes.nullable(),
    playedAt: PlayedAt,
  })
  .partial();
export type MatchUpdateInput = z.infer<typeof MatchUpdateInput>;

/**
 * POST /matches/:id/games: o próximo jogo. O número do jogo é definido pela API.
 * Jogo é vitória ou derrota: o empate é só resultado da partida, com tempo esgotado.
 */
export const GameInput = z.object({
  result: GameResult.exclude(['TIE'], { error: 'Jogo é vitória ou derrota' }),
  wentFirst: WentFirst,
});
export type GameInput = z.infer<typeof GameInput>;

/** PATCH /matches/:id/games/:index: altera só os campos enviados, e só no último jogo. */
export const GameUpdateInput = GameInput.partial();
export type GameUpdateInput = z.infer<typeof GameUpdateInput>;

const GameIndex = z.literal([1, 2, 3], { error: 'O jogo deve ser 1, 2 ou 3' });

/** Parâmetros de `/matches/:id/games/:index`. */
export const GameParams = z.object({
  id: z.uuid(),
  index: z.coerce.number().pipe(GameIndex),
});
export type GameParams = z.infer<typeof GameParams>;

/** GET /matches?deckId=&opponentArchetypeId=&context=&page=&limit=&inc_total= */
export const MatchListQuery = PageQuery.extend({
  deckId: z.uuid().optional(),
  opponentArchetypeId: z.uuid().optional(),
  context: MatchContext.optional(),
});
export type MatchListQuery = z.infer<typeof MatchListQuery>;

export const Game = z.object({
  index: GameIndex,
  result: GameResult,
  wentFirst: WentFirst,
});
export type Game = z.infer<typeof Game>;

/**
 * Partida com jogos. Serve ao histórico, ao detalhe e à resposta de toda rota de jogo.
 * `result` null = partida em andamento; `opponentArchetype` null = oponente não informado.
 */
export const Match = z.object({
  id: z.uuid(),
  deck: z.object({ id: z.uuid(), name: z.string(), archetype: ArchetypeRef }),
  opponentArchetype: ArchetypeRef.nullable(),
  opponentCustomName: z.string().nullable(),
  context: MatchContext,
  bestOf: BestOf,
  endedOnTime: z.boolean(),
  result: GameResult.nullable(), // calculado pela API, nunca enviado pelo app
  notes: z.string().nullable(),
  playedAt: IsoDate,
  createdAt: IsoDate,
  updatedAt: IsoDate,
  /** Em ordem de `index`; de 0 a 3 jogos. */
  games: z.array(Game).max(MAX_GAMES[3]),
});
export type Match = z.infer<typeof Match>;

/** Mais recente primeiro; `nextPage` null = última página. */
export const MatchListResponse = pageOf(Match);
export type MatchListResponse = z.infer<typeof MatchListResponse>;
