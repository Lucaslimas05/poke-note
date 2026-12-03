import {
  Deck,
  DeckInput,
  DeckListQuery,
  DeckListResponse,
  DeckUpdateInput,
  IdParams,
} from '@pokenote/contracts';
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { z } from 'zod';

import { activateDeck, createDeck, deleteDeck, listDecks, updateDeck } from './service.js';

const decksRoutes: FastifyPluginAsyncZod = async (app) => {
  app.addHook('preHandler', app.authenticate);

  app.get(
    '/',
    { schema: { querystring: DeckListQuery, response: { 200: DeckListResponse } } },
    async (request) => listDecks(app.prisma, request.currentUser.id, request.query),
  );

  app.post(
    '/',
    { schema: { body: DeckInput, response: { 201: Deck } } },
    async (request, reply) => {
      const deck = await createDeck(app.prisma, request.currentUser.id, request.body);
      return reply.status(201).send(deck);
    },
  );

  app.patch(
    '/:id',
    { schema: { params: IdParams, body: DeckUpdateInput, response: { 200: Deck } } },
    async (request) =>
      updateDeck(app.prisma, request.currentUser.id, request.params.id, request.body),
  );

  app.post(
    '/:id/activate',
    { schema: { params: IdParams, response: { 200: Deck } } },
    async (request) => activateDeck(app.prisma, request.currentUser.id, request.params.id),
  );

  app.delete(
    '/:id',
    { schema: { params: IdParams, response: { 204: z.null() } } },
    async (request, reply) => {
      await deleteDeck(app.prisma, request.currentUser.id, request.params.id);
      return reply.status(204).send(null);
    },
  );
};

export default decksRoutes;
