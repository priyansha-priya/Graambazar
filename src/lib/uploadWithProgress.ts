import { ApiError } from './api';

/**
 * Sends a file as the raw request body and reports upload progress (0 to 1). Uses XMLHttpRequest
 * because fetch cannot report upload progress. Same-origin, so the session cookie goes along.
 * Resolves with the JSON reply; rejects with an ApiError carrying the server's message, or an
 * AbortError when `signal` is aborted.
 */
export function uploadWithProgress<T>(
  url: string,
  file: Blob,
  options: { method?: 'POST' | 'PUT'; onProgress?: (fraction: number) => void; signal?: AbortSignal; fallback?: string } = {}
): Promise<T> {
  const { method = 'POST', onProgress, signal, fallback = 'Could not upload the file. Please try again.' } = options;
  return new Promise<T>((resolve, reject) => {
    if (signal?.aborted) return reject(new DOMException('Upload cancelled.', 'AbortError'));
    const xhr = new XMLHttpRequest();
    xhr.open(method, url);
    xhr.withCredentials = true;
    xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress?.(event.loaded / event.total);
    };
    xhr.onload = () => {
      let data: { error?: string; code?: string } = {};
      try {
        data = JSON.parse(xhr.responseText || '{}');
      } catch {
        // Not JSON (e.g. a proxy error page): use the fallback message.
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress?.(1);
        resolve(data as T);
      } else {
        reject(new ApiError(data.error || fallback, xhr.status, data.code));
      }
    };
    xhr.onerror = () => reject(new ApiError('No connection. Check your internet and try again.', 0));
    xhr.onabort = () => reject(new DOMException('Upload cancelled.', 'AbortError'));
    signal?.addEventListener('abort', () => xhr.abort(), { once: true });
    xhr.send(file);
  });
}
