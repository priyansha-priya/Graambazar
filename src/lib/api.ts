/** Error from our API: HTTP status plus the server's `error` text, ready to show. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(url: string, init: RequestInit, fallback: string): Promise<T> {
  // Same-origin calls carry the Better Auth session cookie.
  const response = await fetch(url, init);
  const data = (await response.json().catch(() => ({}))) as { error?: string; code?: string };
  if (!response.ok) throw new ApiError(data.error || fallback, response.status, data.code);
  return data as T;
}

export function apiGet<T>(url: string, fallback = 'Unable to load this right now.'): Promise<T> {
  return request<T>(url, {}, fallback);
}

export function apiSend<T>(
  url: string,
  method: 'POST' | 'PATCH' | 'PUT' | 'DELETE',
  body?: unknown,
  fallback = 'Unable to save this right now.'
): Promise<T> {
  return request<T>(
    url,
    {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    },
    fallback
  );
}
