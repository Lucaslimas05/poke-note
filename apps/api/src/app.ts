import cors from '@fastify/cors';
import sensible from '@fastify/sensible';
import Fastify from 'fastify';
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from 'fastify-type-provider-zod';

import { env } from './env.js';
import archetypesRoutes from './modules/archetypes/routes.js';
import authRoutes from './modules/auth/routes.js';
import decksRoutes from './modules/decks/routes.js';
import matchesRoutes from './modules/matches/routes.js';
import statsRoutes from './modules/stats/routes.js';
import usersRoutes from './modules/users/routes.js';
import auth from './plugins/auth.js';
import errorHandler from './plugins/error-handler.js';
import prisma from './plugins/prisma.js';

export async function buildApp() {
  const app = Fastify({
    logger: {
      level: env.LOG_LEVEL,
      transport:
        env.NODE_ENV === 'development'
          ? {
              target: 'pino-pretty',
              options: { translateTime: 'HH:MM:ss', ignore: 'pid,hostname' },
            }
          : undefined,
    },
  }).withTypeProvider<ZodTypeProvider>();

  // Schemas Zod de packages/contracts validam body, querystring e response.
  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  await app.register(cors, {
    origin: env.CORS_ORIGIN === '*' ? true : env.CORS_ORIGIN.split(',').map((o) => o.trim()),
    exposedHeaders: ['x-renewed-token'], // renovação deslizante do token
  });
  await app.register(sensible);
  await app.register(errorHandler);
  await app.register(prisma);
  await app.register(auth);

  await app.register(authRoutes, { prefix: '/auth' });
  await app.register(usersRoutes);
  await app.register(archetypesRoutes, { prefix: '/archetypes' });
  await app.register(decksRoutes, { prefix: '/decks' });
  await app.register(matchesRoutes, { prefix: '/matches' });
  await app.register(statsRoutes, { prefix: '/stats' });

  return app;
}

export type App = Awaited<ReturnType<typeof buildApp>>;
