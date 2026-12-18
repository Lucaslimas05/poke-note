import { hash, verify } from '@node-rs/argon2';
import { beforeEach, describe, expect, it } from '@jest/globals';

import { Prisma } from '../../generated/prisma/client.js';
import { makeUser } from '../../test/fixtures.js';
import { createPrismaMock, type PrismaMock } from '../../test/prisma-mock.js';
import type { PrismaClient } from '../../generated/prisma/client.js';
import { login, register } from './service.js';

const input = { displayName: 'Ash', email: 'ash@exemplo.com', password: 'minhasenha123' };

let mock: PrismaMock;
let prisma: PrismaClient;

beforeEach(() => {
  ({ mock, prisma } = createPrismaMock());
});

describe('register', () => {
  it('grava só o hash da senha, nunca a senha', async () => {
    mock.user.create.mockImplementation(async (args) => makeUser((args as { data: object }).data));

    await register(prisma, input);

    const { data } = mock.user.create.mock.calls[0]![0] as { data: Record<string, string> };
    expect(data).not.toHaveProperty('password');
    expect(data.passwordHash).not.toBe(input.password);
    expect(await verify(data.passwordHash!, input.password)).toBe(true);
  });

  it('e-mail já usado por conta ativa responde EMAIL_TAKEN', async () => {
    mock.user.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
        code: 'P2002',
        clientVersion: 'test',
      }),
    );

    await expect(register(prisma, input)).rejects.toMatchObject({ code: 'EMAIL_TAKEN' });
  });

  it('outros erros do banco sobem sem conversão', async () => {
    const error = new Error('conexão perdida');
    mock.user.create.mockRejectedValue(error);

    await expect(register(prisma, input)).rejects.toBe(error);
  });
});

describe('login', () => {
  let passwordHash: string;

  beforeEach(async () => {
    passwordHash = await hash(input.password);
  });

  it('com e-mail e senha certos, devolve o usuário', async () => {
    const user = makeUser({ passwordHash });
    mock.user.findFirst.mockResolvedValue(user);

    await expect(login(prisma, input)).resolves.toBe(user);
  });

  it('só procura entre contas ativas', async () => {
    mock.user.findFirst.mockResolvedValue(makeUser({ passwordHash }));

    await login(prisma, input);

    expect(mock.user.findFirst).toHaveBeenCalledWith({
      where: { email: input.email, deletedAt: null },
    });
  });

  it('senha errada e e-mail inexistente dão o mesmo erro', async () => {
    mock.user.findFirst.mockResolvedValue(makeUser({ passwordHash }));
    const wrongPassword = await login(prisma, { ...input, password: 'outrasenha' }).catch(
      (e: unknown) => e,
    );

    mock.user.findFirst.mockResolvedValue(null);
    const unknownEmail = await login(prisma, input).catch((e: unknown) => e);

    expect(wrongPassword).toMatchObject({
      code: 'INVALID_CREDENTIALS',
      message: 'E-mail ou senha inválidos',
    });
    expect(unknownEmail).toEqual(wrongPassword);
  });
});
