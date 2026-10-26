import fs from 'node:fs/promises';
import path from 'node:path';
import JSZip from 'jszip';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import type { JobState } from '../../shared/factory-types';
import { defaultProjectConfig } from '../../src/types';
import { createApp } from '../app';
import type { FactoryConfig } from '../config';
import { C, G, json, R, silentLogger, stubFetch, tempConfig, V, type StubHandler } from './helpers';

const GENERATED_FILES = [
  { path: 'pom.xml', content: '<project/>' },
  { path: 'src/main/java/com/example/demo/entity/User.java', content: 'class User {}' },
  { path: 'src/main/resources/application.yml', content: 'server:\n  port: 8080\n' },
  { path: 'README.md', content: '# demo' },
];

const generatorOk: StubHandler = () => json({ success: true, message: 'ok', files: GENERATED_FILES });

/** Simula Project Checker: idle -> running durante dos sondeos -> idle con log ANSI. */
function checkerStub(cfg: FactoryConfig, opts: { owaspReport?: boolean } = {}) {
  let polls = 0;
  let started = false;
  const reportsDir = path.join(cfg.checkerHome, 'reportes');
  const log =
    '\x1b[0;36m[Motor] Iniciando análisis de cola\x1b[0m\n' +
    '<!--CHECK_START:utf8-->\n\x1b[0;36m[UTF-8] Iniciando análisis de codificación...\x1b[0m\n' +
    '\x1b[1;33m[!] src/Legacy.java: ISO-8859-1 (90%)\x1b[0m\n' +
    '\x1b[1;33m[UTF-8] 1/4 ficheros con codificación incorrecta\x1b[0m\n<!--CHECK_END:utf8:done-->\n' +
    '\x1b[0;36m[Motor] RESUMEN DE ANÁLISIS\x1b[0m\n';
  const routes: Record<string, StubHandler> = {
    [`GET ${C}/status`]: () => {
      if (!started) return json({ running: false, queue: [], ok: true });
      polls++;
      return json({ running: polls <= 2, queue: [], ok: true });
    },
    [`GET ${C}/config`]: () => json({ ok: true, output_dir: './reportes' }),
    [`POST ${C}/run`]: async (_u, init) => {
      const form = init.body as FormData;
      expect(form.get('check_utf8')).toBe('true');
      expect(form.get('check_owasp')).toBe('false');
      expect(form.get('check_kiuwan')).toBe('false');
      expect(form.get('check_git_ai')).toBe('false');
      const projectPath = String(form.get('project_path'));
      await fs.access(projectPath);
      const dir = path.join(reportsDir, path.basename(projectPath));
      await fs.mkdir(dir, { recursive: true });
      if (opts.owaspReport) {
        await fs.writeFile(path.join(dir, 'dependency-check-report.json'), JSON.stringify({
          dependencies: [{ vulnerabilities: [{ severity: 'HIGH' }, { severity: 'MEDIUM' }] }, { vulnerabilities: [] }],
        }));
      }
      started = true;
      return json({ ok: true, message: 'Análisis iniciado' });
    },
    [`GET ${C}/log`]: url => {
      const pos = Number(url.searchParams.get('pos') || 0);
      return json({ chunk: log.slice(pos), pos: log.length, done: true, queue: [], ok: true });
    },
  };
  return routes;
}

const reviewOk: StubHandler = (_u, init) => {
  const body = JSON.parse(String(init.body));
  expect((init.headers as Record<string, string>).Authorization).toBe('Bearer test-key');
  expect(body.files.map((f: { path: string }) => f.path).sort()).toEqual([
    'pom.xml', 'src/main/java/com/example/demo/entity/User.java', 'src/main/resources/application.yml',
  ]);
  expect(body.context.projectName).toBe('demo');
  return json({
    verdict: 'REJECT', summary: 'Falta validación',
    issues: [{ severity: 'high', category: 'security', file: 'src/main/java/com/example/demo/entity/User.java', line: 1, description: '<b>x</b>', suggestion: 'Añadir @Valid' }],
    reviewedFiles: 3, skippedFiles: 0, model: 'test-model',
  });
};

async function waitJob(app: Parameters<typeof request>[0], jobs: { idle(): Promise<void> }, jobId: string): Promise<JobState> {
  await jobs.idle();
  const res = await request(app).get(`/factory/jobs/${jobId}`).expect(200);
  return res.body as JobState;
}

async function setup(routes: (cfg: FactoryConfig) => Record<string, StubHandler>, overrides: Partial<FactoryConfig> = {}) {
  const cfg = await tempConfig(overrides);
  const fetchStub = stubFetch(routes(cfg));
  const { app, jobs } = createApp({ cfg, fetchImpl: fetchStub.impl, logger: silentLogger });
  return { cfg, app, jobs, calls: fetchStub.calls };
}

