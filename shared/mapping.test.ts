import { describe, expect, it } from 'vitest';
import { defaultProjectConfig, type Entity, type ProjectConfig } from '../src/types';
import {
  mapConfigToGenerationRequest,
  mapConfigToSuggestRequest,
  pluralize,
  relationFieldName,
  validateConfigNames,
} from './mapping';

const clone = (c: ProjectConfig): ProjectConfig => structuredClone(c);

function entity(name: string, partial: Partial<Entity> = {}): Entity {
  return {
    id: name,
    name,
    description: '',
    fields: [{ id: `${name}-id`, name: 'id', description: '', type: 'Long', nullable: false, unique: true, length: null, minLength: null, maxLength: null, notEmpty: false }],
    relations: [],
    auditFields: false,
    softDelete: false,
    ...partial,
  };
}

describe('pluralize / relationFieldName', () => {
  it('plural inglés sencillo', () => {
    expect(pluralize('post')).toBe('posts');
    expect(pluralize('category')).toBe('categories');
    expect(pluralize('address')).toBe('addresses');
    expect(pluralize('day')).toBe('days');
  });

  it('camelCase y plural solo en colecciones', () => {
    expect(relationFieldName({ type: 'OneToMany', targetEntity: 'OrderLine' })).toBe('orderLines');
    expect(relationFieldName({ type: 'ManyToMany', targetEntity: 'Category' })).toBe('categories');
    expect(relationFieldName({ type: 'ManyToOne', targetEntity: 'User' })).toBe('user');
    expect(relationFieldName({ type: 'OneToOne', targetEntity: 'UserProfile' })).toBe('userProfile');
    expect(relationFieldName({ type: 'ManyToOne', targetEntity: 'User', fieldName: 'author' })).toBe('author');
  });
});

