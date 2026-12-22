import { http, HttpResponse } from 'msw';

import { apiUrl } from '../handlers';
import { apiError } from './auth';

export const registerInput = {
  displayName: 'Ash',
  email: 'ash@exemplo.com',
  password: 'pikachu123',
};

/** Respostas alternativas de POST /auth/register, para usar com `server.use(...)`. */
export const registerHandlers = {
  emailTaken: http.post(apiUrl('/auth/register'), () =>
    HttpResponse.json(apiError('EMAIL_TAKEN', 'E-mail já cadastrado'), { status: 409 }),
  ),
  serverError: http.post(apiUrl('/auth/register'), () =>
    HttpResponse.json(apiError('INTERNAL', 'Erro interno. Tente novamente.'), { status: 500 }),
  ),
};
