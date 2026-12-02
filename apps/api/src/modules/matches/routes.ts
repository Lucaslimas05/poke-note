import {
  GameInput,
  GameParams,
  GameUpdateInput,
  IdParams,
  Match,
  MatchCreateInput,
  MatchListQuery,
  MatchListResponse,
  MatchUpdateInput,
} from '@pokenote/contracts';
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { z } from 'zod';

import {
  addGame,
  createMatch,
  deleteGame,
  deleteMatch,
  getMatch,
  listMatches,
  updateGame,
  updateMatch,
} from './service.js';

const matchesRoutes: FastifyPluginAsyncZod = async (app) => {
  app.addHook('preHandler', app.authenticate);

  app.get(
    '/',
    { schema: { querystring: MatchListQuery, response: { 200: MatchListResponse } } },
    async (request) => listMatches(app.prisma, request.currentUser.id, request.query),
  );

  app.get('/:id', { schema: { params: IdParams, response: { 200: Match } } }, async (request) =>
    getMatch(app.prisma, request.currentUser.id, request.params.id),
  );

  app.post(
    '/',
    { schema: { body: MatchCreateInput, response: { 201: Match } } },
    async (request, reply) => {
      const match = await createMatch(app.prisma, request.currentUser.id, request.body);
      return reply.status(201).send(match);
    },
  );

  app.patch(
    '/:id',
    { schema: { params: IdParams, body: MatchUpdateInput, response: { 200: Match } } },
    async (request) =>
      updateMatch(app.prisma, request.currentUser.id, request.params.id, request.body),
  );

  app.delete(
    '/:id',
    { schema: { params: IdParams, response: { 204: z.null() } } },
    async (request, reply) => {
      await deleteMatch(app.prisma, request.currentUser.id, request.params.id);
      return reply.status(204).send(null);
    },
  );

  // Rotas de jogo: devolvem a partida inteira, para o app atualizar a tela com uma resposta.

  app.post(
    '/:id/games',
    { schema: { params: IdParams, body: GameInput, response: { 201: Match } } },
    async (request, reply) => {
      const match = await addGame(
        app.prisma,
        request.currentUser.id,
        request.params.id,
        request.body,
      );
      return reply.status(201).send(match);
    },
  );

  app.patch(
    '/:id/games/:index',
    { schema: { params: GameParams, body: GameUpdateInput, response: { 200: Match } } },
    async (request) =>
      updateGame(
        app.prisma,
        request.currentUser.id,
        request.params.id,
        request.params.index,
        request.body,
      ),
  );

  app.delete(
    '/:id/games/:index',
    { schema: { params: GameParams, response: { 200: Match } } },
    async (request) =>
      deleteGame(app.prisma, request.currentUser.id, request.params.id, request.params.index),
  );
};

export default matchesRoutes;
