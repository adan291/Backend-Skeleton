/**
 * Adaptador de Project Checker (no se modifica; ver FABRICA.md, decisión "Project Checker").
 * Interfaz usada: GET /status, GET /config, POST /run (form-data), GET /log?pos=N.
 * No hay JSON de resultados: el resumen sale del log (sin ANSI) y de los informes en disco.
 *
 * Heurística del log (src/core/engine.py y src/analyzers/*.py de Project Checker):
 *  - Cada check va entre <!--CHECK_START:name--> y <!--CHECK_END:name:done|error-->.
 *  - Errores: líneas con [ERROR], [Error], "Error de validación", "Análisis falló" o "Error inesperado"
 *    (sin contar el resumen final del motor, que repite los mismos errores).
 *  - Avisos: líneas que empiezan por "[!]" (p. ej. ficheros no UTF-8).
 *  - Fin del análisis: "/status" deja de decir running después de haberlo dicho, o el log
 *    contiene "RESUMEN DE ANÁLISIS".
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import type { CheckerCheck, CheckerSummary } from '../../shared/factory-types';
import type { FactoryConfig } from '../config';
import { fetchWithTimeout, readJson, UnreachableError, type FetchFn } from '../http';

export type CheckerOutcome =
  | { kind: 'skipped'; reason: string }
  | { kind: 'failed'; reason: string; summary: CheckerSummary | null; reportDir: string | null }
  | { kind: 'done'; summary: CheckerSummary; reportDir: string | null };

const statusSchema = z.object({ running: z.boolean() });
const logSchema = z.object({ chunk: z.string(), pos: z.number() });
const configSchema = z.object({ output_dir: z.string().nullish() });

const SERVICE = 'Project Checker';
const SUMMARY_MARKER = 'RESUMEN DE ANÁLISIS';
const EXCERPT_LINES = 40;
const EXCERPT_CHARS = 4000;

// eslint-disable-next-line no-control-regex
const ANSI_RE = /\x1b\[[0-9;]*[A-Za-z]/g;
const MARKER_RE = /<!--[A-Z_]+:[^>]*-->/g;
const ERROR_RE = /\[ERROR\]|\[Error\]|Error de validación|Análisis falló|Error inesperado/;

export function stripAnsi(text: string): string {
  return text.replace(ANSI_RE, '');
}

export function summarizeCheckerLog(rawLog: string, durationMs: number): CheckerSummary {
  const checks = new Map<string, CheckerCheck['status']>();
  for (const m of rawLog.matchAll(/<!--CHECK_START:([^>]+?)-->/g)) checks.set(m[1], 'unknown');
  for (const m of rawLog.matchAll(/<!--CHECK_END:([^:>]+):(done|error)-->/g)) checks.set(m[1], m[2] as 'done' | 'error');

  const lines = stripAnsi(rawLog).replace(MARKER_RE, '').split(/\r?\n/);
  let errors = 0;
  let warnings = 0;
  for (const line of lines) {
    const t = line.trim();
    if (!t || t.startsWith('[Motor]')) continue;
    if (ERROR_RE.test(t)) errors++;
    else if (t.startsWith('[!]')) warnings++;
  }
  const meaningful = lines.filter(l => l.trim() !== '');
  let excerpt = meaningful.slice(-EXCERPT_LINES).join('\n');
  if (excerpt.length > EXCERPT_CHARS) excerpt = excerpt.slice(-EXCERPT_CHARS);
  return {
    checks: [...checks].map(([name, status]) => ({ name, status })),
    errors,
    warnings,
    durationMs,
    excerpt,
    owasp: null,
  };
}

async function exists(p: string): Promise<boolean> {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

/** Resume dependency-check-report.json si existe (solo con OWASP activado). */
export async function readOwaspReport(reportDir: string): Promise<CheckerSummary['owasp']> {
  const file = path.join(reportDir, 'dependency-check-report.json');
  if (!(await exists(file))) return null;
  try {
    const data = JSON.parse(await fs.readFile(file, 'utf8')) as {
      dependencies?: Array<{ vulnerabilities?: Array<{ severity?: string }> }>;
    };
    const deps = Array.isArray(data.dependencies) ? data.dependencies : [];
    const bySeverity: Record<string, number> = {};
    let vulnerabilities = 0;
    for (const d of deps) {
      for (const v of d.vulnerabilities ?? []) {
        vulnerabilities++;
        const sev = (v.severity || 'UNKNOWN').toUpperCase();
        bySeverity[sev] = (bySeverity[sev] ?? 0) + 1;
      }
    }
    return { dependencies: deps.length, vulnerabilities, bySeverity };
  } catch {
    return null;
  }
}

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

