import { z } from 'zod';

import { PageQuery, pageOf, QueryBoolean } from './common.ts';

/** Slug fixo do arquétipo "Outro". */
export const OTHER_ARCHETYPE_SLUG = 'outro';

/** Tamanho máximo do nome livre digitado em "Outro". */
export const CUSTOM_NAME_MAX = 40;

/** Arquétipo resumido, embutido em decks, partidas e estatísticas. */
export const ArchetypeRef = z.object({
  id: z.uuid(),
  slug: z.string(),
  name: z.string(),
  iconNames: z.array(z.string()),
});
export type ArchetypeRef = z.infer<typeof ArchetypeRef>;

/** Item do catálogo, com aliases para a busca do seletor. */
export const Archetype = ArchetypeRef.extend({
  aliases: z.array(z.string()),
  sortOrder: z.int(),
});
export type Archetype = z.infer<typeof Archetype>;

/** GET /archetypes?includeMostFaced=&page=&limit=&inc_total= */
export const ArchetypeListQuery = PageQuery.extend({
  includeMostFaced: QueryBoolean.default(false),
});
export type ArchetypeListQuery = z.infer<typeof ArchetypeListQuery>;

/**
 * Só ativos (desativados nunca aparecem), na ordem do catálogo. `mostFaced` (os 5 que o usuário
 * mais enfrentou) só vem com `includeMostFaced=true` e não depende da página.
 */
export const ArchetypeListResponse = pageOf(Archetype).extend({
  mostFaced: z.array(Archetype).max(5).optional(),
});
export type ArchetypeListResponse = z.infer<typeof ArchetypeListResponse>;

/** Chave de agrupamento do nome livre nas estatísticas (minúsculas, sem espaços extras). */
export function normalizeCustomName(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}
