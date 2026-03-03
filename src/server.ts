import { loadConfig } from './config.js';
import { buildApp } from './app.js';

const config = loadConfig();

const app = await buildApp(config);

const address = await app.listen({ port: config.port, host: config.host });
console.log(`Task API running at ${address}`);
console.log(`API docs available at ${address}/docs`);

const shutdown = async () => {
  await app.close();
  process.exit(0);
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
