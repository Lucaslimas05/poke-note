import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/server.ts'],
  format: ['esm'],
  target: 'node22',
  platform: 'node',
  outDir: 'dist',
  clean: true,
  sourcemap: true,
  // contracts é consumido como fonte TS: entra no bundle em vez de ficar como import externo.
  noExternal: ['@pokenote/contracts'],
});
