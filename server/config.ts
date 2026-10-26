import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export interface FactoryConfig {
  host: string;
  port: number;
  generatorUrl: string;
  relationsUrl: string;
  checkerUrl: string;
  reviewerUrl: string;
  /** Solo en el servidor. Nunca se envía al navegador ni se escribe en logs. */
  reviewerApiKey: string;
  workspace: string;
  /** Directorio desde el que se ejecuta Project Checker (resuelve su output_dir relativo). */
  checkerHome: string;
  /** Si se define, sustituye al output_dir que devuelve GET /config de Project Checker. */
  checkerOutputDir: string;
  checkerOwasp: boolean;
  checkerPollMs: number;
  checkerTimeoutMs: number;
  generatorTimeoutMs: number;
  reviewerTimeoutMs: number;
  relationsTimeoutMs: number;
  healthTimeoutMs: number;
  workspaceTtlMs: number;
  cleanupIntervalMs: number;
  maxPendingJobs: number;
}

function int(value: string | undefined, fallback: number): number {
  const n = value === undefined || value === '' ? NaN : Number(value);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : fallback;
}

function bool(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined || value === '') return fallback;
  return ['1', 'true', 'yes', 'on'].includes(value.toLowerCase());
}

function url(value: string | undefined, fallback: string): string {
  return (value && value.trim() ? value.trim() : fallback).replace(/\/+$/, '');
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): FactoryConfig {
  const workspace = env.FACTORY_WORKSPACE?.trim()
    ? path.resolve(REPO_ROOT, env.FACTORY_WORKSPACE.trim())
    : path.resolve(REPO_ROOT, '..', '.factory-workspace');
  return {
    host: env.FACTORY_HOST?.trim() || '127.0.0.1',
    port: int(env.FACTORY_PORT, 3100),
    generatorUrl: url(env.GENERATOR_URL, 'http://127.0.0.1:8080'),
    relationsUrl: url(env.RELATIONS_URL, 'http://127.0.0.1:8095'),
    checkerUrl: url(env.CHECKER_URL, 'http://127.0.0.1:8765'),
    reviewerUrl: url(env.REVIEWER_URL, 'http://127.0.0.1:3001'),
    reviewerApiKey: env.REVIEWER_API_KEY?.trim() || '',
    workspace,
    checkerHome: env.CHECKER_HOME?.trim() || 'D:\\APPDirectives\\uok-util',
    checkerOutputDir: env.CHECKER_OUTPUT_DIR?.trim() || '',
    checkerOwasp: bool(env.CHECKER_OWASP, false),
    checkerPollMs: int(env.CHECKER_POLL_MS, 2000),
    checkerTimeoutMs: int(env.CHECKER_TIMEOUT_MS, 10 * 60_000),
    generatorTimeoutMs: int(env.GENERATOR_TIMEOUT_MS, 60_000),
    // Un proyecto se revisa en varios lotes de hasta 180 s cada uno (REVIEW_TIMEOUT_MS de DiscordIA)
    reviewerTimeoutMs: int(env.REVIEWER_TIMEOUT_MS, 15 * 60_000),
    relationsTimeoutMs: int(env.RELATIONS_TIMEOUT_MS, 30_000),
    healthTimeoutMs: int(env.HEALTH_TIMEOUT_MS, 1500),
    workspaceTtlMs: int(env.WORKSPACE_TTL_MS, 24 * 3600_000),
    cleanupIntervalMs: int(env.CLEANUP_INTERVAL_MS, 3600_000),
    maxPendingJobs: int(env.MAX_PENDING_JOBS, 20),
  };
}
