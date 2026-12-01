import { ArchetypeListQuery, ArchetypeListResponse } from '@pokenote/contracts';
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';

import { listActiveArchetypes, mostFaced, toArchetype } from './service.js';

const archetypesRoutes: FastifyPluginAsyncZod = async (app) => {
  app.addHook('preHandler', app.authenticate);

  app.get(
    '/',
    {
      schema: { querystring: ArchetypeListQuery, response: { 200: ArchetypeListResponse } },
    },
    async (request) => {
      const { includeMostFaced, ...pageQuery } = request.query;
      const [page, faced] = await Promise.all([
        listActiveArchetypes(app.prisma, pageQuery),
        includeMostFaced ? mostFaced(app.prisma, request.currentUser.id) : undefined,
      ]);
      return {
        ...page,
        items: page.items.map(toArchetype),
        ...(faced ? { mostFaced: faced.map(toArchetype) } : {}),
      };
    },
  );
};

export default archetypesRoutes;
