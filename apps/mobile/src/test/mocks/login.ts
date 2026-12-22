import { delay, http, HttpResponse } from 'msw';

import { apiUrl } from '../handlers';
import { apiError } from './auth';

export const loginCredentials = { email: 'ash@exemplo.com', password: 'pikachu123' };

/** Respostas alternativas de POST /auth/login, para usar com `server.use(...)`. */
export const loginHandlers = {
  invalidCredentials: http.post(apiUrl('/auth/login'), () =>
    HttpResponse.json(apiError('INVALID_CREDENTIALS', 'E-mail ou senha inválidos'), {
      status: 401,
    }),
  ),
  networkError: http.post(apiUrl('/auth/login'), () => HttpResponse.error()),
  /** Não responde: deixa a tela no estado de envio. */
  pending: http.post(apiUrl('/auth/login'), async () => {
    await delay('infinite');
    return HttpResponse.json({});
  }),
};
