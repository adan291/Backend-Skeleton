/** Tipos del contrato 3.4 (BFF de la fábrica), compartidos por frontend y servidor. */
import type { RelationType } from '../src/types';

export type StepStatus = 'pending' | 'running' | 'done' | 'failed' | 'skipped';
export type JobStatus = 'queued' | 'running' | 'done' | 'failed';

export interface GenerateStep {
  status: StepStatus;
  files: number | null;
  durationMs: number | null;
  /** Avisos del mapeo ProjectConfig -> GenerationRequest (opciones que el generador no admite). */
  warnings: string[];
  error: string | null;
}

export interface CheckerCheck {
  name: string;
  status: 'done' | 'error' | 'unknown';
}

export interface CheckerSummary {
  checks: CheckerCheck[];
  errors: number;
  warnings: number;
  durationMs: number;
  /** Últimas líneas del log sin códigos ANSI. Texto plano. */
  excerpt: string;
  owasp: { dependencies: number; vulnerabilities: number; bySeverity: Record<string, number> } | null;
}

export interface CheckerStep {
  status: StepStatus;
  summary: CheckerSummary | null;
  reportDir: string | null;
  reason: string | null;
}

export type Severity = 'high' | 'medium' | 'low';

export interface ReviewIssue {
  severity: Severity;
  category: string | null;
  file: string | null;
  line: number | null;
  description: string;
  suggestion: string | null;
}

export interface ReviewStep {
  status: StepStatus;
  verdict: 'APPROVE' | 'REJECT' | null;
  summary: string | null;
  issues: ReviewIssue[];
  reviewedFiles: number | null;
  skippedFiles: number | null;
  model: string | null;
  reason: string | null;
}

export interface JobState {
  jobId: string;
  status: JobStatus;
  steps: { generate: GenerateStep; checker: CheckerStep; review: ReviewStep };
  workspace: string;
  error: string | null;
  createdAt: string;
  updatedAt: string;
}

export type ServiceName = 'generator' | 'relations' | 'checker' | 'reviewer';

export interface ServiceHealth {
  status: 'up' | 'down';
  latencyMs: number | null;
  detail: string | null;
}

export type FactoryHealth = Record<ServiceName, ServiceHealth>;

export type SuggestionOrigin = 'STRUCTURAL' | 'SEMANTIC' | 'ML' | 'MEMORY' | 'COMBINED';

export interface RelationSuggestion {
  source: string;
  target: string;
  type: RelationType;
  confidence: number;
  origin: SuggestionOrigin;
  fieldName: string | null;
  mappedBy: string | null;
  bidirectional: boolean;
}

export interface SuggestResponse {
  suggestions: RelationSuggestion[];
  mlAvailable: boolean;
  durationMs: number;
}

export interface RelationFeedback {
  source: string;
  target: string;
  type: RelationType;
  decision: 'accepted' | 'rejected';
}
