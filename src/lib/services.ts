/**
 * Único sitio con URLs de servicios en el frontend.
 * El navegador solo habla con el BFF (/factory). En desarrollo Vite redirige
 * /factory a VITE_FACTORY_URL (por defecto http://127.0.0.1:3100).
 */
export const FACTORY_BASE = '/factory';

export const factoryUrls = {
  health: () => `${FACTORY_BASE}/health`,
  relationsSuggest: () => `${FACTORY_BASE}/relations/suggest`,
  relationsFeedback: () => `${FACTORY_BASE}/relations/feedback`,
  jobs: () => `${FACTORY_BASE}/jobs`,
  job: (id: string) => `${FACTORY_BASE}/jobs/${encodeURIComponent(id)}`,
  jobZip: (id: string) => `${FACTORY_BASE}/jobs/${encodeURIComponent(id)}/zip`,
};

export class FactoryError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = 'FactoryError';
  }
}

/** fetch JSON contra el BFF; comprueba response.ok y extrae el mensaje de error. */
export async function factoryFetch<T>(url: string, init: RequestInit = {}, timeoutMs = 30000): Promise<T> {
  const controller = new AbortController();
  const onAbort = () => controller.abort();
  init.signal?.addEventListener('abort', onAbort);
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    let response: Response;
    try {
      response = await fetch(url, {
        ...init,
        headers: { 'Content-Type': 'application/json', ...(init.headers || {}) },
        signal: controller.signal,
      });
    } catch (e) {
      if ((e as Error).name === 'AbortError') {
        throw new FactoryError(init.signal?.aborted ? 'Cancelado' : `Sin respuesta en ${timeoutMs / 1000} s`, 0);
      }
      throw new FactoryError('No se puede contactar con el BFF de la fábrica (¿está arrancado en el puerto 3100?)', 0);
    }
    const text = await response.text();
    let body: unknown = null;
    try { body = text ? JSON.parse(text) : null; } catch { body = null; }
    if (!response.ok) {
      const msg = (body && typeof body === 'object' && 'error' in body && typeof (body as any).error === 'string')
        ? (body as any).error
        : response.status === 502 || response.status === 504
          ? 'El BFF de la fábrica no responde'
          : `Error HTTP ${response.status}`;
      throw new FactoryError(msg, response.status);
    }
    return body as T;
  } finally {
    clearTimeout(timeoutId);
    init.signal?.removeEventListener('abort', onAbort);
  }
}