describe('GET /factory/health', () => {
  it('responde con todos los servicios down si están caídos', async () => {
    const { app } = await setup(() => ({}));
    const res = await request(app).get('/factory/health').expect(200);
    for (const s of ['generator', 'relations', 'checker', 'reviewer']) {
      expect(res.body[s].status).toBe('down');
    }
  });

  it('marca up los que responden', async () => {
    const { app } = await setup(() => ({
      [`GET ${G}/api/v1/health`]: () => json({ status: 'UP' }),
      [`GET ${R}/api/v1/health`]: () => json({ status: 'ok', mlAvailable: true }),
      [`GET ${C}/status`]: () => json({ running: false, queue: [], ok: true }),
      [`GET ${V}/api/status`]: () => json({ status: 'ok', mode: 'api-only' }),
    }));
    const res = await request(app).get('/factory/health').expect(200);
    expect(res.body.generator.status).toBe('up');
    expect(res.body.relations.status).toBe('up');
    expect(res.body.checker.status).toBe('up');
    expect(res.body.reviewer.status).toBe('up');
    expect(res.body.reviewer.detail).toMatch(/REVIEWER_API_KEY/);
  });
});

describe('POST /factory/jobs', () => {
  it('job completo feliz: generate, checker y review', async () => {
    const { app, jobs, cfg, calls } = await setup(cfg => ({
      [`POST ${G}/api/v1/generate/project`]: generatorOk,
      ...checkerStub(cfg, { owaspReport: true }),
      [`POST ${V}/api/review`]: reviewOk,
    }), { reviewerApiKey: 'test-key' });

    const created = await request(app).post('/factory/jobs').send({ config: defaultProjectConfig }).expect(202);
    expect(created.body.jobId).toMatch(/^[0-9a-f-]{36}$/);
    const state = await waitJob(app, jobs, created.body.jobId);

    expect(state.status).toBe('done');
    expect(state.error).toBeNull();
    expect(state.workspace).toBe(path.join(cfg.workspace, created.body.jobId));
    expect(state.steps.generate).toMatchObject({ status: 'done', files: 4 });
    expect(state.steps.generate.warnings.length).toBeGreaterThan(0);

    expect(state.steps.checker.status).toBe('done');
    expect(state.steps.checker.summary).toMatchObject({
      checks: [{ name: 'utf8', status: 'done' }], errors: 0, warnings: 1,
      owasp: { dependencies: 2, vulnerabilities: 2, bySeverity: { HIGH: 1, MEDIUM: 1 } },
    });
    expect(state.steps.checker.summary!.excerpt).not.toContain('\x1b');
    expect(state.steps.checker.summary!.excerpt).not.toContain('<!--');
    expect(state.steps.checker.reportDir).toBe(path.join(cfg.checkerHome, 'reportes', created.body.jobId));

    expect(state.steps.review).toMatchObject({ status: 'done', verdict: 'REJECT', reviewedFiles: 3, model: 'test-model' });
    expect(state.steps.review.issues[0]).toMatchObject({ severity: 'high', line: 1, suggestion: 'Añadir @Valid' });

    // El generador recibió el mapeo con responseFormat JSON.
    const genCall = calls.find(c => c.key.endsWith('/api/v1/generate/project'))!;
    expect(JSON.parse(String(genCall.init.body)).options.responseFormat).toBe('JSON');

    // Ficheros en disco y ZIP
    expect(await fs.readFile(path.join(state.workspace, 'src/main/java/com/example/demo/entity/User.java'), 'utf8')).toBe('class User {}');
    const zipRes = await request(app).get(`/factory/jobs/${created.body.jobId}/zip`)
      .buffer(true).parse((res, cb) => {
        const chunks: Buffer[] = [];
        res.on('data', (c: Buffer) => chunks.push(c));
        res.on('end', () => cb(null, Buffer.concat(chunks)));
      }).expect(200);
    expect(zipRes.headers['content-type']).toBe('application/zip');
    expect(zipRes.headers['content-disposition']).toContain('demo.zip');
    const zip = await JSZip.loadAsync(zipRes.body as Buffer);
    expect(Object.keys(zip.files)).toContain('demo/pom.xml');
  });

  it('ruta "../x" del generador: generate failed y no se escribe nada', async () => {
    const { app, jobs, cfg } = await setup(() => ({
      [`POST ${G}/api/v1/generate/project`]: () => json({
        success: true, files: [{ path: 'ok.txt', content: 'a' }, { path: '../x', content: 'pwned' }],
      }),
    }));
    const created = await request(app).post('/factory/jobs').send({ config: defaultProjectConfig }).expect(202);
    const state = await waitJob(app, jobs, created.body.jobId);
    expect(state.status).toBe('failed');
    expect(state.steps.generate.status).toBe('failed');
    expect(state.error).toMatch(/Ruta no permitida.*\.\.\/x/);
    expect(state.steps.checker).toMatchObject({ status: 'skipped', reason: 'La generación falló' });
    await expect(fs.access(path.join(cfg.workspace, 'x'))).rejects.toThrow();
    await expect(fs.access(path.join(state.workspace, 'ok.txt'))).rejects.toThrow();
    await request(app).get(`/factory/jobs/${created.body.jobId}/zip`).expect(409);
  });

  it('generador caído: generate failed con error claro', async () => {
    const { app, jobs } = await setup(() => ({}));
    const created = await request(app).post('/factory/jobs').send({ config: defaultProjectConfig }).expect(202);
    const state = await waitJob(app, jobs, created.body.jobId);
    expect(state.status).toBe('failed');
    expect(state.steps.generate.status).toBe('failed');
    expect(state.error).toBe('generator-api no responde en http://127.0.0.1:8080. ¿Está arrancado?');
  });

  it('generador responde 400: se muestra el mensaje de validación', async () => {
    const { app, jobs } = await setup(() => ({
      [`POST ${G}/api/v1/generate/project`]: () => json({ status: 400, message: 'Validation failed', validationErrors: { 'entities[0].name': ['reservada'] } }, 400),
    }));
    const created = await request(app).post('/factory/jobs').send({ config: defaultProjectConfig }).expect(202);
    const state = await waitJob(app, jobs, created.body.jobId);
    expect(state.error).toContain('(400): Validation failed (entities[0].name: reservada)');
  });

  it('checker ocupado -> skipped; reviewer sin clave -> skipped', async () => {
    const { app, jobs, calls } = await setup(() => ({
      [`POST ${G}/api/v1/generate/project`]: generatorOk,
      [`GET ${C}/status`]: () => json({ running: true, queue: [], ok: true }),
      [`POST ${V}/api/review`]: reviewOk,
    }));
    const created = await request(app).post('/factory/jobs').send({ config: defaultProjectConfig }).expect(202);
    const state = await waitJob(app, jobs, created.body.jobId);
    expect(state.status).toBe('done');
    expect(state.steps.checker).toMatchObject({ status: 'skipped', reason: 'Project Checker está ocupado con otro análisis' });
    expect(state.steps.review).toMatchObject({ status: 'skipped', reason: 'REVIEWER_API_KEY no está configurada en el BFF' });
    expect(calls.some(c => c.key.includes('/run'))).toBe(false);
    expect(calls.some(c => c.key.includes('/api/review'))).toBe(false);
  });

  it('checker que responde 400 "en curso" a /run -> skipped', async () => {
    const { app, jobs } = await setup(() => ({
      [`POST ${G}/api/v1/generate/project`]: generatorOk,
      [`GET ${C}/status`]: () => json({ running: false, queue: [], ok: true }),
      [`GET ${C}/config`]: () => json({ ok: true, output_dir: './reportes' }),
      [`POST ${C}/run`]: () => json({ ok: false, error: 'Ya hay un análisis en curso' }, 400),
    }));
    const created = await request(app).post('/factory/jobs').send({ config: defaultProjectConfig, steps: { review: false } }).expect(202);
    const state = await waitJob(app, jobs, created.body.jobId);
    expect(state.steps.checker.status).toBe('skipped');
    expect(state.steps.review).toMatchObject({ status: 'skipped', reason: 'Desactivado en la petición' });
  });

  it('checker caído -> skipped con motivo', async () => {
    const { app, jobs } = await setup(() => ({ [`POST ${G}/api/v1/generate/project`]: generatorOk }));
    const created = await request(app).post('/factory/jobs').send({ config: defaultProjectConfig }).expect(202);
    const state = await waitJob(app, jobs, created.body.jobId);
    expect(state.steps.checker).toMatchObject({ status: 'skipped', reason: 'Project Checker no responde' });
  });

  it('los jobs se procesan de uno en uno', async () => {
    let active = 0;
    let maxActive = 0;
    const { app, jobs } = await setup(() => ({
      [`POST ${G}/api/v1/generate/project`]: async () => {
        active++;
        maxActive = Math.max(maxActive, active);
        await new Promise(r => setTimeout(r, 20));
        active--;
        return json({ success: true, files: GENERATED_FILES });
      },
    }));
    const ids = await Promise.all([1, 2, 3].map(async () =>
      (await request(app).post('/factory/jobs').send({ config: defaultProjectConfig, steps: { checker: false, review: false } }).expect(202)).body.jobId));
    await jobs.idle();
    expect(maxActive).toBe(1);
    for (const id of ids) {
      expect((await request(app).get(`/factory/jobs/${id}`)).body.status).toBe('done');
    }
  });

  it('valida la entrada: nombres no válidos, cuerpo mal formado y límites', async () => {
    const { app } = await setup(() => ({}));
    const bad = structuredClone(defaultProjectConfig);
    bad.entities[0].name = 'class';
    const r1 = await request(app).post('/factory/jobs').send({ config: bad }).expect(400);
    expect(r1.body.error).toMatch(/reservada/);

    const r2 = await request(app).post('/factory/jobs').send({ config: { project: {} } }).expect(400);
    expect(typeof r2.body.error).toBe('string');

    await request(app).post('/factory/jobs').set('Content-Type', 'application/json').send('{"config":').expect(400, { error: 'JSON no válido' });

    const huge = { config: { ...defaultProjectConfig, project: { ...defaultProjectConfig.project, description: 'x'.repeat(1_100_000) } } };
    const r3 = await request(app).post('/factory/jobs').send(huge).expect(413);
    expect(r3.body.error).toContain('1mb');

    const many = structuredClone(defaultProjectConfig);
    many.entities = Array.from({ length: 501 }, (_, i) => ({ ...structuredClone(defaultProjectConfig.entities[1]), name: `E${i}`, relations: [] }));
    await request(app).post('/factory/jobs').send({ config: many }).expect(400);
  });

  it('ids de job no válidos o desconocidos -> 404 sin detalles', async () => {
    const { app } = await setup(() => ({}));
    await request(app).get('/factory/jobs/..%2F..%2Fetc').expect(404);
    await request(app).get('/factory/jobs/00000000-0000-0000-0000-000000000000').expect(404, { error: 'Job no encontrado' });
    await request(app).get('/factory/jobs/00000000-0000-0000-0000-000000000000/zip').expect(404);
  });
});

