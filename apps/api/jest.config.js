/**
 * Testes unitários da API. Jest em modo ESM (o Prisma Client gerado usa `import.meta`), por isso
 * o script `test` liga `--experimental-vm-modules`. O `@swc/jest` só remove os tipos: a checagem
 * fica com o `pnpm typecheck`.
 *
 * @type {import('jest').Config}
 */
export default {
  testEnvironment: 'node',
  roots: ['<rootDir>/src'],
  testMatch: ['**/*.test.ts'],
  extensionsToTreatAsEsm: ['.ts'],
  transform: {
    '^.+\\.ts$': [
      '@swc/jest',
      {
        jsc: { parser: { syntax: 'typescript' }, target: 'es2022' },
        module: { type: 'es6' },
      },
    ],
  },
  // Imports relativos usam `.js` (padrão NodeNext), mas o arquivo no disco é `.ts`.
  moduleNameMapper: {
    '^(\\.{1,2}/.*)\\.js$': '$1',
  },
  clearMocks: true,
};
