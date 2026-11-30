import { z } from 'zod';

import { ArchetypeRef, CUSTOM_NAME_MAX } from './archetype.ts';
import { IsoDate } from './common.ts';
import { GameResult, MatchContext, WentFirst } from './enums.ts';
import { validateSeries } from './series.ts';

/** Tolerância para o relógio do aparelho adiantado. */
export const PLAYED_AT_FUTURE_TOLERANCE_MS = 5 * 60 * 1000;

const BestOf = z.literal([1, 3]);

/** Um jogo da série. A posição no array define o `index` (1, 2, 3). */
export const GameInput = z.object({
  result: GameResult,
  wentFirst: WentFirst,
});
export type GameInput = z.infer<typeof GameInput>;

/** POST /matches e PATCH /matches/:id (o PATCH substitui tudo, inclusive os jogos). */
export const MatchInput = z
  .object({
    deckId: z.uuid(),
    opponentArchetypeId: z.uuid(),
    /** Só faz sentido com o arquétipo "Outro"; a API confere. */
    opponentCustomName: z
      .string()
      .trim()
      .min(1)
      .max(CUSTOM_NAME_MAX, `Máximo de ${CUSTOM_NAME_MAX} caracteres`)
      .optional(),
    context: MatchContext,
    bestOf: BestOf,
    endedOnTime: z.boolean().default(false),
    games: z.array(GameInput).min(1).max(3),
    notes: z.string().trim().max(1000, 'Máximo de 1000 caracteres').optional(),
    playedAt: IsoDate.refine(
      (date) => date.getTime() <= Date.now() + PLAYED_AT_FUTURE_TOLERANCE_MS,
      'A data da partida não pode estar no futuro',
    ),
  })
  .superRefine(validateSeries); // quantidade de jogos, série decidida, tempo esgotado
export type MatchInput = z.infer<typeof MatchInput>;

/** GET /matches?deckId=&opponentArchetypeId=&context=&cursor=&limit= */
export const MatchListQuery = z.object({
  deckId: z.uuid().optional(),
  opponentArchetypeId: z.uuid().optional(),
  context: MatchContext.optional(),
  /** Opaco para o app: repassar o `nextCursor` da página anterior. */
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});
export type MatchListQuery = z.infer<typeof MatchListQuery>;

export const Game = z.object({
  index: z.literal([1, 2, 3]),
  result: GameResult,
  wentFirst: WentFirst,
});
export type Game = z.infer<typeof Game>;

/** Partida com jogos. Serve ao histórico e ao detalhe. */
export const Match = z.object({
  id: z.uuid(),
  deck: z.object({ id: z.uuid(), name: z.string(), archetype: ArchetypeRef }),
  opponentArchetype: ArchetypeRef,
  opponentCustomName: z.string().nullable(),
  context: MatchContext,
  bestOf: BestOf,
  endedOnTime: z.boolean(),
  result: GameResult, // calculado pela API, nunca enviado pelo app
  notes: z.string().nullable(),
  playedAt: IsoDate,
  createdAt: IsoDate,
  updatedAt: IsoDate,
  games: z.array(Game),
});
export type Match = z.infer<typeof Match>;

/** Mais recente primeiro; `nextCursor` null = fim da lista. */
export const MatchListResponse = z.object({
  items: z.array(Match),
  nextCursor: z.string().nullable(),
});
export type MatchListResponse = z.infer<typeof MatchListResponse>;
