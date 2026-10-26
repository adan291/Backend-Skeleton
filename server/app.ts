import express, { type NextFunction, type Request, type Response as ExpressResponse } from 'express';
import fs from 'node:fs/promises';
import type { FactoryHealth, RelationSuggestion, ServiceHealth, ServiceName } from '../shared/factory-types';
import { mapConfigToSuggestRequest, validateConfigNames } from '../shared/mapping';
import type { ProjectConfig } from '../src/types';
import type { FactoryConfig } from './config';
import { fetchWithTimeout, HttpError, readJson, UnreachableError, type FetchFn } from './http';
import { JobManager, QueueFullError } from './jobs';
import { createJobSchema, feedbackSchema, suggestSchema, zodMessage } from './schemas';
import { buildZip, JOB_ID_RE } from './workspace';

export const BODY_LIMIT = '1mb';

export interface AppDeps {
  cfg: FactoryConfig;
  fetchImpl?: FetchFn;
  jobs?: JobManager;
  logger?: Pick<Console, 'info' | 'error'>;
}

type Handler = (req: Request, res: ExpressResponse) => Promise<void>;
const wrap = (fn: Handler) => (req: Request, res: ExpressResponse, next: NextFunction) => fn(req, res).catch(next);

function rfc7807Detail(body: unknown): string | null {
  if (body && typeof body === 'object') {
    const b = body as Record<string, unknown>;
    if (typeof b.detail === 'string') return b.detail.slice(0, 300);
    if (typeof b.title === 'string') return b.title.slice(0, 300);
  }
  return null;
}

