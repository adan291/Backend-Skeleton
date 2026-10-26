import { z } from 'zod';

const relationType = z.enum(['OneToMany', 'ManyToOne', 'ManyToMany', 'OneToOne']);
const shortStr = (max: number) => z.string().max(max);
const nullableInt = z.number().int().min(0).max(1_000_000).nullable().optional().transform(v => v ?? null);

const fieldSchema = z.object({
  id: shortStr(100).default(''),
  name: shortStr(100),
  description: shortStr(2000).default(''),
  type: shortStr(100),
  nullable: z.boolean().default(true),
  unique: z.boolean().default(false),
  length: nullableInt,
  minLength: nullableInt,
  maxLength: nullableInt,
  notEmpty: z.boolean().default(false),
  pattern: shortStr(1000).optional(),
  defaultValue: shortStr(1000).optional(),
  customEnumValues: shortStr(4000).optional(),
});

const relationSchema = z.object({
  id: shortStr(100).default(''),
  type: relationType,
  targetEntity: shortStr(100),
  fieldName: shortStr(100).optional(),
  mappedBy: shortStr(100).optional(),
  bidirectional: z.boolean().optional(),
});

const entitySchema = z.object({
  id: shortStr(100).default(''),
  name: shortStr(100),
  description: shortStr(2000).default(''),
  fields: z.array(fieldSchema).max(200),
  relations: z.array(relationSchema).max(200).default([]),
  auditFields: z.boolean().default(false),
  softDelete: z.boolean().default(false),
});

/** Esquema de ProjectConfig (src/types.ts). Límites alineados con el contrato 3.2. */
export const projectConfigSchema = z.object({
  project: z.object({
    name: shortStr(200),
    description: shortStr(2000).default(''),
    groupId: z.string().regex(/^[a-z][a-z0-9]*(\.[a-z][a-z0-9]*)*$/, 'groupId debe ser un paquete Java válido').max(200),
    artifactId: z.string().regex(/^[a-z][a-z0-9-]*$/, 'artifactId: minúsculas, dígitos y guiones').max(100),
    springBootVersion: shortStr(50).default('3.5.0'),
    language: shortStr(50).default('Java'),
    packaging: shortStr(50).default('Jar'),
    dependencies: z.array(shortStr(200)).max(200).default([]),
    javaVersion: z.string().regex(/^\d{2}$/, 'javaVersion debe ser un número de dos cifras').optional(),
  }),
  architecture: z.object({
    type: z.enum(['monolithic', 'hexagonal', 'clean', 'mvc', 'vertical-slice']),
    packageOrganization: z.enum(['layered', 'feature']).default('layered'),
  }),
  entities: z.array(entitySchema).max(500),
  features: z.object({
    pagination: z.boolean().default(false),
    dynamicFilters: z.boolean().default(false),
    globalExceptionHandler: z.boolean().default(false),
    logging: z.boolean().default(false),
    security: shortStr(50).default('none'),
    swagger: z.boolean().default(false),
    tests: shortStr(50).default('none'),
    springAi: z.boolean().default(false),
    dockerCompose: z.boolean().default(false),
    dtoStyle: z.enum(['CLASS', 'RECORD', 'VALUE_RECORD']).optional(),
  }),
});

export const createJobSchema = z.object({
  config: projectConfigSchema,
  steps: z.object({
    checker: z.boolean().optional(),
    review: z.boolean().optional(),
  }).optional(),
});

export const suggestSchema = z.object({
  config: projectConfigSchema,
  options: z.object({
    minConfidence: z.number().min(0).max(1).optional(),
    maxResults: z.number().int().min(1).max(1000).optional(),
  }).optional(),
});

const feedbackItem = z.object({
  source: shortStr(100),
  target: shortStr(100),
  type: relationType,
  decision: z.enum(['accepted', 'rejected']),
});

export const feedbackSchema = z.union([feedbackItem, z.array(feedbackItem).min(1).max(500)]);

/** Primer mensaje legible de un error de zod. */
export function zodMessage(error: z.ZodError): string {
  const issue = error.issues[0];
  if (!issue) return 'Petición no válida';
  const where = issue.path.length ? issue.path.join('.') : 'body';
  return `${where}: ${issue.message}`;
}
