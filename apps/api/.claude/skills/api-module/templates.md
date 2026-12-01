# Templates do módulo

Esqueletos tirados de `src/modules/decks/`. Trocar `Thing`/`thing`/`things` pelo recurso e apagar o que não se aplica. As regras por trás de cada trecho estão no [SKILL.md](SKILL.md).

## `packages/contracts/src/thing.ts`

```ts
import { z } from 'zod';

import { ArchetypeRef } from './archetype.ts';
import { IsoDate, PageQuery, pageOf, QueryBoolean } from './common.ts';

/** POST /things */
export const ThingInput = z.object({
  name: z.string().trim().min(1, 'Informe o nome').max(40, 'Máximo de 40 caracteres'),
  archetypeId: z.uuid(),
  notes: z.string().trim().max(1000, 'Máximo de 1000 caracteres').optional(),
});
export type ThingInput = z.infer<typeof ThingInput>;

/** PATCH /things/:id. notes "" limpa o campo. */
export const ThingUpdateInput = ThingInput.partial();
export type ThingUpdateInput = z.infer<typeof ThingUpdateInput>;

/** GET /things?someFilter=&page=&limit=&inc_total= */
export const ThingListQuery = PageQuery.extend({
  someFilter: QueryBoolean.default(false),
});
export type ThingListQuery = z.infer<typeof ThingListQuery>;

export const Thing = z.object({
  id: z.uuid(),
  name: z.string(),
  archetype: ArchetypeRef,
  notes: z.string().nullable(),
  createdAt: IsoDate,
  updatedAt: IsoDate,
});
export type Thing = z.infer<typeof Thing>;

/** Mais recente primeiro; `nextPage` null = última página. */
export const ThingListResponse = pageOf(Thing);
export type ThingListResponse = z.infer<typeof ThingListResponse>;
```

E em `packages/contracts/src/index.ts`: `export * from './thing.ts';`

## `src/modules/things/service.ts`

```ts
import type {
  Thing as ThingDto,
  ThingInput,
  ThingListQuery,
  ThingListResponse,
  ThingUpdateInput,
} from '@pokenote/contracts';

import type { Archetype, PrismaClient, Thing } from '../../generated/prisma/client.js';
import { AppError } from '../../lib/errors.js';
import { paginate } from '../../lib/pagination.js';
import { assertActiveArchetype, toArchetypeRef } from '../archetypes/service.js';

type ThingWithArchetype = Thing & { archetype: Archetype };

function toThing(thing: ThingWithArchetype): ThingDto {
  return {
    id: thing.id,
    name: thing.name,
    archetype: toArchetypeRef(thing.archetype),
    notes: thing.notes,
    createdAt: thing.createdAt,
    updatedAt: thing.updatedAt,
  };
}

/** Thing do usuário, ainda não excluída; de outro usuário ou excluída responde 404. */
async function findOwnedThing(prisma: PrismaClient, userId: string, id: string): Promise<Thing> {
  const thing = await prisma.thing.findFirst({ where: { id, userId, deletedAt: null } });
  if (!thing) throw new AppError('NOT_FOUND', 'Registro não encontrado');
  return thing;
}

export async function listThings(
  prisma: PrismaClient,
  userId: string,
  query: ThingListQuery,
): Promise<ThingListResponse> {
  const where = { userId, deletedAt: null };
  const page = await paginate(query, {
    findMany: (args) =>
      prisma.thing.findMany({
        where,
        include: { archetype: true },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        ...args,
      }),
    count: () => prisma.thing.count({ where }),
  });
  return { ...page, items: page.items.map(toThing) };
}

export async function createThing(
  prisma: PrismaClient,
  userId: string,
  input: ThingInput,
): Promise<ThingDto> {
  await assertActiveArchetype(prisma, input.archetypeId);
  const thing = await prisma.thing.create({
    data: {
      userId,
      name: input.name,
      archetypeId: input.archetypeId,
      notes: input.notes || null,
    },
    include: { archetype: true },
  });
  return toThing(thing);
}

export async function updateThing(
  prisma: PrismaClient,
  userId: string,
  id: string,
  input: ThingUpdateInput,
): Promise<ThingDto> {
  const current = await findOwnedThing(prisma, userId, id);
  if (input.archetypeId !== undefined && input.archetypeId !== current.archetypeId) {
    await assertActiveArchetype(prisma, input.archetypeId);
  }
  const thing = await prisma.thing.update({
    where: { id },
    data: {
      name: input.name,
      archetypeId: input.archetypeId,
      // "" limpa; ausente mantém.
      notes: input.notes === undefined ? undefined : input.notes || null,
    },
    include: { archetype: true },
  });
  return toThing(thing);
}

/** Soft delete (com as dependentes, se houver, no mesmo `deletedAt` e na mesma transação). */
export async function deleteThing(prisma: PrismaClient, userId: string, id: string): Promise<void> {
  await findOwnedThing(prisma, userId, id);
  const now = new Date();
  await prisma.$transaction([
    // prisma.child.updateMany({ where: { userId, thingId: id, deletedAt: null }, data: { deletedAt: now } }),
    prisma.thing.update({ where: { id }, data: { deletedAt: now } }),
  ]);
}
```

