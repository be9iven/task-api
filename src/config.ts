import { z } from 'zod';

const configSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3000),
  HOST: z.string().default('0.0.0.0'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  DB_PATH: z.string().default('./data/tasks.db'),
  API_KEYS: z.string().min(1, 'API_KEYS must be set'),
  LOG_LEVEL: z
    .enum(['trace', 'debug', 'info', 'warn', 'error', 'silent'])
    .default('info'),
});

export type AppConfig = {
  port: number;
  host: string;
  nodeEnv: string;
  dbPath: string;
  apiKeys: string[];
  logLevel: string;
};

export function loadConfig(env: Record<string, string | undefined> = process.env): AppConfig {
  const parsed = configSchema.parse(env);
  return {
    port: parsed.PORT,
    host: parsed.HOST,
    nodeEnv: parsed.NODE_ENV,
    dbPath: parsed.DB_PATH,
    apiKeys: parsed.API_KEYS.split(',').map((k) => k.trim()).filter(Boolean),
    logLevel: parsed.LOG_LEVEL,
  };
}
