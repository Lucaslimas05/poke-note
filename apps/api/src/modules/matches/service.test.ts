import { OTHER_ARCHETYPE_SLUG, type GameResult } from '@pokenote/contracts';
import { beforeEach, describe, expect, it } from '@jest/globals';

import { Prisma, type PrismaClient } from '../../generated/prisma/client.js';
import { makeArchetype, makeMatch, USER_ID } from '../../test/fixtures.js';
import { createPrismaMock, type PrismaMock } from '../../test/prisma-mock.js';
import { addGame, createMatch, deleteGame, getMatch, updateGame, updateMatch } from './service.js';

let mock: PrismaMock;
let prisma: PrismaClient;

beforeEach(() => {
  ({ mock, prisma } = createPrismaMock());
  // As gravações devolvem a partida; o resultado vem do que o serviço mandou gravar.
  const saved = async (args: unknown) =>
    makeMatch({ result: (args as { data: { result?: GameResult | null } }).data.result ?? null });
  mock.match.create.mockImplementation(saved);
  mock.match.update.mockImplementation(saved);
});

/** Partida atual que `findOwnedMatch` encontra. */
function current(results: GameResult[], overrides: Parameters<typeof makeMatch>[0] = {}) {
  mock.match.findFirst.mockResolvedValue(makeMatch(overrides, results));
}

/** `result` gravado na partida pela última atualização. */
function savedResult() {
  const args = mock.match.update.mock.lastCall![0] as { data: { result: GameResult | null } };
  return args.data.result;
}

describe('isolamento por usuário', () => {
  it('partida de outro usuário ou excluída responde 404', async () => {
    mock.match.findFirst.mockResolvedValue(null);

    await expect(getMatch(prisma, USER_ID, 'match-de-outro')).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
    expect(mock.match.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'match-de-outro', userId: USER_ID, deletedAt: null },
      }),
    );
  });
});

describe('createMatch', () => {
  const input = { deckId: 'deck-1', context: 'LOCAL_LEAGUE', bestOf: 3 } as const;

  it('cria em andamento, sem resultado', async () => {
    mock.deck.findFirst.mockResolvedValue({ id: 'deck-1' });

    await createMatch(prisma, USER_ID, input);

    const args = mock.match.create.mock.calls[0]![0] as { data: Record<string, unknown> };
    expect(args.data).toMatchObject({ userId: USER_ID, result: null, endedOnTime: false });
  });

  it('deck arquivado, excluído ou de outro usuário não entra em partida nova', async () => {
    mock.deck.findFirst.mockResolvedValue(null);

    await expect(createMatch(prisma, USER_ID, input)).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      details: [{ path: '/deckId', message: 'Deck não encontrado ou arquivado' }],
    });
    expect(mock.deck.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'deck-1', userId: USER_ID, deletedAt: null, archivedAt: null },
      }),
    );
  });

  it('nome livre só vale com o arquétipo "Outro"', async () => {
    mock.deck.findFirst.mockResolvedValue({ id: 'deck-1' });
    mock.archetype.findFirst.mockResolvedValue(makeArchetype({ id: 'arch-2' }));

    await expect(
      createMatch(prisma, USER_ID, {
        ...input,
        opponentArchetypeId: 'arch-2',
        opponentCustomName: 'Deck caseiro',
      }),
    ).rejects.toMatchObject({
      details: [{ path: '/opponentCustomName' }],
    });

    mock.archetype.findFirst.mockResolvedValue({ id: 'arch-outro', slug: OTHER_ARCHETYPE_SLUG });
    await expect(
      createMatch(prisma, USER_ID, {
        ...input,
        opponentArchetypeId: 'arch-outro',
        opponentCustomName: 'Deck caseiro',
      }),
    ).resolves.toBeDefined();
  });
});

