import type { Archetype as ArchetypeDto, ArchetypeRef, PageQuery } from '@pokenote/contracts';

import type { Archetype, PrismaClient } from '../../generated/prisma/client.js';
import { AppError } from '../../lib/errors.js';
import { paginate, type Page } from '../../lib/pagination.js';

const MOST_FACED_LIMIT = 5;

export function toArchetypeRef(archetype: Archetype): ArchetypeRef {
  return {
    id: archetype.id,
    slug: archetype.slug,
    name: archetype.name,
    iconNames: archetype.iconNames,
  };
}

export function toArchetype(archetype: Archetype): ArchetypeDto {
  return {
    ...toArchetypeRef(archetype),
    aliases: archetype.aliases,
    sortOrder: archetype.sortOrder,
  };
}

const ACTIVE = { active: true } as const;

/** Catálogo ativo, paginado, na ordem de exibição. */
export function listActiveArchetypes(
  prisma: PrismaClient,
  query: PageQuery,
): Promise<Page<Archetype>> {
  return paginate(query, {
    findMany: (args) =>
      prisma.archetype.findMany({
        where: ACTIVE,
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }, { id: 'asc' }],
        ...args,
      }),
    count: () => prisma.archetype.count({ where: ACTIVE }),
  });
}

/**
 * Os arquétipos ativos que o usuário mais enfrentou, do mais para o menos enfrentado.
 * Um `groupBy` (contagem no banco) + uma busca pelos ids. Partidas sem oponente ficam de fora.
 */
export async function mostFaced(prisma: PrismaClient, userId: string): Promise<Archetype[]> {
  const counts = await prisma.match.groupBy({
    by: ['opponentArchetypeId'],
    where: {
      userId,
      deletedAt: null,
      opponentArchetypeId: { not: null },
      opponentArchetype: ACTIVE,
    },
    _count: { opponentArchetypeId: true },
    orderBy: { _count: { opponentArchetypeId: 'desc' } },
    take: MOST_FACED_LIMIT,
  });
  const ids = counts.map((c) => c.opponentArchetypeId).filter((id): id is string => id !== null);
  const found = await prisma.archetype.findMany({ where: { id: { in: ids } } });
  const byId = new Map(found.map((a) => [a.id, a]));
  return ids.map((id) => byId.get(id)).filter((a): a is Archetype => a !== undefined);
}

/**
 * Garante que o arquétipo existe e está ativo; senão, erro no campo informado.
 * Devolve o slug, para quem precisa saber se é o "Outro".
 */
export async function assertActiveArchetype(
  prisma: PrismaClient,
  id: string,
  path = '/archetypeId',
): Promise<{ id: string; slug: string }> {
  const found = await prisma.archetype.findFirst({
    where: { id, active: true },
    select: { id: true, slug: true },
  });
  if (!found) {
    throw new AppError('VALIDATION_ERROR', 'Dados inválidos', [
      { path, message: 'Arquétipo não encontrado' },
    ]);
  }
  return found;
}
