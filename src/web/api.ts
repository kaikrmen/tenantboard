import type { Card, Problem, SessionInfo } from '../shared/contract.js';

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  /** Sent with a version conflict: the card as it is now. */
  readonly current: Card | undefined;

  constructor(problem: Problem & { current?: Card }) {
    super(problem.detail);
    this.status = problem.status;
    this.code = problem.code;
    this.current = problem.current;
  }
}

let csrfToken = '';

export async function request<Result>(
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
  path: string,
  body?: object,
): Promise<Result> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: {
        'x-csrf-token': csrfToken,
        ...(body && { 'content-type': 'application/json' }),
      },
      ...(body && { body: JSON.stringify(body) }),
    });
  } catch {
    throw offline();
  }
  if (response.status === 204) return null as Result;
  const data: unknown = await response.json().catch(() => {
    throw offline();
  });
  if (!response.ok) throw new ApiError(data as Problem);
  return data as Result;
}

const offline = () =>
  new ApiError({
    title: 'unreachable',
    status: 0,
    code: 'unreachable',
    detail: 'The server could not be reached. Check your connection.',
  });

export async function loadSession(): Promise<SessionInfo | null> {
  try {
    const session = await request<SessionInfo | null>('GET', '/session');
    csrfToken = session?.csrfToken ?? '';
    return session;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}
