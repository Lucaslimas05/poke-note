import { describe, expect, it } from '@jest/globals';

import { makeUser, USER_ID } from '../../test/fixtures.js';
import { createPrismaMock } from '../../test/prisma-mock.js';
import { deleteAccount, toPublicUser } from './service.js';

describe('toPublicUser', () => {
  it('não expõe o hash da senha nem dados internos', () => {
    expect(toPublicUser(makeUser())).toEqual({
      id: USER_ID,
      displayName: 'Ash',
      email: 'ash@exemplo.com',
    });
  });
});

describe('deleteAccount', () => {
  it('faz soft delete de partidas, decks e usuário com a mesma data, numa transação', async () => {
    const { mock, prisma } = createPrismaMock();

    await deleteAccount(prisma, USER_ID);

    expect(mock.$transaction).toHaveBeenCalledTimes(1);
    const matchData = (mock.match.updateMany.mock.calls[0]![0] as { data: { deletedAt: Date } })
      .data;
    expect(mock.match.updateMany).toHaveBeenCalledWith({
      where: { userId: USER_ID, deletedAt: null },
      data: { deletedAt: matchData.deletedAt },
    });
    expect(mock.deck.updateMany).toHaveBeenCalledWith({
      where: { userId: USER_ID, deletedAt: null },
      data: { deletedAt: matchData.deletedAt },
    });
    expect(mock.user.update).toHaveBeenCalledWith({
      where: { id: USER_ID },
      data: { deletedAt: matchData.deletedAt, tokenVersion: { increment: 1 } },
    });
  });
});
