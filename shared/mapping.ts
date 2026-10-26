/**
 * Mapeo único ProjectConfig (Backend-Skeleton) -> GenerationRequest (contrato 3.1)
 * y ProjectConfig -> petición de sugerencias (contrato 3.2).
 *
 * Lo que el contrato 3.1 no admite no se envía: se devuelve como aviso en
 * `warnings` para que el usuario lo vea. En concreto, a fecha de FABRICA.md:
 *  - No hay tipo ENUM: los Enum se generan como STRING (se pierden los valores).
 *  - No hay minLength, notEmpty ni pattern (solo maxLength). notEmpty se traduce a nullable=false.
 *  - El generador implementa MVC y HEXAGONAL. clean, vertical-slice y monolithic se generan como MVC.
 */
import type { DtoStyle, Entity, Field, ProjectConfig, Relation, RelationType } from '../src/types';
import { identifierError } from './naming';

export interface GenFieldDto {
  name: string;
  type: string;
  nullable: boolean;
  unique: boolean;
  maxLength?: number;
}

export interface GenRelationshipDto {
  targetEntity: string;
  type: 'ONE_TO_ONE' | 'ONE_TO_MANY' | 'MANY_TO_ONE' | 'MANY_TO_MANY';
  fieldName: string;
  mappedBy?: string;
}

export interface GenEntityDto {
  name: string;
  idStrategy: 'IDENTITY' | 'SEQUENCE' | 'UUID' | 'AUTO';
  idType: 'LONG' | 'INTEGER' | 'UUID' | 'STRING';
  fields: GenFieldDto[];
  relationships: GenRelationshipDto[];
  includeAudit: boolean;
  softDelete: boolean;
}

export interface GenerationRequest {
  projectConfig: { projectName: string; basePackage: string; groupId: string; javaVersion: string };
  entities: GenEntityDto[];
  options: {
    architecture: 'MVC' | 'HEXAGONAL';
    databaseType: 'POSTGRESQL' | 'MYSQL' | 'H2';
    includeEntities: boolean;
    includeDtos: boolean;
    includeServices: boolean;
    includeControllers: boolean;
    includeTests: boolean;
    includeDocker: boolean;
    responseFormat: 'JSON' | 'ZIP';
    dtoStyle: DtoStyle;
  };
}

export interface MappingResult {
  request: GenerationRequest;
  warnings: string[];
}

const FIELD_TYPE_MAP: Record<string, string> = {
  String: 'STRING', Long: 'LONG', Integer: 'INTEGER', Double: 'DOUBLE', Boolean: 'BOOLEAN',
  BigDecimal: 'BIG_DECIMAL', LocalDate: 'LOCAL_DATE', LocalDateTime: 'LOCAL_DATE_TIME', UUID: 'UUID',
};

const RELATION_TYPE_MAP: Record<RelationType, GenRelationshipDto['type']> = {
  OneToOne: 'ONE_TO_ONE', OneToMany: 'ONE_TO_MANY', ManyToOne: 'MANY_TO_ONE', ManyToMany: 'MANY_TO_MANY',
};

const INVERSE_TYPE: Record<RelationType, RelationType> = {
  OneToMany: 'ManyToOne', ManyToOne: 'OneToMany', OneToOne: 'OneToOne', ManyToMany: 'ManyToMany',
};

const ID_MAP: Record<string, { idType: GenEntityDto['idType']; idStrategy: GenEntityDto['idStrategy'] }> = {
  Long: { idType: 'LONG', idStrategy: 'IDENTITY' },
  Integer: { idType: 'INTEGER', idStrategy: 'IDENTITY' },
  UUID: { idType: 'UUID', idStrategy: 'UUID' },
  String: { idType: 'STRING', idStrategy: 'UUID' },
};

const SUPPORTED_ARCH: Record<string, 'MVC' | 'HEXAGONAL'> = { hexagonal: 'HEXAGONAL', mvc: 'MVC' };

