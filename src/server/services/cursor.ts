import type { z } from 'zod';
import { AppError } from '../errors.js';

/**
 * A cursor is the sort key of the last item sent, so the next page starts there even if
 * rows were added or removed in between. Clients should treat it as opaque text.
 */
export function encodeCursor(sortKey: string[]): string {
  return Buffer.from(JSON.stringify(sortKey)).toString('base64url');
}

export function decodeCursor<Key extends string[]>(cursor: string, schema: z.ZodType<Key>): Key {
  try {
    return schema.parse(JSON.parse(Buffer.from(cursor, 'base64url').toString()));
  } catch {
    throw new AppError(400, 'invalid_cursor', 'The cursor is not valid.');
  }
}
