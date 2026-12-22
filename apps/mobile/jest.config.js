/**
 * Testes unitários do app: Jest com o preset do Expo e a React Native Testing Library.
 * O pnpm guarda os pacotes em node_modules/.pnpm, por isso o `.pnpm` na lista de pacotes que o
 * Babel precisa transformar (os do React Native são publicados sem compilar).
 */
const expoPreset = require('jest-expo/jest-preset');

const jsTransform = '\\.[jt]sx?$';
const [babelJest, babelOptions] = expoPreset.transform[jsTransform];

// O preset monta a config do Babel e o alias `@/` a partir da pasta de onde o Jest foi chamado.
// Rodando da raiz do monorepo (como faz a extensão Jest Runner do VS Code), ele não acha a config
// do app. Fixar a pasta do app deixa os testes iguais de qualquer lugar.
const babelTransform = [babelJest, { ...babelOptions, root: __dirname, babelrcRoots: __dirname }];

/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  rootDir: __dirname,
  transform: {
    ...expoPreset.transform,
    [jsTransform]: babelTransform,
    // O preset só transforma .js/.ts; o lucide-react-native entrega o build ESM em .mjs.
    '\\.mjs$': babelTransform,
  },
  moduleNameMapper: {
    // O Babel do Expo injeta imports do @babel/runtime em todo arquivo transformado, inclusive
    // nos pacotes de node_modules. Com o pnpm, eles só acham o runtime pela cópia do app.
    '^@babel/runtime/(.*)$': '<rootDir>/node_modules/@babel/runtime/$1',
    '^@/assets/(.*)$': '<rootDir>/assets/$1',
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  roots: ['<rootDir>/src'],
  testMatch: ['**/*.test.tsx', '**/*.test.ts'],
  transformIgnorePatterns: [
    'node_modules/(?!(?:.pnpm|(jest-)?react-native|@react-native(-community)?|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@sentry/react-native|native-base|react-native-svg|lucide-react-native|nativewind|react-native-css))',
  ],
  clearMocks: true,
};
