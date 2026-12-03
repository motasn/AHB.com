export class StaticBackendUnavailableError extends Error {
  constructor(message = 'Backend API is unavailable on static hosting.') {
    super(message);
    this.name = 'StaticBackendUnavailableError';
  }
}

export function isStaticHostingEnvironment(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.hostname.endsWith('github.io');
}

export async function safeApiFetchJson<T>(
  url: string,
  init?: RequestInit,
  retries = 1
): Promise<T> {
  if (isStaticHostingEnvironment()) {
    throw new StaticBackendUnavailableError();
  }

  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const resp = await fetch(url, {
        ...init,
        headers: {
          Accept: 'application/json',
          ...(init?.headers || {}),
        },
      });

      const contentType = resp.headers.get('content-type') || '';
      const rawText = await resp.text();
      const trimmed = rawText.trim();

      const looksLikeHtml =
        trimmed.startsWith('<') || contentType.toLowerCase().includes('text/html');

      if (looksLikeHtml) {
        if (resp.status === 404) {
          throw new StaticBackendUnavailableError();
        }
        if (attempt < retries) {
          await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
          continue;
        }
        throw new StaticBackendUnavailableError();
      }

      let parsed: unknown = null;
      if (trimmed.length > 0) {
        try {
          parsed = JSON.parse(trimmed);
        } catch {
          if (attempt < retries) {
            await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
            continue;
          }
          throw new Error('Received an unexpected response from the server. Please try again.');
        }
      }

      if (!resp.ok) {
        const serverErr =
          parsed &&
          typeof parsed === 'object' &&
          'error' in parsed &&
          typeof (parsed as { error?: unknown }).error === 'string'
            ? (parsed as { error: string }).error
            : `Request failed with status ${resp.status}.`;
        throw new Error(serverErr);
      }

      return parsed as T;
    } catch (err) {
      if (err instanceof StaticBackendUnavailableError) {
        throw err;
      }
      lastError = err instanceof Error ? err : new Error('Network request failed.');
      const isNetworkTransient =
        lastError.message.includes('Failed to fetch') ||
        lastError.message.includes('NetworkError');

      if (attempt < retries && isNetworkTransient) {
        await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
        continue;
      }
      throw lastError;
    }
  }

  throw lastError ?? new Error('Unable to complete request. Please try again.');
}