export const DEFAULT_JAVA_VERSION = '25';
export const VALUE_RECORD_JAVA_VERSION = '28';

export function isCollection(type: RelationType): boolean {
  return type === 'OneToMany' || type === 'ManyToMany';
}

export function lowerFirst(s: string): string {
  return s ? s.charAt(0).toLowerCase() + s.slice(1) : s;
}

/** Plural inglés sencillo: category -> categories, address -> addresses, post -> posts. */
export function pluralize(word: string): string {
  if (!word) return word;
  if (/[^aeiou]y$/i.test(word)) return word.slice(0, -1) + 'ies';
  if (/(s|x|z|ch|sh)$/i.test(word)) return word + 'es';
  return word + 's';
}

/** Nombre del atributo de la relación en la entidad origen. */
export function relationFieldName(rel: Pick<Relation, 'type' | 'targetEntity' | 'fieldName'>): string {
  const explicit = rel.fieldName?.trim();
  if (explicit) return explicit;
  const base = lowerFirst(rel.targetEntity);
  return isCollection(rel.type) ? pluralize(base) : base;
}

/** Busca en la entidad destino la relación inversa (mismo par de entidades, tipo complementario). */
export function findInverse(config: ProjectConfig, source: Entity, rel: Relation): Relation | undefined {
  const target = config.entities.find(e => e.name === rel.targetEntity);
  if (!target) return undefined;
  return target.relations.find(r => r !== rel && r.targetEntity === source.name && r.type === INVERSE_TYPE[rel.type]);
}

/**
 * mappedBy del lado inverso:
 *  - Si la relación ya trae mappedBy, se respeta.
 *  - OneToMany con ManyToOne inverso: mappedBy = atributo del ManyToOne (el lado ManyToOne tiene la FK).
 *  - ManyToOne: nunca (es el propietario).
 *  - OneToOne / ManyToMany con inverso: posee la entidad declarada antes en config.entities;
 *    la otra lleva mappedBy. En autorrelaciones posee la relación declarada antes.
 */
export function resolveMappedBy(config: ProjectConfig, source: Entity, rel: Relation): string | undefined {
  if (rel.mappedBy?.trim()) return rel.mappedBy.trim();
  if (rel.type === 'ManyToOne') return undefined;
  const inverse = findInverse(config, source, rel);
  if (!inverse) return undefined;
  if (rel.type === 'OneToMany') return relationFieldName(inverse);
  const srcIdx = config.entities.indexOf(source);
  const tgtIdx = config.entities.findIndex(e => e.name === rel.targetEntity);
  if (srcIdx === tgtIdx) {
    // Autorrelación: la primera de las dos en la lista es la propietaria.
    return source.relations.indexOf(rel) > source.relations.indexOf(inverse) ? relationFieldName(inverse) : undefined;
  }
  return srcIdx > tgtIdx ? relationFieldName(inverse) : undefined;
}

function basePackageOf(config: ProjectConfig): string {
  const suffix = config.project.artifactId.toLowerCase().replace(/[^a-z0-9]/g, '');
  return suffix && /^[a-z]/.test(suffix) ? `${config.project.groupId}.${suffix}` : config.project.groupId;
}

function databaseTypeOf(config: ProjectConfig, warnings: string[]): GenerationRequest['options']['databaseType'] {
  const deps = config.project.dependencies || [];
  const found: GenerationRequest['options']['databaseType'][] = [];
  if (deps.includes('PostgreSQL Driver')) found.push('POSTGRESQL');
  if (deps.includes('MySQL Driver')) found.push('MYSQL');
  if (deps.includes('H2 Database')) found.push('H2');
  if (found.length === 0) {
    warnings.push('No hay driver de base de datos en las dependencias: se usa POSTGRESQL.');
    return 'POSTGRESQL';
  }
  if (found.length > 1) warnings.push(`Hay varios drivers (${found.join(', ')}): se usa ${found[0]}.`);
  return found[0];
}

