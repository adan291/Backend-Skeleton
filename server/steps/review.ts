import fs from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import type { ReviewIssue } from '../../shared/factory-types';
import type { FactoryConfig } from '../config';
import { fetchWithTimeout, readJson, UnreachableError, type FetchFn } from '../http';
import { listFiles } from '../workspace';

export const REVIEW_EXTENSIONS = ['.java', '.xml', '.yml', '.yaml', '.properties'];
/** Contrato 3.3: 2 MB como máximo. Se deja margen para el resto del JSON. */
export const REVIEW_MAX_BODY_BYTES = 1_900_000;
const MAX_FILE_BYTES = 200_000;

const issueSchema = z.object({
  severity: z.enum(['high', 'medium', 'low']).catch('low'),
  category: z.string().nullish(),
  file: z.string().nullish(),
  line: z.number().int().nullish().catch(null),
  description: z.string().default(''),
  suggestion: z.string().nullish(),
});

const reviewResponseSchema = z.object({
  verdict: z.enum(['APPROVE', 'REJECT']),
  summary: z.string().nullish(),
  issues: z.array(issueSchema).default([]),
  reviewedFiles: z.number().nullish(),
  skippedFiles: z.number().nullish(),
  model: z.string().nullish(),
});

export type ReviewOutcome =
  | { kind: 'skipped'; reason: string }
  | { kind: 'failed'; reason: string }
  | {
      kind: 'done';
      verdict: 'APPROVE' | 'REJECT';
      summary: string | null;
      issues: ReviewIssue[];
      reviewedFiles: number | null;
      skippedFiles: number;
      model: string | null;
    };

export async function collectReviewFiles(jobDir: string): Promise<{ files: Array<{ path: string; content: string }>; skipped: number }> {
  const all = (await listFiles(jobDir)).filter(f => REVIEW_EXTENSIONS.includes(path.extname(f).toLowerCase()));
  // Primero el código Java, que es lo que más interesa revisar.
  all.sort((a, b) => Number(!a.endsWith('.java')) - Number(!b.endsWith('.java')) || a.localeCompare(b));
  const files: Array<{ path: string; content: string }> = [];
  let size = 0;
  let skipped = 0;
  for (const rel of all) {
    const content = await fs.readFile(path.join(jobDir, ...rel.split('/')), 'utf8');
    const bytes = Buffer.byteLength(JSON.stringify({ path: rel, content }), 'utf8') + 1;
    if (bytes > MAX_FILE_BYTES || size + bytes > REVIEW_MAX_BODY_BYTES) {
      skipped++;
      continue;
    }
    size += bytes;
    files.push({ path: rel, content });
  }
  return { files, skipped };
}

export async function runReview(
  cfg: FactoryConfig,
  fetchImpl: FetchFn,
  jobDir: string,
  context: { projectName: string; stack: string[] },
): Promise<ReviewOutcome> {
  if (!cfg.reviewerApiKey) return { kind: 'skipped', reason: 'REVIEWER_API_KEY no está configurada en el BFF' };
  const { files, skipped } = await collectReviewFiles(jobDir);
  if (files.length === 0) return { kind: 'skipped', reason: 'No hay ficheros .java/.xml/.yml/.properties que revisar' };

  let res: Response;
  try {
    res = await fetchWithTimeout(fetchImpl, 'DiscordIA', `${cfg.reviewerUrl}/api/review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cfg.reviewerApiKey}` },
      body: JSON.stringify({ files, context }),
    }, cfg.reviewerTimeoutMs);
  } catch (e) {
    if (e instanceof UnreachableError) {
      return e.timedOut
        ? { kind: 'failed', reason: `La revisión no terminó en ${Math.round(cfg.reviewerTimeoutMs / 1000)} s` }
        : { kind: 'skipped', reason: 'El servicio de revisión (DiscordIA) no responde' };
    }
    throw e;
  }
  const body = await readJson(res);
  if (res.status === 401 || res.status === 403) return { kind: 'failed', reason: 'El servicio de revisión rechazó REVIEWER_API_KEY' };
  if (res.status === 413) return { kind: 'failed', reason: 'El servicio de revisión rechazó el tamaño de la petición (413)' };
  if (!res.ok) {
    const err = body && typeof body === 'object' && typeof (body as { error?: unknown }).error === 'string'
      ? (body as { error: string }).error.slice(0, 300)
      : `HTTP ${res.status}`;
    return { kind: 'failed', reason: `La revisión falló: ${err}` };
  }
  const parsed = reviewResponseSchema.safeParse(body);
  if (!parsed.success) return { kind: 'failed', reason: 'Respuesta del servicio de revisión con formato inesperado' };
  const d = parsed.data;
  return {
    kind: 'done',
    verdict: d.verdict,
    summary: d.summary ?? null,
    issues: d.issues.map(i => ({
      severity: i.severity,
      category: i.category ?? null,
      file: i.file ?? null,
      line: i.line ?? null,
      description: i.description,
      suggestion: i.suggestion ?? null,
    })),
    reviewedFiles: d.reviewedFiles ?? files.length,
    skippedFiles: (d.skippedFiles ?? 0) + skipped,
    model: d.model ?? null,
  };
}
