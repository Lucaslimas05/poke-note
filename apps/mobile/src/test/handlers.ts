import { http, HttpResponse } from 'msw';

import { API_URL } from '@/constants/env';

import { fakeUser, makeAuthResponse } from './mocks/auth';

/** Monta a URL completa de uma rota, como o cliente HTTP do app faz. */
export const apiUrl = (path: string) => `${API_URL}${path}`;

/** Respostas padrão: o caminho feliz de cada rota. Os erros ficam nos mocks de cada tela. */
export const handlers = [
  http.post(apiUrl('/auth/login'), () => HttpResponse.json(makeAuthResponse())),
  http.post(apiUrl('/auth/register'), () => HttpResponse.json(makeAuthResponse(), { status: 201 })),
  http.get(apiUrl('/me'), () => HttpResponse.json(fakeUser)),
];
