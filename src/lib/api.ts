export async function safeApiFetchJson<T>(
  url: string,
  init?: RequestInit,
  retries = 2
): Promise<T> {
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
        if (attempt < retries) {
          await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
          continue;
        }
        throw new Error(
          'The checkout and tracking service is momentarily unavailable. Please try again.'
        );
      }

      let parsed: unknown = null;
      if (trimmed.length > 0) {
        try {
          parsed = JSON.parse(trimmed);
        } catch {
          if (attempt < retries) {
            await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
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
      lastError = err instanceof Error ? err : new Error('Network request failed.');
      const isNetworkOrTransient =
        lastError.message.includes('Failed to fetch') ||
        lastError.message.includes('NetworkError') ||
        lastError.message.includes('momentarily unavailable');

      if (attempt < retries && isNetworkOrTransient) {
        await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
        continue;
      }
      throw lastError;
    }
  }

  throw lastError ?? new Error('Unable to complete request. Please try again.');
}