export function createApp(deps: AppDeps) {
  const { cfg } = deps;
  const fetchImpl = deps.fetchImpl ?? fetch;
  const logger = deps.logger ?? console;
  const jobs = deps.jobs ?? new JobManager(cfg, fetchImpl, logger);

  const app = express();
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('Cache-Control', 'no-store');
    next();
  });
  app.use(express.json({ limit: BODY_LIMIT }));

  const router = express.Router();

  // ---- health ----
  async function probe(name: ServiceName, url: string): Promise<ServiceHealth> {
    const t0 = Date.now();
    try {
      const res = await fetchWithTimeout(fetchImpl, name, url, { method: 'GET' }, cfg.healthTimeoutMs);
      await res.arrayBuffer().catch(() => undefined);
      const latencyMs = Date.now() - t0;
      return res.ok
        ? { status: 'up', latencyMs, detail: null }
        : { status: 'down', latencyMs, detail: `HTTP ${res.status}` };
    } catch (e) {
      return { status: 'down', latencyMs: null, detail: e instanceof UnreachableError && e.timedOut ? 'sin respuesta a tiempo' : 'no responde' };
    }
  }

  router.get('/health', wrap(async (_req, res) => {
    const [generator, relations, checker, reviewer] = await Promise.all([
      probe('generator', `${cfg.generatorUrl}/api/v1/health`),
      probe('relations', `${cfg.relationsUrl}/api/v1/health`),
      probe('checker', `${cfg.checkerUrl}/status`),
      // /api/status es el único endpoint de DiscordIA que no exige el token
      probe('reviewer', `${cfg.reviewerUrl}/api/status`),
    ]);
    if (reviewer.status === 'up' && !cfg.reviewerApiKey) reviewer.detail = 'sin REVIEWER_API_KEY: la revisión se omitirá';
    const body: FactoryHealth = { generator, relations, checker, reviewer };
    res.json(body);
  }));

  // ---- relaciones (3.2) ----
  async function callRelations(pathName: string, payload: unknown): Promise<{ status: number; body: unknown }> {
    let upstream: Response;
    try {
      upstream = await fetchWithTimeout(fetchImpl, 'relations', `${cfg.relationsUrl}/api/v1${pathName}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
      }, cfg.relationsTimeoutMs);
    } catch (e) {
      if (e instanceof UnreachableError) {
        throw new HttpError(503, e.timedOut
          ? 'El servicio de relaciones no respondió a tiempo'
          : 'El servicio de relaciones (RelacionarClases, puerto 8095) no responde');
      }
      throw e;
    }
    const body = await readJson(upstream);
    if (!upstream.ok) {
      const detail = rfc7807Detail(body);
      const status = upstream.status === 413 || upstream.status === 400 ? upstream.status : 502;
      throw new HttpError(status, `El servicio de relaciones respondió ${upstream.status}${detail ? `: ${detail}` : ''}`);
    }
    return { status: upstream.status, body };
  }

  router.post('/relations/suggest', wrap(async (req, res) => {
    const parsed = suggestSchema.safeParse(req.body);
    if (!parsed.success) throw new HttpError(400, zodMessage(parsed.error));
    const config: ProjectConfig = parsed.data.config;
    if (config.entities.length === 0) {
      res.json({ suggestions: [], mlAvailable: false, durationMs: 0 });
      return;
    }
    const { body } = await callRelations('/relations/suggest', mapConfigToSuggestRequest(config, parsed.data.options));
    const b = (body ?? {}) as { suggestions?: unknown; mlAvailable?: unknown; durationMs?: unknown };
    if (!Array.isArray(b.suggestions)) throw new HttpError(502, 'Respuesta del servicio de relaciones con formato inesperado');
    const suggestions = (b.suggestions as RelationSuggestion[]).filter(s =>
      s && typeof s.source === 'string' && typeof s.target === 'string' && typeof s.type === 'string');
    res.json({
      suggestions,
      mlAvailable: b.mlAvailable === true,
      durationMs: typeof b.durationMs === 'number' ? b.durationMs : null,
    });
  }));

  router.post('/relations/feedback', wrap(async (req, res) => {
    const parsed = feedbackSchema.safeParse(req.body);
    if (!parsed.success) throw new HttpError(400, zodMessage(parsed.error));
    await callRelations('/relations/feedback', parsed.data);
    res.status(202).json({ ok: true });
  }));

  // ---- jobs ----
  router.post('/jobs', wrap(async (req, res) => {
    const parsed = createJobSchema.safeParse(req.body);
    if (!parsed.success) throw new HttpError(400, zodMessage(parsed.error));
    const config: ProjectConfig = parsed.data.config;
    const nameErrors = validateConfigNames(config);
    if (nameErrors.length) {
      res.status(400).json({ error: nameErrors[0], errors: nameErrors.slice(0, 50) });
      return;
    }
    try {
      const state = jobs.create({
        config,
        steps: { checker: parsed.data.steps?.checker ?? true, review: parsed.data.steps?.review ?? true },
      });
      res.status(202).json({ jobId: state.jobId });
    } catch (e) {
      if (e instanceof QueueFullError) throw new HttpError(429, 'Hay demasiados jobs en cola; inténtalo más tarde');
      throw e;
    }
  }));

  function jobIdParam(req: Request): string {
    const id = String(req.params.id || '');
    if (!JOB_ID_RE.test(id)) throw new HttpError(404, 'Job no encontrado');
    return id;
  }

  router.get('/jobs/:id', wrap(async (req, res) => {
    const state = jobs.get(jobIdParam(req));
    if (!state) throw new HttpError(404, 'Job no encontrado');
    res.json(state);
  }));

  router.get('/jobs/:id/zip', wrap(async (req, res) => {
    const id = jobIdParam(req);
    const state = jobs.get(id);
    if (!state) throw new HttpError(404, 'Job no encontrado');
    if (state.steps.generate.status !== 'done') throw new HttpError(409, 'El proyecto aún no está generado');
    try {
      await fs.access(state.workspace);
    } catch {
      throw new HttpError(410, 'El workspace del job ya no existe');
    }
    const name = (jobs.artifactId(id) || 'project').replace(/[^a-z0-9-]/g, '') || 'project';
    const zip = await buildZip(state.workspace, name);
    res.set('Content-Type', 'application/zip');
    res.set('Content-Disposition', `attachment; filename="${name}.zip"`);
    res.send(zip);
  }));

  app.use('/factory', router);

  app.use((_req, res) => {
    res.status(404).json({ error: 'No encontrado' });
  });

  // Errores: nunca se devuelven trazas ni mensajes internos.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  app.use((err: unknown, _req: Request, res: ExpressResponse, _next: NextFunction) => {
    if (err instanceof HttpError) {
      res.status(err.status).json({ error: err.message });
      return;
    }
    const e = err as { type?: string; status?: number };
    if (e?.type === 'entity.too.large') {
      res.status(413).json({ error: `El cuerpo supera el límite de ${BODY_LIMIT}` });
      return;
    }
    if (e?.type === 'entity.parse.failed') {
      res.status(400).json({ error: 'JSON no válido' });
      return;
    }
    logger.error('[factory] error no controlado', err);
    res.status(500).json({ error: 'Error interno del BFF' });
  });

  return { app, jobs };
}
