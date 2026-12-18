import { jest } from '@jest/globals';

import type { PrismaClient } from '../generated/prisma/client.js';

/** Métodos do Prisma usados pelos serviços. Sem retorno configurado, cada um resolve `undefined`. */
const METHODS = [
  'findFirst',
  'findMany',
  'findUniqueOrThrow',
  'create',
  'update',
  'updateMany',
  'delete',
  'count',
  'groupBy',
] as const;

const MODELS = ['user', 'archetype', 'deck', 'match', 'game'] as const;

type AsyncMock = jest.Mock<(args?: unknown) => Promise<unknown>>;
type ModelMock = Record<(typeof METHODS)[number], AsyncMock>;
export type PrismaMock = Record<(typeof MODELS)[number], ModelMock> & {
  $transaction: jest.Mock<(arg: unknown) => Promise<unknown>>;
};

/**
 * Prisma falso para testes unitários dos serviços, sem banco. `mock` configura retornos e confere
 * chamadas; `prisma` é o mesmo objeto, com o tipo que os serviços recebem.
 *
 * `$transaction` aceita as duas formas do Prisma: lista de operações (espera todas) ou função
 * (roda com o próprio mock como `tx`).
 */
export function createPrismaMock(): { mock: PrismaMock; prisma: PrismaClient } {
  const model = (): ModelMock =>
    Object.fromEntries(
      METHODS.map((method) => [method, jest.fn<(args?: unknown) => Promise<unknown>>()]),
    ) as ModelMock;

  const mock = Object.fromEntries(MODELS.map((name) => [name, model()])) as unknown as PrismaMock;
  mock.$transaction = jest.fn(async (arg: unknown) =>
    Array.isArray(arg) ? Promise.all(arg) : (arg as (tx: PrismaMock) => unknown)(mock),
  );

  return { mock, prisma: mock as unknown as PrismaClient };
}
