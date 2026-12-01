import { hash, verify } from '@node-rs/argon2';
import type { LoginInput, RegisterInput } from '@pokenote/contracts';

import { Prisma, type PrismaClient, type User } from '../../generated/prisma/client.js';
import { AppError } from '../../lib/errors.js';

/**
 * Hash usado quando o e-mail não existe no login: verificar contra ele gasta o mesmo tempo
 * de uma senha errada, e o tempo de resposta não revela quais e-mails estão cadastrados.
 */
const dummyHash = hash('senha-que-nunca-confere');

export async function register(prisma: PrismaClient, input: RegisterInput): Promise<User> {
  const passwordHash = await hash(input.password);
  try {
    return await prisma.user.create({
      data: { displayName: input.displayName, email: input.email, passwordHash },
    });
  } catch (error) {
    // Índice único parcial: só contas ativas disputam o e-mail.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new AppError('EMAIL_TAKEN', 'E-mail já cadastrado');
    }
    throw error;
  }
}

export async function login(prisma: PrismaClient, input: LoginInput): Promise<User> {
  const user = await prisma.user.findFirst({ where: { email: input.email, deletedAt: null } });
  const valid = await verify(user?.passwordHash ?? (await dummyHash), input.password);
  // Mesma mensagem para e-mail inexistente e senha errada.
  if (!user || !valid) {
    throw new AppError('INVALID_CREDENTIALS', 'E-mail ou senha inválidos');
  }
  return user;
}
