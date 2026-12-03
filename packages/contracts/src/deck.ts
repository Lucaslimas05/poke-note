import { z } from 'zod';

import { ArchetypeRef } from './archetype.ts';
import { IsoDate, PageQuery, pageOf, QueryBoolean } from './common.ts';
import { RecordSummary } from './stats.ts';

/** POST /decks */
export const DeckInput = z.object({
  name: z.string().trim().min(1, 'Informe o nome do deck').max(40, 'Máximo de 40 caracteres'),
  archetypeId: z.uuid(),
  /** Só guardada e exibida, sem interpretar. */
  listText: z.string().trim().max(5000, 'Máximo de 5000 caracteres').optional(),
});
export type DeckInput = z.infer<typeof DeckInput>;

/** PATCH /decks/:id. `archived` arquiva ou desarquiva; listText "" limpa a lista. */
export const DeckUpdateInput = DeckInput.partial().extend({
  archived: z.boolean().optional(),
});
export type DeckUpdateInput = z.infer<typeof DeckUpdateInput>;

/** GET /decks?includeArchived=&page=&limit= */
export const DeckListQuery = PageQuery.extend({
  includeArchived: QueryBoolean.default(false),
});
export type DeckListQuery = z.infer<typeof DeckListQuery>;

/** Deck com o resumo V-D-E. POST /decks/:id/activate devolve este formato. */
export const Deck = z.object({
  id: z.uuid(),
  name: z.string(),
  listText: z.string().nullable(),
  archetype: ArchetypeRef,
  archivedAt: IsoDate.nullable(),
  /** Deck selecionado do usuário (no máximo um): pré-preenche o registro e os filtros. */
  isActive: z.boolean(),
  createdAt: IsoDate,
  updatedAt: IsoDate,
  summary: RecordSummary,
});
export type Deck = z.infer<typeof Deck>;

/** Mais recente primeiro; `nextPage` null = última página. */
export const DeckListResponse = pageOf(Deck);
export type DeckListResponse = z.infer<typeof DeckListResponse>;