function mapField(entity: Entity, f: Field, warnings: string[]): GenFieldDto {
  const where = `${entity.name}.${f.name}`;
  let type = FIELD_TYPE_MAP[f.type];
  if (f.type === 'Enum') {
    type = 'STRING';
    const values = (f.customEnumValues || '').split(',').map(v => v.trim()).filter(Boolean);
    warnings.push(values.length
      ? `${where}: el generador no admite Enum; se genera como STRING y se pierden los valores (${values.join(', ')}).`
      : `${where}: Enum sin valores; se genera como STRING.`);
  } else if (!type) {
    type = 'STRING';
    warnings.push(`${where}: tipo "${f.type}" no admitido por el generador; se genera como STRING.`);
  }
  const dto: GenFieldDto = { name: f.name, type, nullable: f.nullable, unique: f.unique };
  if (f.notEmpty) {
    dto.nullable = false;
    warnings.push(`${where}: notEmpty no existe en el contrato del generador; se aplica solo nullable=false.`);
  }
  if (type === 'STRING') {
    const max = f.maxLength ?? f.length ?? null;
    if (max != null && max > 0) dto.maxLength = max;
  }
  if (f.minLength != null && f.minLength > 0) {
    warnings.push(`${where}: minLength=${f.minLength} no existe en el contrato del generador; se omite.`);
  }
  if (f.pattern && f.pattern.trim()) {
    warnings.push(`${where}: pattern no existe en el contrato del generador; se omite.`);
  }
  return dto;
}

function mapEntity(config: ProjectConfig, entity: Entity, warnings: string[]): GenEntityDto {
  const idField = entity.fields.find(f => f.name === 'id');
  let id = ID_MAP.Long;
  if (!idField) {
    warnings.push(`${entity.name}: no tiene campo id; se usa Long con IDENTITY.`);
  } else if (ID_MAP[idField.type]) {
    id = ID_MAP[idField.type];
  } else {
    warnings.push(`${entity.name}.id: tipo ${idField.type} no admitido como id; se usa Long con IDENTITY.`);
  }
  return {
    name: entity.name,
    idStrategy: id.idStrategy,
    idType: id.idType,
    fields: entity.fields.filter(f => f.name !== 'id').map(f => mapField(entity, f, warnings)),
    relationships: entity.relations.filter(r => r.targetEntity).map(r => {
      const dto: GenRelationshipDto = {
        targetEntity: r.targetEntity,
        type: RELATION_TYPE_MAP[r.type],
        fieldName: relationFieldName(r),
      };
      const mappedBy = resolveMappedBy(config, entity, r);
      if (mappedBy) dto.mappedBy = mappedBy;
      return dto;
    }),
    includeAudit: !!entity.auditFields,
    softDelete: !!entity.softDelete,
  };
}

