import type { IncomingMessage, ServerResponse } from 'node:http';
import { buildApp } from '../src/server/app.js';
import { loadConfig } from '../src/server/config.js';
import { Database } from '../src/server/db/database.js';
import { createPostgresDriver } from '../src/server/db/postgres.js';

/** Vercel entry point. This module runs once per instance, then serves many requests. */
const config = loadConfig(process.env, { local: false });
const db = new Database(createPostgresDriver(config.databaseUrl!));
await db.assertRestrictedRole();

const app = await buildApp({ config, db, logger: { level: 'info' } });
await app.ready();

export default function handler(request: IncomingMessage, response: ServerResponse): void {
  app.server.emit('request', request, response);
}
