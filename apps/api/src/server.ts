import { buildApp } from './app.js';
import { env } from './env.js';

async function main() {
  const app = await buildApp();

  const shutdown = async (signal: NodeJS.Signals) => {
    app.log.info(`${signal} recebido, encerrando...`);
    try {
      await app.close();
      process.exit(0);
    } catch (err) {
      app.log.error(err, 'erro ao encerrar');
      process.exit(1);
    }
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);

  await app.listen({ host: env.HOST, port: env.PORT });
}

main().catch((err) => {
  console.error('❌ Falha ao iniciar a API:', err);
  process.exit(1);
});
