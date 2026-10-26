import { z } from 'zod';
import type { GenerationRequest } from '../../shared/mapping';
import type { FactoryConfig } from '../config';
import { fetchWithTimeout, readJson, UnreachableError, type FetchFn } from '../http';
import { UnsafePathError, writeFiles } from '../workspace';

const MAX_FILES = 5000;
const MAX_TOTAL_CHARS = 50 * 1024 * 1024;

const generationResponseSchema = z.object({
  success: z.boolean(),
  message: z.string().nullish(),
  files: z.array(z.object({ path: z.string(), content: z.string().nullish() })).nullish(),
});

const errorResponseSchema = z.object({
  message: z.string().nullish(),
  validationErrors: z.record(z.string(), z.array(z.string())).nullish(),
});

export class StepError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'StepError';
  }
}

function clip(s: string, max = 500): string {
  return s.length > max ? `${s.slice(0, max)}…` : s;
}

/** Llama al generador (3.1) con responseFormat JSON y escribe los ficheros en jobDir. */
export async function runGenerate(
  cfg: FactoryConfig,
  fetchImpl: FetchFn,
  request: GenerationRequest,
  jobDir: string,
): Promise<{ files: number }> {
  const url = `${cfg.generatorUrl}/api/v1/generate/project`;
  let res: Response;
  try {
    res = await fetchWithTimeout(fetchImpl, 'generator-api', url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(request),
    }, cfg.generatorTimeoutMs);
  } catch (e) {
    if (e instanceof UnreachableError) {
      throw new StepError(e.timedOut
        ? `generator-api no respondió en ${Math.round(cfg.generatorTimeoutMs / 1000)} s (${cfg.generatorUrl})`
        : `generator-api no responde en ${cfg.generatorUrl}. ¿Está arrancado?`);
    }
    throw e;
  }

  const body = await readJson(res);
  if (res.status === 400) {
    const parsed = errorResponseSchema.safeParse(body);
    const details = parsed.success && parsed.data.validationErrors
      ? Object.entries(parsed.data.validationErrors).map(([k, v]) => `${k}: ${v.join(', ')}`).join('; ')
      : '';
    const msg = parsed.success && parsed.data.message ? parsed.data.message : 'petición no válida';
    throw new StepError(clip(`El generador rechazó la petición (400): ${msg}${details ? ` (${details})` : ''}`));
  }
  if (!res.ok) {
    const parsed = generationResponseSchema.safeParse(body);
    const msg = parsed.success && parsed.data.message ? parsed.data.message : `HTTP ${res.status}`;
    throw new StepError(clip(`El generador falló: ${msg}`));
  }

  const parsed = generationResponseSchema.safeParse(body);
  if (!parsed.success) throw new StepError('Respuesta del generador con formato inesperado (se esperaba GenerationResponse JSON)');
  if (!parsed.data.success) throw new StepError(clip(`El generador falló: ${parsed.data.message || 'sin mensaje'}`));
  const files = parsed.data.files ?? [];
  if (files.length === 0) throw new StepError('El generador no devolvió ficheros');
  if (files.length > MAX_FILES) throw new StepError(`El generador devolvió demasiados ficheros (${files.length})`);
  const total = files.reduce((n, f) => n + (f.content?.length ?? 0), 0);
  if (total > MAX_TOTAL_CHARS) throw new StepError('El proyecto generado supera el tamaño máximo admitido');

  try {
    const written = await writeFiles(jobDir, files.map(f => ({ path: f.path, content: f.content ?? '' })));
    return { files: written };
  } catch (e) {
    if (e instanceof UnsafePathError) throw new StepError(e.message);
    throw e;
  }
}