describe('addGame', () => {
  it('a segunda vitória numa MD3 encerra a partida com vitória', async () => {
    current(['WIN']);

    await addGame(prisma, USER_ID, 'match-1', { result: 'WIN', wentFirst: 'ME' });

    expect(mock.game.create).toHaveBeenCalledWith({
      data: { matchId: 'match-1', index: 2, result: 'WIN', wentFirst: 'ME' },
    });
    expect(savedResult()).toBe('WIN');
  });

  it('com 1-1 a MD3 segue em andamento', async () => {
    current(['WIN']);

    await addGame(prisma, USER_ID, 'match-1', { result: 'LOSS', wentFirst: 'UNKNOWN' });

    expect(savedResult()).toBeNull();
  });

  it('o único jogo da MD1 decide a partida', async () => {
    current([], { bestOf: 1 });

    await addGame(prisma, USER_ID, 'match-1', { result: 'LOSS', wentFirst: 'OPPONENT' });

    expect(savedResult()).toBe('LOSS');
  });

  it('não aceita jogo depois de a partida terminar', async () => {
    current(['WIN', 'WIN'], { result: 'WIN' });

    await expect(
      addGame(prisma, USER_ID, 'match-1', { result: 'LOSS', wentFirst: 'UNKNOWN' }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    expect(mock.$transaction).not.toHaveBeenCalled();
  });

  it('não aceita jogo depois de tempo esgotado', async () => {
    current(['WIN'], { endedOnTime: true, result: 'WIN' });

    await expect(
      addGame(prisma, USER_ID, 'match-1', { result: 'WIN', wentFirst: 'UNKNOWN' }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  it('dois jogos enviados ao mesmo tempo: o segundo recebe erro de partida alterada', async () => {
    current(['WIN']);
    mock.game.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
        code: 'P2002',
        clientVersion: 'test',
      }),
    );

    await expect(
      addGame(prisma, USER_ID, 'match-1', { result: 'WIN', wentFirst: 'UNKNOWN' }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'A partida mudou; atualize e tente de novo',
    });
  });
});

describe('updateGame', () => {
  it('só o último jogo pode ser alterado', async () => {
    current(['WIN', 'LOSS']);

    await expect(
      updateGame(prisma, USER_ID, 'match-1', 1, { result: 'LOSS' }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      details: [{ path: '/index' }],
    });
  });

  it('jogo que não existe responde 404', async () => {
    current(['WIN']);

    await expect(
      updateGame(prisma, USER_ID, 'match-1', 3, { result: 'LOSS' }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('alterar o último jogo recalcula o resultado', async () => {
    current(['WIN', 'LOSS', 'LOSS'], { result: 'LOSS' });

    await updateGame(prisma, USER_ID, 'match-1', 3, { result: 'WIN' });

    expect(savedResult()).toBe('WIN');
  });
});

describe('deleteGame', () => {
  it('excluir o jogo decisivo volta a partida para em andamento', async () => {
    current(['WIN', 'WIN'], { result: 'WIN' });

    await deleteGame(prisma, USER_ID, 'match-1', 2);

    expect(mock.game.delete).toHaveBeenCalledWith({
      where: { matchId_index: { matchId: 'match-1', index: 2 } },
    });
    expect(savedResult()).toBeNull();
  });

  it('com tempo esgotado, recalcula com os jogos que sobram', async () => {
    current(['WIN', 'LOSS'], { endedOnTime: true, result: 'TIE' });

    await deleteGame(prisma, USER_ID, 'match-1', 2);

    expect(savedResult()).toBe('WIN');
  });
});

describe('updateMatch', () => {
  it('tempo esgotado com 1-1 na MD3 termina empatada', async () => {
    current(['WIN', 'LOSS']);

    await updateMatch(prisma, USER_ID, 'match-1', { endedOnTime: true });

    expect(savedResult()).toBe('TIE');
  });

  it('tempo esgotado sem jogo na MD1 termina empatada', async () => {
    current([], { bestOf: 1 });

    await updateMatch(prisma, USER_ID, 'match-1', { endedOnTime: true });

    expect(savedResult()).toBe('TIE');
  });

  it('não troca para MD1 uma partida que já tem 2 jogos', async () => {
    current(['WIN', 'LOSS']);

    await expect(updateMatch(prisma, USER_ID, 'match-1', { bestOf: 1 })).rejects.toMatchObject({
      details: [{ path: '/bestOf' }],
    });
    expect(mock.match.update).not.toHaveBeenCalled();
  });

  it('tempo esgotado não vale numa série já decidida', async () => {
    current(['WIN', 'WIN'], { result: 'WIN' });

    await expect(
      updateMatch(prisma, USER_ID, 'match-1', { endedOnTime: true }),
    ).rejects.toMatchObject({ details: [{ path: '/endedOnTime' }] });
  });

  it('trocar o oponente sem mandar o nome livre apaga o nome antigo', async () => {
    current([], {
      opponentArchetypeId: 'arch-outro',
      opponentArchetype: makeArchetype({ id: 'arch-outro', slug: OTHER_ARCHETYPE_SLUG }),
      opponentCustomName: 'Deck caseiro',
    });
    mock.archetype.findFirst.mockResolvedValue({ id: 'arch-2', slug: 'gardevoir-ex' });

    await updateMatch(prisma, USER_ID, 'match-1', { opponentArchetypeId: 'arch-2' });

    const args = mock.match.update.mock.lastCall![0] as { data: Record<string, unknown> };
    expect(args.data).toMatchObject({ opponentArchetypeId: 'arch-2', opponentCustomName: null });
  });
});
