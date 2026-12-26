export interface AppConfig {
  port: number;
  databaseUrl: string;
  webOrigins: string[];
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  if (!env.DATABASE_URL) {
    throw new Error('DATABASE_URL is not set. Copy .env.example to .env and fill it in.');
  }

  return {
    port: Number(env.PORT ?? 4000),
    databaseUrl: env.DATABASE_URL,
    webOrigins: (env.WEB_ORIGIN ?? 'http://localhost:3000')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
  };
}