export async function runChecker(
  cfg: FactoryConfig,
  fetchImpl: FetchFn,
  projectPath: string,
): Promise<CheckerOutcome> {
  const base = cfg.checkerUrl;
  const shortTimeout = Math.max(cfg.healthTimeoutMs, 3000);

  const getStatus = async (): Promise<boolean> => {
    const res = await fetchWithTimeout(fetchImpl, SERVICE, `${base}/status`, { method: 'GET' }, shortTimeout);
    const parsed = statusSchema.safeParse(await readJson(res));
    if (!res.ok || !parsed.success) throw new Error('respuesta de /status inesperada');
    return parsed.data.running;
  };

  // 1. Disponibilidad
  try {
    if (await getStatus()) return { kind: 'skipped', reason: 'Project Checker está ocupado con otro análisis' };
  } catch (e) {
    return { kind: 'skipped', reason: e instanceof UnreachableError ? 'Project Checker no responde' : `Project Checker: ${(e as Error).message}` };
  }

  // 2. Directorio de informes (output_dir de su config; relativo a su directorio de trabajo)
  let outputDir = cfg.checkerOutputDir;
  if (!outputDir) {
    try {
      const res = await fetchWithTimeout(fetchImpl, SERVICE, `${base}/config`, { method: 'GET' }, shortTimeout);
      const parsed = configSchema.safeParse(await readJson(res));
      outputDir = (res.ok && parsed.success && parsed.data.output_dir) || './reportes';
    } catch {
      outputDir = './reportes';
    }
  }
  const reportBase = path.isAbsolute(outputDir) ? outputDir : path.resolve(cfg.checkerHome, outputDir);
  const reportDirCandidate = path.join(reportBase, path.basename(projectPath));

  // 3. Lanzar
  const form = new FormData();
  form.set('project_path', projectPath);
  form.set('check_utf8', 'true');
  form.set('check_owasp', cfg.checkerOwasp ? 'true' : 'false');
  form.set('check_kiuwan', 'false');
  form.set('check_git_ai', 'false');
  const started = Date.now();
  try {
    const res = await fetchWithTimeout(fetchImpl, SERVICE, `${base}/run`, { method: 'POST', body: form }, shortTimeout);
    if (res.status === 400) {
      const body = (await readJson(res)) as { error?: string } | null;
      const msg = body?.error || 'petición rechazada';
      if (/en curso/i.test(msg)) return { kind: 'skipped', reason: 'Project Checker está ocupado con otro análisis' };
      return { kind: 'failed', reason: `Project Checker rechazó el análisis: ${msg.slice(0, 200)}`, summary: null, reportDir: null };
    }
    if (!res.ok) return { kind: 'failed', reason: `Project Checker respondió HTTP ${res.status} a /run`, summary: null, reportDir: null };
  } catch (e) {
    return { kind: 'skipped', reason: e instanceof UnreachableError ? 'Project Checker dejó de responder' : 'Project Checker no aceptó el análisis' };
  }

  // 4. Esperar a que termine
  const readLog = async (): Promise<string> => {
    let pos = 0;
    let log = '';
    for (let i = 0; i < 50; i++) {
      const res = await fetchWithTimeout(fetchImpl, SERVICE, `${base}/log?pos=${pos}`, { method: 'GET' }, 10_000);
      const parsed = logSchema.safeParse(await readJson(res));
      if (!res.ok || !parsed.success) throw new Error('respuesta de /log inesperada');
      log += parsed.data.chunk;
      if (!parsed.data.chunk || parsed.data.pos <= pos) break;
      pos = parsed.data.pos;
    }
    return log;
  };

  let seenRunning = false;
  let finished = false;
  let log = '';
  while (Date.now() - started < cfg.checkerTimeoutMs) {
    await sleep(cfg.checkerPollMs);
    let running: boolean;
    try {
      running = await getStatus();
    } catch {
      continue; // fallo puntual: se reintenta hasta el timeout
    }
    if (running) {
      seenRunning = true;
      continue;
    }
    try {
      log = await readLog();
    } catch {
      continue;
    }
    if (seenRunning || log.includes(SUMMARY_MARKER) || /\[Error\]/.test(stripAnsi(log))) {
      finished = true;
      break;
    }
  }
  const durationMs = Date.now() - started;
  if (!finished) {
    return {
      kind: 'failed',
      reason: `Project Checker no terminó en ${Math.round(cfg.checkerTimeoutMs / 1000)} s`,
      summary: log ? summarizeCheckerLog(log, durationMs) : null,
      reportDir: null,
    };
  }

  // 5. Resumen
  const summary = summarizeCheckerLog(log, durationMs);
  const reportDir = (await exists(reportDirCandidate)) ? reportDirCandidate : null;
  if (reportDir) summary.owasp = await readOwaspReport(reportDir);
  const failedChecks = summary.checks.filter(c => c.status === 'error').map(c => c.name);
  if (summary.checks.length === 0) {
    return { kind: 'failed', reason: 'El log de Project Checker no contiene ningún check ejecutado', summary, reportDir };
  }
  if (failedChecks.length) {
    return { kind: 'failed', reason: `Checks con error: ${failedChecks.join(', ')}`, summary, reportDir };
  }
  return { kind: 'done', summary, reportDir };
}
