import { randomUUID } from 'node:crypto';
import path from 'node:path';
import type { JobState } from '../shared/factory-types';
import { mapConfigToGenerationRequest } from '../shared/mapping';
import type { ProjectConfig } from '../src/types';
import type { FactoryConfig } from './config';
import type { FetchFn } from './http';
import { runChecker } from './steps/checker';
import { runGenerate, StepError } from './steps/generate';
import { runReview } from './steps/review';

export interface JobInput {
  config: ProjectConfig;
  steps: { checker: boolean; review: boolean };
}

interface JobRecord {
  state: JobState;
  input: JobInput;
  artifactId: string;
  createdMs: number;
}

export class QueueFullError extends Error {}

type Logger = Pick<Console, 'info' | 'error'>;

/** Jobs en memoria con una cola secuencial: se procesa uno cada vez. */
export class JobManager {
  private readonly jobs = new Map<string, JobRecord>();
  private readonly queue: string[] = [];
  private processing: Promise<void> | null = null;

  constructor(
    private readonly cfg: FactoryConfig,
    private readonly fetchImpl: FetchFn,
    private readonly log: Logger = console,
  ) {}

  create(input: JobInput): JobState {
    if (this.queue.length >= this.cfg.maxPendingJobs) throw new QueueFullError();
    const jobId = randomUUID();
    const now = new Date().toISOString();
    const state: JobState = {
      jobId,
      status: 'queued',
      steps: {
        generate: { status: 'pending', files: null, durationMs: null, warnings: [], error: null },
        checker: { status: 'pending', summary: null, reportDir: null, reason: null },
        review: {
          status: 'pending', verdict: null, summary: null, issues: [],
          reviewedFiles: null, skippedFiles: null, model: null, reason: null,
        },
      },
      workspace: path.join(this.cfg.workspace, jobId),
      error: null,
      createdAt: now,
      updatedAt: now,
    };
    this.jobs.set(jobId, { state, input, artifactId: input.config.project.artifactId, createdMs: Date.now() });
    this.queue.push(jobId);
    this.kick();
    return structuredClone(state);
  }

  get(jobId: string): JobState | undefined {
    const rec = this.jobs.get(jobId);
    return rec ? structuredClone(rec.state) : undefined;
  }

  artifactId(jobId: string): string | undefined {
    return this.jobs.get(jobId)?.artifactId;
  }

  /** Promesa que se resuelve cuando la cola queda vacía (útil en tests). */
  async idle(): Promise<void> {
    while (this.processing) await this.processing;
  }

  /** Olvida jobs terminados con más de ttlMs (los directorios los borra cleanupWorkspace). */
  prune(ttlMs: number, now = Date.now()): void {
    for (const [id, rec] of this.jobs) {
      const finished = rec.state.status === 'done' || rec.state.status === 'failed';
      if (finished && now - rec.createdMs > ttlMs) this.jobs.delete(id);
    }
  }

  private kick(): void {
    if (this.processing) return;
    this.processing = (async () => {
      try {
        while (this.queue.length) {
          const id = this.queue.shift()!;
          const rec = this.jobs.get(id);
          if (rec) await this.run(rec);
        }
      } finally {
        this.processing = null;
      }
    })();
  }

  private touch(rec: JobRecord): void {
    rec.state.updatedAt = new Date().toISOString();
  }

  private async run(rec: JobRecord): Promise<void> {
    const { state, input } = rec;
    const steps = state.steps;
    state.status = 'running';
    this.touch(rec);

    // generate
    steps.generate.status = 'running';
    const t0 = Date.now();
    try {
      const { request, warnings } = mapConfigToGenerationRequest(input.config);
      steps.generate.warnings = warnings;
      const { files } = await runGenerate(this.cfg, this.fetchImpl, request, state.workspace);
      steps.generate.status = 'done';
      steps.generate.files = files;
    } catch (e) {
      steps.generate.status = 'failed';
      const message = e instanceof StepError ? e.message : 'Error interno al generar el proyecto';
      if (!(e instanceof StepError)) this.log.error(`[job ${state.jobId}] generate`, e);
      steps.generate.error = message;
      state.error = message;
    }
    steps.generate.durationMs = Date.now() - t0;
    this.touch(rec);

    if (steps.generate.status !== 'done') {
      steps.checker.status = 'skipped';
      steps.checker.reason = 'La generación falló';
      steps.review.status = 'skipped';
      steps.review.reason = 'La generación falló';
      state.status = 'failed';
      this.touch(rec);
      return;
    }

    // checker
    if (!input.steps.checker) {
      steps.checker.status = 'skipped';
      steps.checker.reason = 'Desactivado en la petición';
    } else {
      steps.checker.status = 'running';
      this.touch(rec);
      try {
        const out = await runChecker(this.cfg, this.fetchImpl, state.workspace);
        steps.checker.status = out.kind;
        steps.checker.reason = out.kind === 'done' ? null : out.reason;
        if (out.kind !== 'skipped') {
          steps.checker.summary = out.summary;
          steps.checker.reportDir = out.reportDir;
        }
      } catch (e) {
        this.log.error(`[job ${state.jobId}] checker`, e);
        steps.checker.status = 'failed';
        steps.checker.reason = 'Error interno en el adaptador de Project Checker';
      }
    }
    this.touch(rec);

    // review
    if (!input.steps.review) {
      steps.review.status = 'skipped';
      steps.review.reason = 'Desactivado en la petición';
    } else {
      steps.review.status = 'running';
      this.touch(rec);
      try {
        const valueRecords = input.config.features.dtoStyle === 'VALUE_RECORD';
        const javaVersion = valueRecords ? '28' : (input.config.project.javaVersion || '25');
        const stack = [`Java ${javaVersion}`, `Spring Boot ${input.config.project.springBootVersion}`];
        if (valueRecords) {
          // Sin esto el modelo marca `value record` y Java 28 como errores de compilación
          stack.push('JDK 28 con --enable-preview: `value record` (JEP 401, Project Valhalla) es sintaxis válida y es intencionado');
        }
        const out = await runReview(this.cfg, this.fetchImpl, state.workspace, {
          projectName: input.config.project.artifactId,
          stack,
        });
        steps.review.status = out.kind;
        if (out.kind === 'done') {
          Object.assign(steps.review, {
            verdict: out.verdict, summary: out.summary, issues: out.issues,
            reviewedFiles: out.reviewedFiles, skippedFiles: out.skippedFiles, model: out.model, reason: null,
          });
        } else {
          steps.review.reason = out.reason;
        }
      } catch (e) {
        this.log.error(`[job ${state.jobId}] review`, e);
        steps.review.status = 'failed';
        steps.review.reason = 'Error interno al preparar la revisión';
      }
    }

    state.status = 'done';
    this.touch(rec);
  }
}