export function mapConfigToGenerationRequest(config: ProjectConfig): MappingResult {
  const warnings: string[] = [];
  const dtoStyle: DtoStyle = config.features.dtoStyle ?? 'CLASS';
  const javaVersion = dtoStyle === 'VALUE_RECORD'
    ? VALUE_RECORD_JAVA_VERSION
    : (config.project.javaVersion?.trim() || DEFAULT_JAVA_VERSION);
  if (dtoStyle === 'VALUE_RECORD' && config.project.javaVersion && config.project.javaVersion !== VALUE_RECORD_JAVA_VERSION) {
    warnings.push(`dtoStyle VALUE_RECORD requiere JDK ${VALUE_RECORD_JAVA_VERSION} con --enable-preview: se ignora javaVersion=${config.project.javaVersion}.`);
  }

  const archKey = config.architecture.type;
  const architecture = SUPPORTED_ARCH[archKey] ?? 'MVC';
  if (!SUPPORTED_ARCH[archKey]) {
    warnings.push(`Arquitectura "${archKey}": el generador solo implementa MVC y HEXAGONAL; se genera como MVC.`);
  }
  if (config.project.language && config.project.language !== 'Java') {
    warnings.push(`Lenguaje "${config.project.language}": el generador solo produce Java.`);
  }
  const ignored: string[] = [];
  if (config.features.security && config.features.security !== 'none') ignored.push(`seguridad (${config.features.security})`);
  if (config.features.springAi) ignored.push('Spring AI');
  if (config.features.dynamicFilters) ignored.push('filtros dinámicos');
  if (ignored.length) {
    warnings.push(`El generador remoto no implementa: ${ignored.join(', ')}. La generación local sí los incluye.`);
  }

  const request: GenerationRequest = {
    projectConfig: {
      projectName: config.project.artifactId,
      basePackage: basePackageOf(config),
      groupId: config.project.groupId,
      javaVersion,
    },
    entities: config.entities.map(e => mapEntity(config, e, warnings)),
    options: {
      architecture,
      databaseType: databaseTypeOf(config, warnings),
      includeEntities: true,
      includeDtos: true,
      includeServices: true,
      includeControllers: true,
      includeTests: config.features.tests !== 'none',
      includeDocker: !!config.features.dockerCompose,
      responseFormat: 'JSON',
      dtoStyle,
    },
  };
  return { request, warnings };
}

/** Errores de nombres que harían que el generador responda 400 (contrato 3.1). */
export function validateConfigNames(config: ProjectConfig): string[] {
  const errors: string[] = [];
  const names = new Set<string>();
  if (config.entities.length === 0) errors.push('Hace falta al menos una entidad.');
  for (const e of config.entities) {
    const err = identifierError(e.name, 'Entidad: el nombre');
    if (err) errors.push(err);
    if (names.has(e.name)) errors.push(`Entidad "${e.name}" repetida.`);
    names.add(e.name);
    const attrs = new Set<string>();
    for (const f of e.fields) {
      const fe = identifierError(f.name, `${e.name}: el campo`);
      if (fe) errors.push(fe);
      if (attrs.has(f.name)) errors.push(`${e.name}: el campo "${f.name}" está repetido.`);
      attrs.add(f.name);
    }
    for (const r of e.relations) {
      if (!r.targetEntity) { errors.push(`${e.name}: hay una relación sin entidad destino.`); continue; }
      const fn = relationFieldName(r);
      const re = identifierError(fn, `${e.name}: la relación`);
      if (re) errors.push(re);
      if (attrs.has(fn)) errors.push(`${e.name}: el atributo de relación "${fn}" choca con otro campo o relación.`);
      attrs.add(fn);
    }
  }
  for (const e of config.entities) {
    for (const r of e.relations) {
      if (r.targetEntity && !names.has(r.targetEntity)) {
        errors.push(`${e.name}: la relación apunta a "${r.targetEntity}", que no existe.`);
      }
    }
  }
  return errors;
}

/** Petición del contrato 3.2 a partir de las entidades del modelador. */
export interface RelationsSuggestRequest {
  entities: Array<{
    name: string;
    fields: Array<{ name: string; type: string }>;
    relations: Array<{ type: RelationType; targetEntity: string; fieldName: string }>;
  }>;
  options: { minConfidence: number; maxResults: number; useMemory: boolean; useMl: boolean };
}

export function mapConfigToSuggestRequest(
  config: ProjectConfig,
  options: Partial<RelationsSuggestRequest['options']> = {},
): RelationsSuggestRequest {
  return {
    entities: config.entities.map(e => ({
      name: e.name,
      fields: e.fields.map(f => ({ name: f.name, type: f.type === 'Enum' ? 'String' : f.type })),
      relations: e.relations
        .filter(r => r.targetEntity)
        .map(r => ({ type: r.type, targetEntity: r.targetEntity, fieldName: relationFieldName(r) })),
    })),
    options: { minConfidence: 0.5, maxResults: 100, useMemory: true, useMl: true, ...options },
  };
}
