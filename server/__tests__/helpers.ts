import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { loadConfig, type FactoryConfig } from '../config';
import type { FetchFn } from '../http';

export type StubHandler = (url: URL, init: RequestInit) => Response | Promise<Response>;

/**
 * Stub de fetch por "MÉTODO origen+ruta". Lo que no está registrado se comporta
 * como un servicio caído (TypeError: fetch failed). Registra las llamadas.
 */
export function stubFetch(routes: Record<string, StubHandler>) {
  const calls: Array<{ key: string; url: URL; init: RequestInit }> = [];
  const impl: FetchFn = (async (input: string | URL | Request, init: RequestInit = {}) => {
    const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url);
    const key = `${(init.method || 'GET').toUpperCase()} ${url.origin}${url.pathname}`;
    calls.push({ key, url, init });
    const handler = routes[key];
    if (!handler) throw new TypeError('fetch failed');
    return handler(url, init);
  }) as FetchFn;
  return { impl, calls };
}

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

export async function tempConfig(overrides: Partial<FactoryConfig> = {}): Promise<FactoryConfig> {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'factory-test-'));
  return {
    ...loadConfig({}),
    workspace: path.join(root, 'ws'),
    checkerHome: root,
    checkerPollMs: 5,
    checkerTimeoutMs: 2000,
    healthTimeoutMs: 200,
    ...overrides,
  };
}

export const G = 'http://127.0.0.1:8080';
export const R = 'http://127.0.0.1:8090';
export const C = 'http://127.0.0.1:8765';
export const V = 'http://127.0.0.1:3001';

export const silentLogger = { info: () => undefined, error: () => undefined };
