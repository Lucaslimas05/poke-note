import { winRate } from '@pokenote/contracts';
import { beforeEach, describe, expect, it } from '@jest/globals';

import type { PrismaClient } from '../../generated/prisma/client.js';
import { makeArchetype, makeDeck, USER_ID } from '../../test/fixtures.js';
import { createPrismaMock, type PrismaMock } from '../../test/prisma-mock.js';
import { activateDeck, createDeck, deleteDeck, listDecks, updateDeck } from './service.js';

let mock: PrismaMock;
let prisma: PrismaClient;

beforeEach(() => {
  ({ mock, prisma } = createPrismaMock());
});

describe('decks', () => {
  describe('isolamento por usuário', () => {
    it('deck de outro usuário responde 404', async () => {
      mock.deck.findFirst.mockResolvedValue(null);

      await expect(
        updateDeck(prisma, USER_ID, 'deck-de-outro', { name: 'x' }),
      ).rejects.toMatchObject({ code: 'NOT_FOUND' });
      expect(mock.deck.findFirst).toHaveBeenCalledWith({
        where: { id: 'deck-de-outro', userId: USER_ID, deletedAt: null },
      });
      expect(mock.deck.update).not.toHaveBeenCalled();
    });
  });

  describe('listDecks', () => {
    it('monta o resumo V-D-E de todos os decks numa consulta agregada só', async () => {
      mock.deck.findMany.mockResolvedValue([makeDeck(), makeDeck({ id: 'deck-2' })]);
      mock.match.groupBy.mockResolvedValue([
        { deckId: 'deck-1', result: 'WIN', _count: { _all: 3 } },
        { deckId: 'deck-1', result: 'LOSS', _count: { _all: 1 } },
        { deckId: 'deck-1', result: 'TIE', _count: { _all: 1 } },
      ]);

      const page = await listDecks(prisma, USER_ID, {
        page: 1,
        limit: 20,
        inc_total: false,
        includeArchived: false,
      });

      expect(mock.match.groupBy).toHaveBeenCalledTimes(1);
      expect(page.items[0]!.summary).toEqual({
        total: 5,
        wins: 3,
        losses: 1,
        ties: 1,
        winRate: winRate(3, 5),
      });
      // Deck sem partidas: resumo zerado.
      expect(page.items[1]!.summary).toEqual({ total: 0, wins: 0, losses: 0, ties: 0, winRate: 0 });
    });

    it('esconde os arquivados, a não ser que sejam pedidos', async () => {
      mock.deck.findMany.mockResolvedValue([]);

      await listDecks(prisma, USER_ID, {
        page: 1,
        limit: 20,
        inc_total: false,
        includeArchived: false,
      });

      const args = mock.deck.findMany.mock.calls[0]![0] as { where: object };
      expect(args.where).toEqual({ userId: USER_ID, deletedAt: null, archivedAt: null });
    });
  });

  describe('createDeck', () => {
    it('o primeiro deck vira o ativo', async () => {
      mock.archetype.findFirst.mockResolvedValue(makeArchetype());
      mock.deck.create.mockResolvedValue({ id: 'deck-1' });
      mock.deck.findFirst
        .mockResolvedValueOnce(null) // nenhum ativo
        .mockResolvedValueOnce({ id: 'deck-1' }); // mais recente não arquivado
      mock.deck.findUniqueOrThrow.mockResolvedValue(makeDeck());

      await createDeck(prisma, USER_ID, { name: 'Meu Dragapult', archetypeId: 'arch-1' });

      expect(mock.deck.update).toHaveBeenCalledWith({
        where: { id: 'deck-1' },
        data: { isActive: true },
      });
    });

    it('arquétipo inativo ou inexistente não cria o deck', async () => {
      mock.archetype.findFirst.mockResolvedValue(null);

      await expect(
        createDeck(prisma, USER_ID, { name: 'x', archetypeId: 'arch-x' }),
      ).rejects.toMatchObject({
        code: 'VALIDATION_ERROR',
        details: [{ path: '/archetypeId', message: 'Arquétipo não encontrado' }],
      });
      expect(mock.deck.create).not.toHaveBeenCalled();
    });
  });

  describe('activateDeck', () => {
    it('deck arquivado não pode ser o ativo', async () => {
      mock.deck.findFirst.mockResolvedValue(makeDeck({ isActive: false, archivedAt: new Date() }));

      await expect(activateDeck(prisma, USER_ID, 'deck-1')).rejects.toMatchObject({
        code: 'VALIDATION_ERROR',
      });
      expect(mock.$transaction).not.toHaveBeenCalled();
    });

    it('desmarca o ativo anterior antes de marcar o novo', async () => {
      mock.deck.findFirst.mockResolvedValue(makeDeck({ isActive: false }));
      mock.deck.findUniqueOrThrow.mockResolvedValue(makeDeck());
      mock.match.groupBy.mockResolvedValue([]);

      await activateDeck(prisma, USER_ID, 'deck-1');

      expect(mock.deck.updateMany).toHaveBeenCalledWith({
        where: { userId: USER_ID, isActive: true },
        data: { isActive: false },
      });
      expect(mock.deck.update).toHaveBeenCalledWith({
        where: { id: 'deck-1' },
        data: { isActive: true },
      });
      expect(mock.deck.updateMany.mock.invocationCallOrder[0]).toBeLessThan(
        mock.deck.update.mock.invocationCallOrder[0]!,
      );
    });

    it('ativar o que já é o ativo não grava nada', async () => {
      mock.deck.findFirst.mockResolvedValue(makeDeck({ isActive: true }));
      mock.deck.findUniqueOrThrow.mockResolvedValue(makeDeck());
      mock.match.groupBy.mockResolvedValue([]);

      await activateDeck(prisma, USER_ID, 'deck-1');

      expect(mock.$transaction).not.toHaveBeenCalled();
    });
  });

  describe('updateDeck', () => {
    it('arquivar o deck ativo tira dele o posto de ativo', async () => {
      mock.deck.findFirst
        .mockResolvedValueOnce(makeDeck({ isActive: true })) // deck do usuário
        .mockResolvedValueOnce(null) // nenhum ativo depois de arquivar
        .mockResolvedValueOnce({ id: 'deck-2' }); // o mais recente assume
      mock.deck.findUniqueOrThrow.mockResolvedValue(makeDeck({ archivedAt: new Date() }));
      mock.match.groupBy.mockResolvedValue([]);

      await updateDeck(prisma, USER_ID, 'deck-1', { archived: true });

      const archive = mock.deck.update.mock.calls[0]![0] as {
        data: { archivedAt: Date; isActive: boolean };
      };
      expect(archive.data.archivedAt).toBeInstanceOf(Date);
      expect(archive.data.isActive).toBe(false);
      expect(mock.deck.update).toHaveBeenLastCalledWith({
        where: { id: 'deck-2' },
        data: { isActive: true },
      });
    });

    it('arquivar de novo mantém a data original', async () => {
      const archivedAt = new Date('2026-11-01T00:00:00Z');
      mock.deck.findFirst
        .mockResolvedValueOnce(makeDeck({ isActive: false, archivedAt }))
        .mockResolvedValueOnce({ id: 'deck-2' }); // já existe um ativo
      mock.deck.findUniqueOrThrow.mockResolvedValue(makeDeck({ archivedAt }));
      mock.match.groupBy.mockResolvedValue([]);

      await updateDeck(prisma, USER_ID, 'deck-1', { archived: true });

      const archive = mock.deck.update.mock.calls[0]![0] as { data: { archivedAt: Date } };
      expect(archive.data.archivedAt).toBe(archivedAt);
    });
  });

  describe('deleteDeck', () => {
    it('faz soft delete do deck e das partidas dele com a mesma data', async () => {
      mock.deck.findFirst
        .mockResolvedValueOnce(makeDeck()) // deck do usuário
        .mockResolvedValueOnce(null) // nenhum ativo depois de excluir
        .mockResolvedValueOnce(null); // nenhum outro deck para assumir

      await deleteDeck(prisma, USER_ID, 'deck-1');

      const matches = mock.match.updateMany.mock.calls[0]![0] as {
        where: object;
        data: { deletedAt: Date };
      };
      expect(matches.where).toEqual({ userId: USER_ID, deckId: 'deck-1', deletedAt: null });
      expect(mock.deck.update).toHaveBeenCalledTimes(1);
      expect(mock.deck.update).toHaveBeenCalledWith({
        where: { id: 'deck-1' },
        data: { deletedAt: matches.data.deletedAt, isActive: false },
      });
    });
  });
});
