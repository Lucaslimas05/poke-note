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
