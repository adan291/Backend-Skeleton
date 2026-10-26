export type FetchFn = typeof fetch;

/** Error al contactar con un servicio (caído o sin respuesta a tiempo). */
export class UnreachableError extends Error {
  constructor(readonly service: string, readonly timedOut: boolean) {
    super(timedOut ? `${service} no respondió a tiempo` : `${service} no responde`);
    this.name = 'UnreachableError';
  }
}

/** Error con mensaje apto para el cliente y código HTTP. */
export class HttpError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
    this.name = 'HttpError';
  }
}

export async function fetchWithTimeout(
  fetchImpl: FetchFn,
  service: string,
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetchImpl(url, { ...init, signal: controller.signal });
  } catch {
    throw new UnreachableError(service, controller.signal.aborted);
  } finally {
    clearTimeout(timer);
  }
}

/** Lee el cuerpo como JSON sin lanzar si no lo es. */
export async function readJson(res: Response): Promise<unknown> {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
