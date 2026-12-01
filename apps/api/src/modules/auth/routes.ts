import { AuthResponse, LoginInput, RegisterInput } from '@pokenote/contracts';
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';

import { toPublicUser } from '../users/service.js';
import { login, register } from './service.js';

const authRoutes: FastifyPluginAsyncZod = async (app) => {
  app.post(
    '/register',
    { schema: { body: RegisterInput, response: { 201: AuthResponse } } },
    async (request, reply) => {
      const user = await register(app.prisma, request.body);
      return reply.status(201).send({ ...app.issueToken(user), user: toPublicUser(user) });
    },
  );

  app.post(
    '/login',
    { schema: { body: LoginInput, response: { 200: AuthResponse } } },
    async (request) => {
      const user = await login(app.prisma, request.body);
      return { ...app.issueToken(user), user: toPublicUser(user) };
    },
  );
};

export default authRoutes;
