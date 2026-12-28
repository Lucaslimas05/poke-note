import { z } from 'zod';

import { IsoDate } from './common.ts';

/** E-mail salvo sem espaços e em minúsculas. Normaliza antes de validar o formato. */
const Email = z.string().trim().toLowerCase().pipe(z.email('E-mail inválido'));

/** POST /auth/register */
export const RegisterInput = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, 'Mínimo de 2 caracteres')
    .max(30, 'Máximo de 30 caracteres'),
  email: Email,
  password: z.string().min(8, 'Mínimo de 8 caracteres').max(72, 'Máximo de 72 caracteres'),
});
export type RegisterInput = z.infer<typeof RegisterInput>;

/** POST /auth/login. A senha não é validada: as regras dela valem só no cadastro. */
export const LoginInput = z.object({ email: Email, password: z.string() });
export type LoginInput = z.infer<typeof LoginInput>;

/** Usuário como a API expõe (sem hash nem tokenVersion). GET /me devolve este formato. */
export const PublicUser = z.object({
  id: z.uuid(),
  displayName: z.string(),
  email: z.string(),
});
export type PublicUser = z.infer<typeof PublicUser>;

/** Resposta de register e login: JWT de 7 dias + usuário. */
export const AuthResponse = z.object({
  token: z.string(),
  expiresAt: IsoDate,
  user: PublicUser,
});
export type AuthResponse = z.infer<typeof AuthResponse>;

/** Header em que a API devolve o token renovado (renovação deslizante). */
export const RENEWED_TOKEN_HEADER = 'x-renewed-token';
