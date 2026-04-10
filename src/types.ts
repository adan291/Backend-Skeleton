export type ProjectConfig = {
  project: {
    name: string;
    groupId: string;
    artifactId: string;
    springBootVersion: string;
    language: string;
    packaging: string;
    dependencies: string[];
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
  };
};

export type Entity = {
  id: string;
  name: string;
  fields: Field[];
  relations: Relation[];
  auditFields: boolean;
  softDelete: boolean;
};

export type Field = {
  id: string;
  name: string;
  type: string;
  nullable: boolean;
  unique: boolean;
  length: number | null;
  defaultValue?: string;
};

export type Relation = {
  id: string;
  type: 'OneToMany' | 'ManyToOne' | 'ManyToMany' | 'OneToOne';
  targetEntity: string;
};

export const defaultProjectConfig: ProjectConfig = {
  project: {
    name: 'demo',
    groupId: 'com.example',
    artifactId: 'demo',
    springBootVersion: '3.2.0',
    language: 'Java',
    packaging: 'Jar',
    dependencies: ['Spring Web', 'Spring Data JPA', 'Spring Security', 'PostgreSQL Driver', 'Lombok', 'MapStruct', 'Validation'],
  },
  architecture: {
    type: 'hexagonal',
    packageOrganization: 'layered',
  },
  entities: [
    {
      id: '1',
      name: 'User',
      auditFields: true,
      softDelete: true,
      fields: [
        { id: '1f1', name: 'id', type: 'Long', nullable: false, unique: true, length: null },
        { id: '1f2', name: 'username', type: 'String', nullable: false, unique: true, length: 50 },
        { id: '1f3', name: 'email', type: 'String', nullable: false, unique: true, length: 255 },
        { id: '1f4', name: 'password', type: 'String', nullable: false, unique: false, length: 255 },
        { id: '1f5', name: 'role', type: 'Role', nullable: false, unique: false, length: null, defaultValue: 'Role.USER' }
      ],
      relations: [
        { id: '1r1', type: 'OneToMany', targetEntity: 'Post' }
      ]
    },
    {
      id: '2',
      name: 'Post',
      auditFields: true,
      softDelete: false,
      fields: [
        { id: '2f1', name: 'id', type: 'Long', nullable: false, unique: true, length: null },
        { id: '2f2', name: 'title', type: 'String', nullable: false, unique: false, length: 150 },
        { id: '2f3', name: 'content', type: 'String', nullable: false, unique: false, length: 5000 }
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
  },
};
