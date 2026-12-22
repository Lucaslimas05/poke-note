// Config só do app: roda com o ESLint 9 do próprio app, porque o eslint-config-expo ainda
// não funciona no ESLint 10 da raiz (que ignora apps/mobile).
// O `pnpm lint` da raiz chama este lint depois do seu.
import expoConfig from 'eslint-config-expo/flat.js';
import prettier from 'eslint-config-prettier';
import { defineConfig } from 'eslint/config';

export default defineConfig([
  {
    ignores: ['android/**', 'ios/**', '.expo/**', 'dist/**', 'expo-env.d.ts'],
  },
  ...expoConfig,
  {
    files: ['**/*.ts', '**/*.tsx'],
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      '@typescript-eslint/consistent-type-imports': 'error',
    },
  },
  {
    // Config do Jest roda no Node (CommonJS).
    files: ['jest.config.js'],
    languageOptions: { globals: { __dirname: 'readonly' } },
  },
  prettier,
]);
