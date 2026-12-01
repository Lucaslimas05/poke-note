import type { PageQuery } from '@pokenote/contracts';

/** Argumentos de página repassados ao `findMany` do Prisma. Vazio = todos os registros. */
export type PageArgs = { skip?: number; take?: number };

export type Page<T> = { items: T[]; total?: number; nextPage: number | null };

type PaginateOptions<T> = {
  /** Busca a página. Repassar `args` ao `findMany`, com um `orderBy` que termine em `id` (desempate). */
  findMany: (args: PageArgs) => Promise<T[]>;
  /** Conta os registros com o mesmo `where` do `findMany`. Só roda com `inc_total=true`. */
  count: () => Promise<number>;
};

/**
 * Helper único das rotas de listagem: aplica `page`, `limit` e `inc_total` de `PageQuery`.
 * - `limit = 0`: todos os registros, `nextPage` null.
 * - Busca um registro a mais para saber se há próxima página, sem precisar do `count`.
 * - `total` só é calculado (e devolvido) com `inc_total=true`, em paralelo com a busca.
 *
 * Para transformar as linhas (DTO, agregados), mapear `items` depois:
 * `const page = await paginate(query, {...}); return { ...page, items: page.items.map(toDto) };`
 */
export async function paginate<T>(
  { page, limit, inc_total }: PageQuery,
  { findMany, count }: PaginateOptions<T>,
): Promise<Page<T>> {
  // skip = OFFSET e take = LIMIT no SQL: o banco devolve no máximo `limit + 1` linhas.
  // A linha a mais só serve para saber se existe próxima página sem rodar um `count`.
  // Ex.: page=2, limit=20 → OFFSET 20 LIMIT 21. limit=0 = sem skip/take (todos os registros).
  const args: PageArgs = limit === 0 ? {} : { skip: (page - 1) * limit, take: limit + 1 };
  const [rows, total] = await Promise.all([findMany(args), inc_total ? count() : undefined]);

  // Veio a linha extra → há próxima página; o slice descarta só essa linha, não o resultado.
  const hasMore = limit > 0 && rows.length > limit;
  return {
    items: hasMore ? rows.slice(0, limit) : rows,
    ...(total === undefined ? {} : { total }),
    nextPage: hasMore ? page + 1 : null,
  };
}
