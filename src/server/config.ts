import { z } from 'zod';

const environment = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }).optional(),
  CRON_SECRET: z.string().min(16).optional(),
  TRUSTED_PROXY: z.string().optional(),
  VERCEL: z.string().optional(),
});

export interface Config {
  local: boolean;
  host: string;
  port: number;
  databaseUrl: string | undefined;
  cronSecret: string | undefined;
  trustProxy: boolean | string;
}

/**
 * Local mode must be asked for explicitly. Anything else is treated as a real
 * deployment, where a missing secret stops the process instead of weakening it.
 */
export function loadConfig(env: NodeJS.ProcessEnv, options: { local: boolean }): Config {
  const parsed = environment.safeParse(env);
  if (!parsed.success) {
    throw new Error(`Invalid configuration: ${z.prettifyError(parsed.error)}`);
  }
  const { PORT, DATABASE_URL, CRON_SECRET, TRUSTED_PROXY, VERCEL } = parsed.data;

  if (!options.local) {
    const missing = Object.entries({ DATABASE_URL, CRON_SECRET })
      .filter(([, value]) => value === undefined)
      .map(([name]) => name);
    if (missing.length > 0) {
      throw new Error(`Refusing to start, missing required settings: ${missing.join(', ')}`);
    }
  }

  return {
    local: options.local,
    host: options.local ? '127.0.0.1' : '0.0.0.0',
    port: PORT,
    databaseUrl: DATABASE_URL,
    cronSecret: CRON_SECRET,
    // Vercel overwrites X-Forwarded-For with the client address, so it can be trusted there.
    trustProxy: VERCEL ? true : (TRUSTED_PROXY ?? false),
  };
}
