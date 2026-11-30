import { PrismaPg } from '@prisma/adapter-pg';
import fp from 'fastify-plugin';

import { env } from '../env.js';
import { PrismaClient } from '../generated/prisma/client.js';

declare module 'fastify' {
  interface FastifyInstance {
    prisma: PrismaClient;
  }
}

export default fp(
  async (app) => {
    const adapter = new PrismaPg({ connectionString: env.DATABASE_URL });
    const prisma = new PrismaClient({ adapter });

    // Fail-fast: se o banco não responder, o servidor não sobe.
    await prisma.$connect();
    await prisma.$queryRaw`SELECT 1`;
    app.log.info('database connected');

    app.decorate('prisma', prisma);

    app.addHook('onClose', async (instance) => {
      await instance.prisma.$disconnect();
      instance.log.info('database disconnected');
    });
  },
  { name: 'prisma' },
);