describe('mapConfigToGenerationRequest', () => {
  it('config por defecto: proyecto, opciones y JSON', () => {
    const { request } = mapConfigToGenerationRequest(defaultProjectConfig);
    expect(request.projectConfig).toEqual({ projectName: 'demo', basePackage: 'com.example.demo', groupId: 'com.example', javaVersion: '25' });
    expect(request.options).toMatchObject({
      architecture: 'HEXAGONAL', databaseType: 'POSTGRESQL', includeTests: true, includeDocker: true,
      responseFormat: 'JSON', dtoStyle: 'CLASS',
    });
  });

  it('Enum se envía como STRING y avisa de los valores perdidos', () => {
    const { request, warnings } = mapConfigToGenerationRequest(defaultProjectConfig);
    const role = request.entities[0].fields.find(f => f.name === 'role')!;
    expect(role.type).toBe('STRING');
    expect(warnings.some(w => w.includes('User.role') && w.includes('USER, ADMIN, MODERATOR'))).toBe(true);
  });

  it('Enum sin valores también se avisa', () => {
    const c = clone(defaultProjectConfig);
    c.entities[0].fields[4].customEnumValues = '';
    const { warnings } = mapConfigToGenerationRequest(c);
    expect(warnings.some(w => w.includes('Enum sin valores'))).toBe(true);
  });

  it('validaciones: maxLength se envía; minLength, pattern y notEmpty se avisan', () => {
    const c = clone(defaultProjectConfig);
    c.entities[0].fields[1].pattern = '^[a-z]+$';
    const { request, warnings } = mapConfigToGenerationRequest(c);
    const username = request.entities[0].fields.find(f => f.name === 'username')!;
    expect(username).toEqual({ name: 'username', type: 'STRING', nullable: false, unique: true, maxLength: 50 });
    expect(username).not.toHaveProperty('minLength');
    expect(username).not.toHaveProperty('pattern');
    expect(warnings.some(w => w.includes('User.username: minLength=3'))).toBe(true);
    expect(warnings.some(w => w.includes('User.username: pattern'))).toBe(true);
    expect(warnings.some(w => w.includes('User.username: notEmpty'))).toBe(true);
  });

  it('el campo id no se envía como campo y fija idType/idStrategy', () => {
    const c = clone(defaultProjectConfig);
    c.entities[1].fields[0].type = 'UUID';
    const { request } = mapConfigToGenerationRequest(c);
    expect(request.entities[0]).toMatchObject({ idType: 'LONG', idStrategy: 'IDENTITY' });
    expect(request.entities[0].fields.some(f => f.name === 'id')).toBe(false);
    expect(request.entities[1]).toMatchObject({ idType: 'UUID', idStrategy: 'UUID' });
  });

  it('id String usa UUID e Integer usa IDENTITY; sin id avisa', () => {
    const c = clone(defaultProjectConfig);
    c.entities[0].fields[0].type = 'String';
    c.entities[1].fields[0].type = 'Integer';
    let r = mapConfigToGenerationRequest(c).request;
    expect(r.entities[0]).toMatchObject({ idType: 'STRING', idStrategy: 'UUID' });
    expect(r.entities[1]).toMatchObject({ idType: 'INTEGER', idStrategy: 'IDENTITY' });
    c.entities[1].fields = c.entities[1].fields.filter(f => f.name !== 'id');
    const res = mapConfigToGenerationRequest(c);
    r = res.request;
    expect(r.entities[1]).toMatchObject({ idType: 'LONG', idStrategy: 'IDENTITY' });
    expect(res.warnings.some(w => w.startsWith('Post: no tiene campo id'))).toBe(true);
  });

  it('relaciones: nombres en camelCase/plural y mappedBy en el lado inverso', () => {
    const { request } = mapConfigToGenerationRequest(defaultProjectConfig);
    expect(request.entities[0].relationships).toEqual([
      { targetEntity: 'Post', type: 'ONE_TO_MANY', fieldName: 'posts', mappedBy: 'user' },
    ]);
    expect(request.entities[1].relationships).toEqual([
      { targetEntity: 'User', type: 'MANY_TO_ONE', fieldName: 'user' },
    ]);
  });

  it('mappedBy usa el fieldName explícito del lado propietario', () => {
    const c = clone(defaultProjectConfig);
    c.entities[1].relations[0].fieldName = 'author';
    const { request } = mapConfigToGenerationRequest(c);
    expect(request.entities[0].relationships[0].mappedBy).toBe('author');
    expect(request.entities[1].relationships[0].fieldName).toBe('author');
  });

  it('ManyToMany bidireccional: posee la entidad declarada antes', () => {
    const c: ProjectConfig = {
      ...clone(defaultProjectConfig),
      entities: [
        entity('Student', { relations: [{ id: 'a', type: 'ManyToMany', targetEntity: 'Course' }] }),
        entity('Course', { relations: [{ id: 'b', type: 'ManyToMany', targetEntity: 'Student' }] }),
      ],
    };
    const { request } = mapConfigToGenerationRequest(c);
    expect(request.entities[0].relationships[0]).toEqual({ targetEntity: 'Course', type: 'MANY_TO_MANY', fieldName: 'courses' });
    expect(request.entities[1].relationships[0]).toEqual({ targetEntity: 'Student', type: 'MANY_TO_MANY', fieldName: 'students', mappedBy: 'courses' });
  });

  it('relación unidireccional sin inverso no lleva mappedBy', () => {
    const c = clone(defaultProjectConfig);
    c.entities[1].relations = [];
    const { request } = mapConfigToGenerationRequest(c);
    expect(request.entities[0].relationships[0]).not.toHaveProperty('mappedBy');
  });

  it('JSON antiguo (relaciones sin fieldName/mappedBy, sin dtoStyle ni javaVersion) sigue funcionando', () => {
    const old = clone(defaultProjectConfig) as ProjectConfig;
    delete (old.features as Partial<ProjectConfig['features']>).dtoStyle;
    delete old.project.javaVersion;
    const { request } = mapConfigToGenerationRequest(old);
    expect(request.options.dtoStyle).toBe('CLASS');
    expect(request.projectConfig.javaVersion).toBe('25');
  });

  it('arquitecturas no implementadas se generan como MVC con aviso', () => {
    for (const type of ['clean', 'vertical-slice', 'monolithic'] as const) {
      const c = clone(defaultProjectConfig);
      c.architecture.type = type;
      const { request, warnings } = mapConfigToGenerationRequest(c);
      expect(request.options.architecture).toBe('MVC');
      expect(warnings.some(w => w.includes(`"${type}"`))).toBe(true);
    }
    const c = clone(defaultProjectConfig);
    c.architecture.type = 'mvc';
    expect(mapConfigToGenerationRequest(c).warnings.some(w => w.includes('Arquitectura'))).toBe(false);
  });

  it('databaseType según el driver', () => {
    const c = clone(defaultProjectConfig);
    c.project.dependencies = ['Spring Web', 'MySQL Driver'];
    expect(mapConfigToGenerationRequest(c).request.options.databaseType).toBe('MYSQL');
    c.project.dependencies = ['H2 Database'];
    expect(mapConfigToGenerationRequest(c).request.options.databaseType).toBe('H2');
    c.project.dependencies = [];
    const r = mapConfigToGenerationRequest(c);
    expect(r.request.options.databaseType).toBe('POSTGRESQL');
    expect(r.warnings.some(w => w.includes('driver'))).toBe(true);
  });

  it('includeTests / includeDocker', () => {
    const c = clone(defaultProjectConfig);
    c.features.tests = 'none';
    c.features.dockerCompose = false;
    expect(mapConfigToGenerationRequest(c).request.options).toMatchObject({ includeTests: false, includeDocker: false });
  });

  it('dtoStyle y javaVersion: RECORD respeta javaVersion, VALUE_RECORD fuerza 28', () => {
    const c = clone(defaultProjectConfig);
    c.features.dtoStyle = 'RECORD';
    c.project.javaVersion = '21';
    expect(mapConfigToGenerationRequest(c).request).toMatchObject({ options: { dtoStyle: 'RECORD' }, projectConfig: { javaVersion: '21' } });
    c.features.dtoStyle = 'VALUE_RECORD';
    const r = mapConfigToGenerationRequest(c);
    expect(r.request).toMatchObject({ options: { dtoStyle: 'VALUE_RECORD' }, projectConfig: { javaVersion: '28' } });
    expect(r.warnings.some(w => w.includes('VALUE_RECORD'))).toBe(true);
  });

  it('basePackage elimina guiones del artifactId', () => {
    const c = clone(defaultProjectConfig);
    c.project.artifactId = 'my-shop';
    expect(mapConfigToGenerationRequest(c).request.projectConfig).toMatchObject({ projectName: 'my-shop', basePackage: 'com.example.myshop' });
  });
});

