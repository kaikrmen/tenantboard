import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/server/config.js';
import { Database } from '../src/server/db/database.js';
import { contentSecurityPolicy } from '../src/server/http/security.js';

const complete = {
  DATABASE_URL: 'postgresql://tenantboard_app:secret@db.example.com/tenantboard',
  CRON_SECRET: 'a-long-enough-secret',
};

describe('configuration', () => {
  it('refuses to start a deployment when a required secret is missing', () => {
    expect(() => loadConfig({}, { local: false })).toThrow(/DATABASE_URL, CRON_SECRET/);
    expect(() => loadConfig({ ...complete, CRON_SECRET: undefined }, { local: false })).toThrow(
      /CRON_SECRET/,
    );
    expect(() => loadConfig({ ...complete, CRON_SECRET: 'short' }, { local: false })).toThrow(
      /Invalid configuration/,
    );
    expect(loadConfig(complete, { local: false })).toMatchObject({ local: false, port: 3000 });
  });

  it('trusts the forwarded address on Vercel and nowhere else by default', () => {
    expect(loadConfig(complete, { local: false }).trustProxy).toBe(false);
    expect(loadConfig({ ...complete, VERCEL: '1' }, { local: false }).trustProxy).toBe(true);
  });

  it('refuses a database role that can bypass row-level security', async () => {
    const asOwner = new Database({
      transaction: (work) =>
        work({ query: async <Row>() => [{ name: 'postgres', unsafe: true }] as Row[] }),
      close: async () => {},
    });
    await expect(asOwner.assertRestrictedRole()).rejects.toThrow(/Refusing to start/);
  });

  it('gives static files on Vercel the same policy as the API', async () => {
    const vercel = JSON.parse(await readFile('vercel.json', 'utf8')) as {
      headers: { headers: { key: string; value: string }[] }[];
    };
    const sent = vercel.headers[0]!.headers.find(({ key }) => key === 'Content-Security-Policy');
    const expected = Object.entries(contentSecurityPolicy)
      .map(([directive, sources]) => `${directive} ${sources.join(' ')}`)
      .join(';');
    expect(sent?.value).toBe(expected);
  });
});
