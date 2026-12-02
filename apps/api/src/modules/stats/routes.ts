import {
  StatsMatchupsQuery,
  StatsMatchupsResponse,
  StatsOverviewQuery,
  StatsOverviewResponse,
  StatsQuery,
  StatsTurnOrderResponse,
} from '@pokenote/contracts';
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';

import { getMatchups, getOverview, getTurnOrder } from './service.js';

/** Um relatório por rota, todos com os mesmos filtros (`StatsQuery`); os matchups são paginados. */
const statsRoutes: FastifyPluginAsyncZod = async (app) => {
  app.addHook('preHandler', app.authenticate);

  app.get(
    '/overview',
    { schema: { querystring: StatsOverviewQuery, response: { 200: StatsOverviewResponse } } },
    async (request) => getOverview(app.prisma, request.currentUser.id, request.query),
  );

  app.get(
    '/matchups',
    { schema: { querystring: StatsMatchupsQuery, response: { 200: StatsMatchupsResponse } } },
    async (request) => getMatchups(app.prisma, request.currentUser.id, request.query),
  );

  app.get(
    '/turn-order',
    { schema: { querystring: StatsQuery, response: { 200: StatsTurnOrderResponse } } },
    async (request) => getTurnOrder(app.prisma, request.currentUser.id, request.query),
  );
};

export default statsRoutes;
