import { PublicUser } from '@pokenote/contracts';
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { z } from 'zod';

import { deleteAccount, toPublicUser } from './service.js';

const usersRoutes: FastifyPluginAsyncZod = async (app) => {
  app.get(
    '/me',
    { preHandler: app.authenticate, schema: { response: { 200: PublicUser } } },
    async (request) => toPublicUser(request.currentUser),
  );

  app.delete(
    '/me',
    { preHandler: app.authenticate, schema: { response: { 204: z.null() } } },
    async (request, reply) => {
      await deleteAccount(app.prisma, request.currentUser.id);
      return reply.status(204).send(null);
    },
  );
};

export default usersRoutes;
