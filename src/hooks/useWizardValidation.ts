import { useMemo } from 'react';
import { ProjectConfig } from '../types';
import { identifierError } from '../../shared/naming';

export interface ValidationErrors {
  [key: string]: string;
}

export function useWizardValidation(config: ProjectConfig, currentStep: number) {
  const errors = useMemo((): ValidationErrors => {
    const errs: ValidationErrors = {};

    if (currentStep === 1) {
      if (!config.project.groupId) {
        errs.groupId = 'Group ID is required (e.g. com.example)';
      } else if (!/^[a-z][a-z0-9]*(\.[a-z][a-z0-9]*)*$/.test(config.project.groupId)) {
        errs.groupId = 'Must be a valid Java package (e.g. com.example)';
      }

      if (!config.project.artifactId) {
        errs.artifactId = 'Artifact ID is required (e.g. my-app)';
      } else if (!/^[a-z][a-z0-9-]*$/.test(config.project.artifactId)) {
        errs.artifactId = 'Must be lowercase with hyphens only';
      }

      if (!config.project.name.trim()) {
        errs.name = 'Project name is required';
      }
    }

    if (currentStep === 3) {
      const seenEntities = new Set<string>();
      config.entities.forEach((entity, idx) => {
        const entityErr = identifierError(entity.name, `Entidad ${idx + 1}: el nombre`);
        if (entityErr) {
          errs[`entity_${idx}_name`] = entityErr;
        } else if (seenEntities.has(entity.name)) {
          errs[`entity_${idx}_name`] = `La entidad "${entity.name}" está repetida`;
        }
        seenEntities.add(entity.name);
        const seenFields = new Set<string>();
        entity.fields.forEach((field, fIdx) => {
          const fieldErr = identifierError(field.name, `${entity.name || `Entidad ${idx + 1}`}: el campo`);
          if (fieldErr) {
            errs[`entity_${idx}_field_${fIdx}`] = fieldErr;
          } else if (seenFields.has(field.name)) {
            errs[`entity_${idx}_field_${fIdx}`] = `${entity.name}: el campo "${field.name}" está repetido`;
          }
          seenFields.add(field.name);
        });
        entity.relations.forEach((rel, rIdx) => {
          if (!rel.targetEntity) {
            errs[`entity_${idx}_rel_${rIdx}`] = 'Target entity is required';
          } else if (rel.fieldName) {
            const relErr = identifierError(rel.fieldName, `${entity.name}: el atributo de relación`);
            if (relErr) errs[`entity_${idx}_rel_${rIdx}`] = relErr;
          }
        });
      });
    }

    return errs;
  }, [config, currentStep]);

  const isStepValid = Object.keys(errors).length === 0;

  return { errors, isStepValid };
}
