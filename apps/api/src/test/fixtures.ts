import type { GameResult } from '@pokenote/contracts';

import type { Archetype, Deck, Game, Match, User } from '../generated/prisma/client.js';

/** Dados fictícios para os testes. Cada fábrica aceita sobrescrever qualquer campo. */

export const USER_ID = 'user-1';
const NOW = new Date('2026-12-01T12:00:00Z');

export function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: USER_ID,
    displayName: 'Ash',
    email: 'ash@exemplo.com',
    passwordHash: 'hash',
    tokenVersion: 0,
    createdAt: NOW,
    updatedAt: NOW,
    deletedAt: null,
    ...overrides,
  };
}

export function makeArchetype(overrides: Partial<Archetype> = {}): Archetype {
  return {
    id: 'arch-1',
    slug: 'dragapult-ex',
    name: 'Dragapult ex',
    aliases: [],
    iconNames: ['dragapult'],
    externalSource: null,
    externalId: null,
    active: true,
    sortOrder: 100,
    updatedAt: NOW,
    ...overrides,
  };
}

export function makeDeck(overrides: Partial<Deck> = {}): Deck & { archetype: Archetype } {
  return {
    id: 'deck-1',
    userId: USER_ID,
    archetypeId: 'arch-1',
    name: 'Meu Dragapult',
    listText: null,
    archivedAt: null,
    isActive: true,
    createdAt: NOW,
    updatedAt: NOW,
    deletedAt: null,
    archetype: makeArchetype(),
    ...overrides,
  };
}

/** Partida com as relações que os serviços carregam. */
export type MatchFull = Match & {
  deck: ReturnType<typeof makeDeck>;
  opponentArchetype: Archetype | null;
  games: Game[];
};

/** Partida com as relações; `results` vira a lista de jogos, na ordem. */
export function makeMatch(
  overrides: Partial<MatchFull> = {},
  results: GameResult[] = [],
): MatchFull {
  const id = overrides.id ?? 'match-1';
  return {
    id,
    userId: USER_ID,
    deckId: 'deck-1',
    opponentArchetypeId: 'arch-2',
    opponentCustomName: null,
    context: 'LOCAL_LEAGUE',
    bestOf: 3,
    endedOnTime: false,
    result: null,
    notes: null,
    playedAt: NOW,
    createdAt: NOW,
    updatedAt: NOW,
    deletedAt: null,
    deck: makeDeck(),
    opponentArchetype: makeArchetype({ id: 'arch-2', slug: 'gardevoir-ex', name: 'Gardevoir ex' }),
    games: results.map((result, i) => ({
      id: `game-${i + 1}`,
      matchId: id,
      index: i + 1,
      result,
      wentFirst: 'UNKNOWN',
    })),
    ...overrides,
  };
}
