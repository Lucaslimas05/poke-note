import jwt from '@fastify/jwt';
import { RENEWED_TOKEN_HEADER } from '@pokenote/contracts';
import type { FastifyReply, FastifyRequest } from 'fastify';
import fp from 'fastify-plugin';

import { env } from '../env.js';
import type { User } from '../generated/prisma/client.js';
import { AppError } from '../lib/errors.js';

/** Validade do token. Quem usa o app pelo menos uma vez nesse prazo nunca precisa logar de novo. */
const TOKEN_TTL = '7d';
/** Idade a partir da qual uma requisição autenticada devolve um token novo. */
const RENEW_AFTER_SECONDS = 24 * 60 * 60;

type TokenClaims = { sub: string; tv: number };

declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: TokenClaims;
    user: TokenClaims & { iat: number; exp: number };
  }
}

declare module 'fastify' {
  interface FastifyInstance {
    /** preHandler das rotas autenticadas: valida o token e preenche `request.currentUser`. */
    authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
    /** Assina um token para o usuário. Única função que cria tokens na API. */
    issueToken: (user: User) => { token: string; expiresAt: Date };
  }
  interface FastifyRequest {
    /** Usuário autenticado; só existe depois do preHandler `app.authenticate`. */
    currentUser: User;
  }
}

export default fp(
  async (app) => {
    await app.register(jwt, { secret: env.JWT_SECRET, sign: { expiresIn: TOKEN_TTL } });

    app.decorateRequest('currentUser', null as unknown as User);

    app.decorate('issueToken', (user: User) => {
      const token = app.jwt.sign({ sub: user.id, tv: user.tokenVersion });
      const { exp } = app.jwt.decode<{ exp: number }>(token)!;
      return { token, expiresAt: new Date(exp * 1000) };
    });

    app.decorate('authenticate', async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        await request.jwtVerify();
      } catch {
        throw new AppError('UNAUTHORIZED', 'Sessão inválida');
      }

      const { sub, tv, iat } = request.user;
      const user = await app.prisma.user.findFirst({ where: { id: sub, deletedAt: null } });
      // tokenVersion diferente = tokens derrubados (conta excluída, troca de senha...).
      if (!user || user.tokenVersion !== tv) {
        throw new AppError('UNAUTHORIZED', 'Sessão inválida');
      }
      request.currentUser = user;

      // Renovação deslizante: o app troca o token salvo quando recebe este header.
      if (Date.now() / 1000 - iat > RENEW_AFTER_SECONDS) {
        reply.header(RENEWED_TOKEN_HEADER, app.issueToken(user).token);
      }
    });
  },
  { name: 'auth', dependencies: ['prisma'] },
);
