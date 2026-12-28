import { RegisterInput } from '@pokenote/contracts';
import { z } from 'zod';

/** O cadastro da API mais o que só existe na tela: a senha repetida e o aceite da política. */
export const registerFormSchema = RegisterInput.extend({
  confirmPassword: z.string().min(1, 'Repita a senha'),
  acceptedPrivacy: z.boolean().refine((accepted) => accepted, {
    error: 'Aceite a política de privacidade para criar a conta',
  }),
}).refine((form) => form.password === form.confirmPassword, {
  path: ['confirmPassword'],
  error: 'As senhas não são iguais',
  // Sem isto, o Zod só compara as senhas quando todos os outros campos já são válidos.
  when: () => true,
});
export type RegisterForm = z.infer<typeof registerFormSchema>;
