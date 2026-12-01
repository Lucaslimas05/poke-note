import type { PublicUser } from '@pokenote/contracts';

import type { PrismaClient, User } from '../../generated/prisma/client.js';

export function toPublicUser(user: User): PublicUser {
  return { id: user.id, displayName: user.displayName, email: user.email };
}

/**
 * Exclui a conta: soft delete do usuário, dos decks e das partidas numa transação.
 * Incrementar tokenVersion derruba na hora todos os tokens emitidos.
 */
export async function deleteAccount(prisma: PrismaClient, userId: string): Promise<void> {
  const now = new Date();
  await prisma.$transaction([
    prisma.match.updateMany({ where: { userId, deletedAt: null }, data: { deletedAt: now } }),
    prisma.deck.updateMany({ where: { userId, deletedAt: null }, data: { deletedAt: now } }),
    prisma.user.update({
      where: { id: userId },
      data: { deletedAt: now, tokenVersion: { increment: 1 } },
    }),
  ]);
}