describe('relaciones', () => {
  it('suggest traduce al contrato 3.2 y devuelve las sugerencias', async () => {
    const suggestion = { source: 'Post', target: 'User', type: 'ManyToOne', confidence: 0.82, origin: 'SEMANTIC', fieldName: 'author', mappedBy: null, bidirectional: true };
    const { app, calls } = await setup(() => ({
      [`POST ${R}/api/v1/relations/suggest`]: () => json({ suggestions: [suggestion], mlAvailable: true, durationMs: 12 }),
    }));
    const res = await request(app).post('/factory/relations/suggest').send({ config: defaultProjectConfig }).expect(200);
    expect(res.body).toEqual({ suggestions: [suggestion], mlAvailable: true, durationMs: 12 });
    const sent = JSON.parse(String(calls[0].init.body));
    expect(sent.entities[0].relations).toEqual([{ type: 'OneToMany', targetEntity: 'Post', fieldName: 'posts' }]);
    expect(sent.entities[1].fields).toContainEqual({ name: 'title', type: 'String' });
    expect(sent.options.minConfidence).toBe(0.5);
  });

  it('suggest con el servicio caído -> 503 con mensaje claro', async () => {
    const { app } = await setup(() => ({}));
    const res = await request(app).post('/factory/relations/suggest').send({ config: defaultProjectConfig }).expect(503);
    expect(res.body.error).toMatch(/no responde/);
  });

  it('suggest propaga 413 del servicio', async () => {
    const { app } = await setup(() => ({
      [`POST ${R}/api/v1/relations/suggest`]: () => json({ type: 'about:blank', title: 'Too large', status: 413, detail: 'Más de 500 entidades' }, 413),
    }));
    const res = await request(app).post('/factory/relations/suggest').send({ config: defaultProjectConfig }).expect(413);
    expect(res.body.error).toContain('Más de 500 entidades');
  });

  it('feedback se reenvía tal cual y responde 202', async () => {
    const { app, calls } = await setup(() => ({
      [`POST ${R}/api/v1/relations/feedback`]: () => new Response(null, { status: 202 }),
    }));
    const fb = { source: 'Post', target: 'User', type: 'ManyToOne', decision: 'accepted' };
    await request(app).post('/factory/relations/feedback').send(fb).expect(202);
    expect(JSON.parse(String(calls[0].init.body))).toEqual(fb);
    await request(app).post('/factory/relations/feedback').send({ ...fb, decision: 'maybe' }).expect(400);
  });
});
