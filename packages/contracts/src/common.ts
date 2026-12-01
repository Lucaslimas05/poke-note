import { z } from 'zod';

/**
 * Data no fio como string ISO 8601; no código como `Date`.
 * Na API, o validator decodifica a entrada e o serializer codifica a resposta (Date → string).
 * No app, `Schema.parse(json)` devolve `Date` e `z.encode(Schema, valor)` gera o JSON para envio.
 */
export const IsoDate = z.codec(z.iso.datetime({ offset: true }), z.date(), {
  decode: (iso) => new Date(iso),
  encode: (date) => date.toISOString(),
});

/** Parâmetro de rota `/:id`. */
export const IdParams = z.object({ id: z.uuid() });
export type IdParams = z.infer<typeof IdParams>;

/** Booleano vindo de query string ("true"/"false", "1"/"0"...). */
export const QueryBoolean = z.stringbool();

/**
 * Query de toda rota de listagem: `?page=&limit=&inc_total=`.
 * - `page` começa em 1.
 * - `limit=0` devolve todos os registros de uma vez (`page` é ignorado). Quem decide é o app.
 * - `inc_total=true` inclui o `total` na resposta (custa uma consulta a mais).
 */
export const PageQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(0).max(50).default(20),
  inc_total: QueryBoolean.default(false),
});
export type PageQuery = z.infer<typeof PageQuery>;

/**
 * Resposta de toda rota de listagem.
 * `total` (registros que atendem aos filtros, todas as páginas) só vem com `inc_total=true`;
 * `nextPage` null = última página.
 */
export const pageOf = <T extends z.ZodType>(item: T) =>
  z.object({
    items: z.array(item),
    total: z.int().nonnegative().optional(),
    nextPage: z.int().positive().nullable(),
  });
