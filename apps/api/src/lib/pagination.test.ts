import { describe, expect, it, jest } from '@jest/globals';

import { paginate, type PageArgs } from './pagination.js';

/** Fonte de 5 registros que respeita `skip` e `take` como o banco. */
function source(total = 5) {
  const rows = Array.from({ length: total }, (_, i) => i + 1);
  const findMany = jest.fn(async ({ skip = 0, take }: PageArgs) =>
    rows.slice(skip, take === undefined ? undefined : skip + take),
  );
  const count = jest.fn(async () => total);
  return { findMany, count };
}

describe('paginate', () => {
  it('busca um registro a mais para saber se há próxima página', async () => {
    const options = source();

    const page = await paginate({ page: 1, limit: 2, inc_total: false }, options);

    expect(options.findMany).toHaveBeenCalledWith({ skip: 0, take: 3 });
    expect(page).toEqual({ items: [1, 2], nextPage: 2 });
  });

  it('calcula o deslocamento da página pedida', async () => {
    const options = source();

    const page = await paginate({ page: 2, limit: 2, inc_total: false }, options);

    expect(options.findMany).toHaveBeenCalledWith({ skip: 2, take: 3 });
    expect(page).toEqual({ items: [3, 4], nextPage: 3 });
  });

  it('na última página, nextPage é null', async () => {
    const page = await paginate({ page: 3, limit: 2, inc_total: false }, source());

    expect(page).toEqual({ items: [5], nextPage: null });
  });

  it('limit 0 devolve tudo, sem skip nem take', async () => {
    const options = source();

    const page = await paginate({ page: 1, limit: 0, inc_total: false }, options);

    expect(options.findMany).toHaveBeenCalledWith({});
    expect(page).toEqual({ items: [1, 2, 3, 4, 5], nextPage: null });
  });

  it('só conta o total com inc_total', async () => {
    const without = source();
    await paginate({ page: 1, limit: 2, inc_total: false }, without);
    expect(without.count).not.toHaveBeenCalled();

    const withTotal = source();
    const page = await paginate({ page: 1, limit: 2, inc_total: true }, withTotal);
    expect(page.total).toBe(5);
  });
});
