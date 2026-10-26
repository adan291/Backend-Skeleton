export type ProjectConfig = {
  project: {
    name: string;
    description: string;
    groupId: string;
    artifactId: string;
    springBootVersion: string;
    language: string;
    packaging: string;
    dependencies: string[];
    /** Opcional (JSON antiguos). Por defecto '25'. Con dtoStyle VALUE_RECORD se usa '28'. */
    javaVersion?: string;
  };
  architecture: {
    type: 'monolithic' | 'hexagonal' | 'clean' | 'mvc' | 'vertical-slice';
    packageOrganization: 'layered' | 'feature';
  };
  entities: Entity[];
  features: {
    pagination: boolean;
    dynamicFilters: boolean;
    globalExceptionHandler: boolean;
    logging: boolean;
    security: string;
    swagger: boolean;
    tests: string;
    springAi: boolean;
    dockerCompose: boolean;
    /** Opcional para que los JSON antiguos sigan siendo válidos. Por defecto 'CLASS'. */
    dtoStyle?: DtoStyle;
  };
};

export type Entity = {
  id: string;
  name: string;
  description: string;
  fields: Field[];
  relations: Relation[];
  auditFields: boolean;
  softDelete: boolean;
};

export type Field = {
  id: string;
  name: string;
  description: string;
  type: string;
  nullable: boolean;
  unique: boolean;
  length: number | null;
  minLength: number | null;
  maxLength: number | null;
  notEmpty: boolean;
  pattern?: string;
  defaultValue?: string;
  customEnumValues?: string; // Comma-separated list of enum values
};

export type RelationType = 'OneToMany' | 'ManyToOne' | 'ManyToMany' | 'OneToOne';

export type Relation = {
  id: string;
  type: RelationType;
  targetEntity: string;
  /** Nombre del atributo en la entidad origen. Si falta se deriva (camelCase, plural en colecciones). */
  fieldName?: string;
  /** Atributo de la entidad destino que posee la relación (lado inverso). */
  mappedBy?: string;
  bidirectional?: boolean;
};

export type DtoStyle = 'CLASS' | 'RECORD' | 'VALUE_RECORD';

export const defaultProjectConfig: ProjectConfig = {
  project: {
    name: 'demo',
    description: 'A Spring Boot application',
    groupId: 'com.example',
    artifactId: 'demo',
    springBootVersion: '3.2.0',
    language: 'Java',
    packaging: 'Jar',
    dependencies: ['Spring Web', 'Spring Data JPA', 'Spring Security', 'PostgreSQL Driver', 'Lombok', 'MapStruct', 'Validation'],
    javaVersion: '25',
  },
  architecture: {
    type: 'hexagonal',
    packageOrganization: 'layered',
  },
  entities: [
    {
      id: '1',
      name: 'User',
      description: 'User entity representing an account',
      auditFields: true,
      softDelete: true,
      fields: [
        { id: '1f1', name: 'id', description: 'Primary key', type: 'Long', nullable: false, unique: true, length: null, minLength: null, maxLength: null, notEmpty: false },
        { id: '1f2', name: 'username', description: 'Unique username', type: 'String', nullable: false, unique: true, length: 50, minLength: 3, maxLength: 50, notEmpty: true },
        { id: '1f3', name: 'email', description: 'User email address', type: 'String', nullable: false, unique: true, length: 255, minLength: null, maxLength: 255, notEmpty: true },
        { id: '1f4', name: 'password', description: 'Hashed password', type: 'String', nullable: false, unique: false, length: 255, minLength: null, maxLength: 255, notEmpty: true },
        { id: '1f5', name: 'role', description: 'User role', type: 'Enum', nullable: false, unique: false, length: null, minLength: null, maxLength: null, notEmpty: false, defaultValue: 'Role.USER', customEnumValues: 'USER,ADMIN,MODERATOR' }
      ],
      relations: [
        { id: '1r1', type: 'OneToMany', targetEntity: 'Post' }
      ]
    },
    {
      id: '2',
      name: 'Post',
      description: 'Blog post entity',
      auditFields: true,
      softDelete: false,
      fields: [
        { id: '2f1', name: 'id', description: 'Primary key', type: 'Long', nullable: false, unique: true, length: null, minLength: null, maxLength: null, notEmpty: false },
        { id: '2f2', name: 'title', description: 'Post title', type: 'String', nullable: false, unique: false, length: 150, minLength: 5, maxLength: 150, notEmpty: true },
        { id: '2f3', name: 'content', description: 'Post content', type: 'String', nullable: false, unique: false, length: 5000, minLength: null, maxLength: 5000, notEmpty: true }
      ],
      relations: [
        { id: '2r1', type: 'ManyToOne', targetEntity: 'User' }
      ]
    }
  ],
  features: {
    pagination: true,
    dynamicFilters: false,
    globalExceptionHandler: true,
    logging: true,
    security: 'none',
    swagger: true,
    tests: 'unit',
    springAi: false,
    dockerCompose: true,
    dtoStyle: 'CLASS',
  },
};
