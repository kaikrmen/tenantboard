import type { z } from 'zod';

export class AppError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly extra: Record<string, unknown> = {},
  ) {
    super(message);
  }
}

export const unauthorized = () =>
  new AppError(401, 'unauthorized', 'Sign in or send a valid API key.');

export const forbidden = (detail: string) => new AppError(403, 'forbidden', detail);

export const notFound = (what: string) =>
  new AppError(404, 'not_found', `${what} was not found in this workspace.`);

export const limitReached = (detail: string) => new AppError(409, 'limit_reached', detail);

export function parse<Schema extends z.ZodType>(schema: Schema, value: unknown): z.output<Schema> {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  const issues = result.error.issues.map(({ path, message }) => ({
    path: path.join('.'),
    message,
  }));
  throw new AppError(400, 'invalid_input', 'The request does not match the schema.', { issues });
}
