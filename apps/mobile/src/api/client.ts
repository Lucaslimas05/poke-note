import { RENEWED_TOKEN_HEADER } from '@pokenote/contracts';
import { z } from 'zod';

import { ApiError } from '@/api/errors';
import { API_URL } from '@/constants/env';
import { getToken, renewToken, signOut } from '@/store/session';

const TIMEOUT_MS = 20_000;

const ErrorBody = z.object({ code: z.string(), message: z.string() });

type RequestOptions<Schema extends z.ZodType> = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  /** Schema de `contracts` que valida e converte a resposta. */
  response: Schema;
};

/** Chama a API com o token da sessão, se houver. Toda falha vira `ApiError`. */
export async function apiRequest<Schema extends z.ZodType>(
  path: string,
  { method = 'GET', body, response: schema }: RequestOptions<Schema>,
): Promise<z.output<Schema>> {
  const token = getToken();
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  // Sem body, a API recusa este header.
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const { response, text } = await send(path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (!response.ok) {
    // Sem token enviado (login e cadastro), o 401 é credencial errada, não sessão inválida.
    if (response.status === 401 && token) signOut(token);
    throw toApiError(response.status, text);
  }

  const renewed = response.headers.get(RENEWED_TOKEN_HEADER);
  if (renewed && token) renewToken(token, renewed);

  return schema.parse(parseJson(text));
}

async function send(path: string, init: RequestInit) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${API_URL}${path}`, { ...init, signal: controller.signal });
    // Lê o corpo aqui dentro para o limite de tempo valer também para ele.
    return { response, text: await response.text() };
  } catch {
    throw new ApiError('NETWORK', 0, 'Sem conexão com o servidor. Tente novamente.');
  } finally {
    clearTimeout(timeout);
  }
}

function toApiError(status: number, text: string) {
  const parsed = ErrorBody.safeParse(parseJson(text));
  // Fora do formato da API: um proxy ou a hospedagem respondeu no lugar dela.
  if (!parsed.success) {
    return new ApiError('UNKNOWN', status, 'Serviço indisponível. Tente novamente.');
  }
  return new ApiError(parsed.data.code, status, parsed.data.message);
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}
