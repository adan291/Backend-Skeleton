import React from 'react';
import { ProjectConfig } from '../../types';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Checkbox } from '../ui/Checkbox';
import { Box, Code2, Globe, Server, Hash, FileCode } from 'lucide-react';
import { ValidationErrors } from '../../hooks/useWizardValidation';

type Props = {
  config: ProjectConfig;
  updateConfig: (updater: (prev: ProjectConfig) => ProjectConfig) => void;
  errors?: ValidationErrors;
};

const DEPENDENCIES = [
  'Spring Web', 'Spring Data JPA', 'Spring Security', 
  'Lombok', 'MapStruct', 'Validation', 'Swagger/OpenAPI',
  'PostgreSQL Driver', 'MySQL Driver', 'H2 Database'
];

export function Step1Project({ config, updateConfig, errors = {} }: Props) {
  const handleChange = (field: keyof ProjectConfig['project'], value: any) => {
    let sanitizedValue = value;
    
    if (field === 'groupId') {
      // Allow only lowercase letters, numbers, and dots. No consecutive dots or starting/ending with dot.
      sanitizedValue = value.toLowerCase().replace(/[^a-z0-9.]/g, '').replace(/\.{2,}/g, '.');
    } else if (field === 'artifactId') {
      // Allow only lowercase letters, numbers, and hyphens. No consecutive hyphens or starting/ending with hyphen.
      sanitizedValue = value.toLowerCase().replace(/[^a-z0-9-]/g, '').replace(/-{2,}/g, '-');
    }

    updateConfig(prev => ({
      ...prev,
      project: { ...prev.project, [field]: sanitizedValue }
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
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-700 pb-12">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* Identity Bento Box */}
        <div className="md:col-span-7 bg-white dark:bg-slate-800 rounded-[2rem] border border-slate-100 dark:border-slate-700 p-8 shadow-industrial space-y-8 relative overflow-hidden">
           <div className="absolute top-0 right-0 p-8 opacity-[0.03] pointer-events-none">
              <Globe className="w-32 h-32" />
           </div>
           
           <div className="flex items-center gap-3">
             <div className="w-10 h-10 rounded-xl bg-slate-50 dark:bg-slate-700 flex items-center justify-center text-slate-400 dark:text-slate-500 border border-slate-100 dark:border-slate-600">
               <Globe className="w-5 h-5" />
             </div>
             <div>
               <h4 className="text-[11px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">Section 01</h4>
               <h3 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white leading-none">Maven GAV Setup</h3>
             </div>
           </div>
           
           <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <Input 
                label="Group Definition" 
                value={config.project.groupId} 
                onChange={e => handleChange('groupId', e.target.value)} 
                placeholder="com.example"
                className="font-mono"
                error={errors.groupId}
              />
              <Input 
                label="Artifact handle" 
                value={config.project.artifactId} 
                onChange={e => handleChange('artifactId', e.target.value)} 
                placeholder="demo-api"
                className="font-mono font-bold"
                error={errors.artifactId}
              />
              <div className="sm:col-span-2">
                <Input 
                  label="Display Nomenclature" 
                  value={config.project.name} 
                  onChange={e => handleChange('name', e.target.value)} 
                  placeholder="e.g. Finance Service"
                  error={errors.name}
                />
              </div>
           </div>
        </div>

        {/* Runtime Bento Box */}
        <div className="md:col-span-5 bg-slate-900 dark:bg-slate-800 rounded-[2rem] p-8 shadow-precise space-y-8 text-white relative">
           <div className="flex items-center gap-3">
             <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center text-white/60 border border-white/10">
               <Server className="w-5 h-5" />
             </div>
             <div>
               <h4 className="text-[11px] font-bold uppercase tracking-wide text-white/50">Section 02</h4>
               <h3 className="text-lg font-extrabold tracking-tight text-white leading-none">Runtime Target</h3>
             </div>
           </div>

           <div className="space-y-6">
              <Select 
                label="Stack Version"
                dark
                value={config.project.springBootVersion}
                onChange={e => handleChange('springBootVersion', e.target.value)}
                options={[
                  { value: '3.2.0', label: 'Spring Boot 3.2.0' },
                  { value: '3.1.5', label: 'Spring Boot 3.1.5 Stable' },
                  { value: '2.7.18', label: 'Spring Boot 2.7.18 Legacy' }
                ]}
              />
              <div className="grid grid-cols-2 gap-4">
                <Select 
                  label="Runtime"
                  dark
                  value={config.project.language}
                  onChange={e => handleChange('language', e.target.value)}
                  options={[
                    { value: 'Java', label: 'OpenJDK 21' },
                    { value: 'Kotlin', label: 'Kotlin 1.9' }
                  ]}
                />
                <Select 
                  label="Binary Type"
                  dark
                  value={config.project.packaging}
                  onChange={e => handleChange('packaging', e.target.value)}
                  options={[
                    { value: 'Jar', label: 'Exec JAR' },
                    { value: 'War', label: 'Legacy WAR' }
                  ]}
                />
              </div>
           </div>
        </div>

        {/* Dependencies Full Width Bento */}
        <div className="md:col-span-12 bg-white dark:bg-slate-800 rounded-[2rem] border border-slate-100 dark:border-slate-700 p-8 shadow-industrial space-y-8">
           <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-slate-50 dark:bg-slate-700 flex items-center justify-center text-slate-400 dark:text-slate-500 border border-slate-100 dark:border-slate-600">
                  <Code2 className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-[11px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">Section 03</h4>
                  <h3 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white leading-none">Dependencies</h3>
                </div>
              </div>
              <div className="px-3 py-1 bg-slate-50 dark:bg-slate-700 rounded-full text-xs font-bold text-slate-500 dark:text-slate-400 border border-slate-100 dark:border-slate-600">
                {config.project.dependencies.length} selected
              </div>
           </div>

           <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
             {DEPENDENCIES.map(dep => {
               const isActive = config.project.dependencies.includes(dep);
               return (
                 <button
                   key={dep}
                   onClick={() => toggleDependency(dep)}
                   className={`h-10 px-3 rounded-xl text-xs font-semibold border transition-all flex items-center gap-2 ${
                     isActive 
                       ? 'bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-200 dark:shadow-blue-900/30' 
                       : 'bg-white dark:bg-slate-700 border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-500'
                   }`}
                 >
                   <div className={`w-2 h-2 rounded-full shrink-0 ${isActive ? 'bg-white' : 'bg-slate-300 dark:bg-slate-500'}`} />
                   {dep}
                 </button>
               );
             })}
           </div>
        </div>
      </div>
    </div>
  );
}
