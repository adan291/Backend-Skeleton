import { useMemo } from 'react';
import { ProjectConfig } from '../types';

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
      config.entities.forEach((entity, idx) => {
        if (!entity.name.trim()) {
          errs[`entity_${idx}_name`] = `Entity ${idx + 1} needs a name`;
        }
        entity.fields.forEach((field, fIdx) => {
          if (!field.name.trim()) {
            errs[`entity_${idx}_field_${fIdx}`] = 'Field name is required';
          }
        });
        entity.relations.forEach((rel, rIdx) => {
          if (!rel.targetEntity) {
            errs[`entity_${idx}_rel_${rIdx}`] = 'Target entity is required';
          }
        });
      });
    }

    return errs;
  }, [config, currentStep]);

  const isStepValid = Object.keys(errors).length === 0;

  return { errors, isStepValid };
}
