import type { PublicUser } from '@pokenote/contracts';

/** Corpo de erro no formato da API. */
export const apiError = (code: string, message: string) => ({ code, message });

export const fakeUser: PublicUser = {
  id: '6f1f3c1e-8a2b-4c3d-9e4f-5a6b7c8d9e0f',
  displayName: 'Ash',
  email: 'ash@exemplo.com',
};

export const FAKE_TOKEN = 'token-de-teste';

/** Resposta de login e cadastro, como sai da API (datas em texto). */
export const makeAuthResponse = (user: Partial<PublicUser> = {}) => ({
  token: FAKE_TOKEN,
  expiresAt: '2030-01-01T00:00:00.000Z',
  user: { ...fakeUser, ...user },
});
