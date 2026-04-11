import React from 'react';
import { ProjectConfig } from '../../types';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Checkbox } from '../ui/Checkbox';

type Props = {
  config: ProjectConfig;
  updateConfig: (updater: (prev: ProjectConfig) => ProjectConfig) => void;
};

const DEPENDENCIES = [
  'Spring Web', 'Spring Data JPA', 'Spring Security', 
  'Lombok', 'MapStruct', 'Validation', 'Swagger/OpenAPI',
  'PostgreSQL Driver', 'MySQL Driver', 'H2 Database'
];

export function Step1Project({ config, updateConfig }: Props) {
  const handleChange = (field: keyof ProjectConfig['project'], value: any) => {
    updateConfig(prev => ({
      ...prev,
      project: { ...prev.project, [field]: value }
    }));
  };

  const toggleDependency = (dep: string) => {
    updateConfig(prev => {
      const deps = prev.project.dependencies;
      return {
        ...prev,
        project: {
          ...prev.project,
          dependencies: deps.includes(dep) ? deps.filter(d => d !== dep) : [...deps, dep]
        }
      };
    });
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Input 
          label="Project Name" 
          value={config.project.name} 
          onChange={e => handleChange('name', e.target.value)} 
          placeholder="e.g. my-awesome-api"
        />
        <Input 
          label="Project Description" 
          value={config.project.description || ''} 
          onChange={e => handleChange('description', e.target.value)} 
          placeholder="e.g. A Spring Boot application"
        />
        <div className="grid grid-cols-2 gap-4">
          <Input 
            label="Group ID" 
            value={config.project.groupId} 
            onChange={e => handleChange('groupId', e.target.value)} 
            placeholder="com.example"
          />
          <Input 
            label="Artifact ID" 
            value={config.project.artifactId} 
            onChange={e => handleChange('artifactId', e.target.value)} 
            placeholder="demo"
          />
        </div>
        
        <Select 
          label="Spring Boot Version"
          value={config.project.springBootVersion}
          onChange={e => handleChange('springBootVersion', e.target.value)}
          options={[
            { value: '3.2.0', label: '3.2.0' },
            { value: '3.1.5', label: '3.1.5' },
            { value: '2.7.18', label: '2.7.18 (Legacy)' }
          ]}
        />
        
        <div className="grid grid-cols-2 gap-4">
          <Select 
            label="Language"
            value={config.project.language}
            onChange={e => handleChange('language', e.target.value)}
            options={[
              { value: 'Java', label: 'Java' },
              { value: 'Kotlin', label: 'Kotlin' }
            ]}
          />
          <Select 
            label="Packaging"
            value={config.project.packaging}
            onChange={e => handleChange('packaging', e.target.value)}
            options={[
              { value: 'Jar', label: 'Jar' },
              { value: 'War', label: 'War' }
            ]}
          />
        </div>
      </div>

      <div>
        <h3 className="text-sm font-medium text-gray-700 mb-3">Dependencies</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {DEPENDENCIES.map(dep => (
            <Checkbox 
              key={dep}
              id={`dep-${dep}`}
              label={dep}
              checked={config.project.dependencies.includes(dep)}
              onChange={() => toggleDependency(dep)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
