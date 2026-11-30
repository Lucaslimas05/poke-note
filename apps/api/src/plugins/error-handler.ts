import type { FastifyError } from 'fastify';
import fp from 'fastify-plugin';
import { hasZodFastifySchemaValidationErrors } from 'fastify-type-provider-zod';

import { env } from '../env.js';
import { AppError, type ErrorBody } from '../lib/errors.js';

export default fp(
  async (app) => {
    app.setErrorHandler((error: FastifyError | AppError, request, reply) => {
      if (error instanceof AppError) {
        const body: ErrorBody = {
          code: error.code,
          message: error.message,
          details: error.details,
        };
        return reply.status(error.statusCode).send(body);
      }

      if (hasZodFastifySchemaValidationErrors(error)) {
        const body: ErrorBody = {
          code: 'VALIDATION_ERROR',
          message: 'Dados inválidos',
          details: error.validation.map((issue) => ({
            path: issue.instancePath,
            message: issue.message,
          })),
        };
        return reply.status(400).send(body);
      }

      // Erros do próprio Fastify com status 4xx (JSON malformado, body grande demais...).
      if (error.statusCode && error.statusCode >= 400 && error.statusCode < 500) {
        const body: ErrorBody = { code: 'VALIDATION_ERROR', message: error.message };
        return reply.status(error.statusCode).send(body);
      }

      request.log.error({ err: error }, 'erro não tratado');
      const body: ErrorBody = {
        code: 'INTERNAL',
        message: 'Erro interno do servidor',
        details: env.NODE_ENV === 'production' ? undefined : error.message,
      };
      return reply.status(500).send(body);
    });

    app.setNotFoundHandler((request, reply) => {
      const body: ErrorBody = {
        code: 'NOT_FOUND',
        message: `Rota ${request.method} ${request.url} não encontrada`,
      };
      return reply.status(404).send(body);
    });
  },
  { name: 'error-handler' },
);
