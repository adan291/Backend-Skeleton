import React from 'react';
import { ShieldCheck, Loader2 } from 'lucide-react';
import type { JobState, ReviewIssue, StepStatus } from '../../../shared/factory-types';

const STATUS_LABEL: Record<StepStatus, string> = {
  pending: 'Pendiente',
  running: 'En curso',
  done: 'Hecho',
  failed: 'Fallido',
  skipped: 'Omitido',
};

const STATUS_CLASS: Record<StepStatus, string> = {
  pending: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
  running: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
  done: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300',
  failed: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
  skipped: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
};

const SEVERITY_CLASS: Record<ReviewIssue['severity'], string> = {
  high: 'text-red-600 dark:text-red-400',
  medium: 'text-amber-600 dark:text-amber-400',
  low: 'text-slate-500 dark:text-slate-400',
};

function Badge({ status }: { status: StepStatus }) {
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase ${STATUS_CLASS[status]}`}>
      {status === 'running' && <Loader2 className="w-3 h-3 animate-spin" />}
      {STATUS_LABEL[status]}
    </span>
  );
}

function Section({ title, status, children }: { title: string; status: StepStatus; children?: React.ReactNode }) {
  return (
    <section className="space-y-2 border-t border-slate-100 dark:border-slate-700 pt-4 first:border-0 first:pt-0">
      <div className="flex items-center justify-between">
        <h5 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">{title}</h5>
        <Badge status={status} />
      </div>
      {children}
    </section>
  );
}

const Text = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => (
  <p className={`text-xs text-slate-700 dark:text-slate-300 whitespace-pre-wrap break-words ${className}`}>{children}</p>
);

/**
 * Panel "Revisión": estado real del job. Todo el contenido externo se pinta como
 * texto (React lo escapa); no se inserta HTML.
 */
export function ReviewPanel({ job, error }: { job: JobState | null; error: string | null }) {
  return (
    <div className="p-6 rounded-3xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 space-y-5 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <div>
          <h4 className="text-sm font-bold text-slate-900 dark:text-white">Revisión</h4>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {job ? `Job ${job.jobId.slice(0, 8)} · ${job.status}` : 'Genera vía API para ver el resultado'}
          </p>
        </div>
      </div>

      {error && <Text className="text-red-600 dark:text-red-400">{error}</Text>}

      {!job ? (
        <Text className="text-slate-500 dark:text-slate-400">
          La generación vía API crea un job en el BFF: genera el proyecto, lo pasa por Project Checker y por la revisión con IA.
        </Text>
      ) : (
        <div className="space-y-4">
          <Section title="Generación" status={job.steps.generate.status}>
            {job.steps.generate.files != null && <Text>{job.steps.generate.files} ficheros en {job.steps.generate.durationMs ?? '?'} ms</Text>}
            {job.steps.generate.error && <Text className="text-red-600 dark:text-red-400">{job.steps.generate.error}</Text>}
            {job.steps.generate.warnings.length > 0 && (
              <details className="text-xs">
                <summary className="cursor-pointer text-amber-600 dark:text-amber-400">
                  {job.steps.generate.warnings.length} aviso(s) del mapeo
                </summary>
                <ul className="mt-2 space-y-1 list-disc pl-4 text-slate-600 dark:text-slate-400">
                  {job.steps.generate.warnings.map((w, i) => <li key={i} className="break-words">{w}</li>)}
                </ul>
              </details>
            )}
          </Section>

          <Section title="Project Checker" status={job.steps.checker.status}>
            {job.steps.checker.reason && <Text>{job.steps.checker.reason}</Text>}
            {job.steps.checker.summary && (
              <>
                <Text>
                  Checks: {job.steps.checker.summary.checks.map(c => `${c.name} (${c.status})`).join(', ') || 'ninguno'}
                  {'\n'}Errores: {job.steps.checker.summary.errors} · Avisos: {job.steps.checker.summary.warnings} · {Math.round(job.steps.checker.summary.durationMs / 1000)} s
                  {job.steps.checker.summary.owasp && `\nOWASP: ${job.steps.checker.summary.owasp.vulnerabilities} vulnerabilidades en ${job.steps.checker.summary.owasp.dependencies} dependencias`}
                </Text>
                {job.steps.checker.reportDir && <Text className="font-mono text-[10px]">Informes: {job.steps.checker.reportDir}</Text>}
                {job.steps.checker.summary.excerpt && (
                  <details className="text-xs">
                    <summary className="cursor-pointer text-slate-500 dark:text-slate-400">Extracto del log</summary>
                    <pre className="mt-2 max-h-48 overflow-auto bg-slate-900 text-slate-200 p-3 rounded-lg text-[10px] whitespace-pre-wrap">{job.steps.checker.summary.excerpt}</pre>
                  </details>
                )}
              </>
            )}
          </Section>

          <Section title="Revisión IA" status={job.steps.review.status}>
            {job.steps.review.reason && <Text>{job.steps.review.reason}</Text>}
            {job.steps.review.verdict && (
              <Text>
                Veredicto:{' '}
                <span className={job.steps.review.verdict === 'APPROVE' ? 'text-green-600 dark:text-green-400 font-bold' : 'text-red-600 dark:text-red-400 font-bold'}>
                  {job.steps.review.verdict}
                </span>
                {job.steps.review.reviewedFiles != null && ` · ${job.steps.review.reviewedFiles} ficheros revisados`}
                {job.steps.review.skippedFiles ? ` · ${job.steps.review.skippedFiles} omitidos` : ''}
                {job.steps.review.model && ` · ${job.steps.review.model}`}
              </Text>
            )}
            {job.steps.review.summary && <Text>{job.steps.review.summary}</Text>}
            {job.steps.review.issues.length > 0 && (
              <ul className="space-y-2">
                {job.steps.review.issues.map((issue, i) => (
                  <li key={i} className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-700 space-y-1">
                    <p className="text-[11px] font-mono break-all">
                      <span className={`font-bold uppercase ${SEVERITY_CLASS[issue.severity]}`}>{issue.severity}</span>
                      {issue.category && <span className="text-slate-500"> · {issue.category}</span>}
                      {issue.file && <span className="text-slate-600 dark:text-slate-300"> · {issue.file}{issue.line != null ? `:${issue.line}` : ''}</span>}
                    </p>
                    <Text>{issue.description}</Text>
                    {issue.suggestion && <Text className="text-slate-500 dark:text-slate-400">Sugerencia: {issue.suggestion}</Text>}
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>
      )}
    </div>
  );
}