describe('validateConfigNames', () => {
  it('config por defecto válida', () => {
    expect(validateConfigNames(defaultProjectConfig)).toEqual([]);
  });

  it('detecta nombres no válidos, reservados, repetidos y destinos inexistentes', () => {
    const c = clone(defaultProjectConfig);
    c.entities[0].name = '1User';
    c.entities[1].fields[1].name = 'class';
    c.entities[1].fields.push({ ...c.entities[1].fields[2] });
    c.entities[1].relations.push({ id: 'x', type: 'ManyToOne', targetEntity: 'Ghost' });
    const errors = validateConfigNames(c);
    expect(errors.some(e => e.includes('"1User"'))).toBe(true);
    expect(errors.some(e => e.includes('"class"') && e.includes('reservada'))).toBe(true);
    expect(errors.some(e => e.includes('"content" está repetido'))).toBe(true);
    expect(errors.some(e => e.includes('"Ghost"'))).toBe(true);
  });
});

describe('mapConfigToSuggestRequest (contrato 3.2)', () => {
  it('traduce entidades, campos y relaciones existentes con fieldName', () => {
    const req = mapConfigToSuggestRequest(defaultProjectConfig);
    expect(req.entities[0]).toMatchObject({
      name: 'User',
      relations: [{ type: 'OneToMany', targetEntity: 'Post', fieldName: 'posts' }],
    });
    expect(req.entities[0].fields).toContainEqual({ name: 'email', type: 'String' });
    expect(req.entities[0].fields).toContainEqual({ name: 'role', type: 'String' });
    expect(req.options).toEqual({ minConfidence: 0.5, maxResults: 100, useMemory: true, useMl: true });
  });
});