### Agregado por item (quando o DTO tem contagens)

```ts
async function countsByThing(
  prisma: PrismaClient,
  userId: string,
  thingIds: string[],
): Promise<Map<string, number>> {
  const map = new Map<string, number>();
  if (thingIds.length === 0) return map;

  const rows = await prisma.match.groupBy({
    by: ['thingId'],
    where: { userId, deletedAt: null, thingId: { in: thingIds } },
    _count: { _all: true },
  });
  for (const { thingId, _count } of rows) map.set(thingId, _count._all);
  return map;
}

// na listagem, depois do paginate:
const counts = await countsByThing(prisma, userId, page.items.map((t) => t.id));
return { ...page, items: page.items.map((t) => toThing(t, counts.get(t.id) ?? 0)) };
```

### Erro de unicidade

```ts
import { Prisma } from '../../generated/prisma/client.js';

try {
  return await prisma.thing.create({ data });
} catch (error) {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
    throw new AppError('SOME_CODE_TAKEN', 'Mensagem para o usuário');
  }
  throw error;
}
```

## `src/modules/things/routes.ts`

```ts
import {
  IdParams,
  Thing,
  ThingInput,
  ThingListQuery,
  ThingListResponse,
  ThingUpdateInput,
} from '@pokenote/contracts';
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { z } from 'zod';

import { createThing, deleteThing, listThings, updateThing } from './service.js';

const thingsRoutes: FastifyPluginAsyncZod = async (app) => {
  app.addHook('preHandler', app.authenticate);

  app.get(
    '/',
    { schema: { querystring: ThingListQuery, response: { 200: ThingListResponse } } },
    async (request) => listThings(app.prisma, request.currentUser.id, request.query),
  );

  app.post(
    '/',
    { schema: { body: ThingInput, response: { 201: Thing } } },
    async (request, reply) => {
      const thing = await createThing(app.prisma, request.currentUser.id, request.body);
      return reply.status(201).send(thing);
    },
  );

  app.patch(
    '/:id',
    { schema: { params: IdParams, body: ThingUpdateInput, response: { 200: Thing } } },
    async (request) =>
      updateThing(app.prisma, request.currentUser.id, request.params.id, request.body),
  );

  app.delete(
    '/:id',
    { schema: { params: IdParams, response: { 204: z.null() } } },
    async (request, reply) => {
      await deleteThing(app.prisma, request.currentUser.id, request.params.id);
      return reply.status(204).send(null);
    },
  );
};

export default thingsRoutes;
```

## `src/app.ts`

```ts
import thingsRoutes from './modules/things/routes.js'; // em ordem alfabética
// ...
await app.register(thingsRoutes, { prefix: '/things' });
```

## `docs/api-rotas.md`

Sumário:

```md
| [Things](#things)         | GET    | `/things`        | Sim  |
```

Seção:

````md
## Things

Todas as rotas devolvem o mesmo formato (`Thing`):

```json
{ "id": "…", "name": "…", "createdAt": "2026-12-01T18:36:12.903Z" }
```

### POST `/things`

O que a rota faz, em uma frase.

- **Auth:** sim
- **Schemas:** body `ThingInput` · resposta `Thing`

| Campo  | Tipo   | Regras                                    |
| ------ | ------ | ----------------------------------------- |
| `name` | string | 1 a 40 caracteres, sem espaços nas pontas |

**Requisição**

```json
{ "name": "Exemplo" }
```

**Resposta `201`:** o registro criado (formato `Thing`).

**Erros:** `400 VALIDATION_ERROR` · `401 UNAUTHORIZED`
````
