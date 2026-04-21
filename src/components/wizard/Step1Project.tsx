import React from 'react';
import { ProjectConfig } from '../../types';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Checkbox } from '../ui/Checkbox';
import { Box, Code2, Globe, Server, Hash, FileCode } from 'lucide-react';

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
        <div className="md:col-span-7 bg-white rounded-[2rem] border border-gray-100 p-8 shadow-industrial space-y-8 relative overflow-hidden">
           <div className="absolute top-0 right-0 p-8 opacity-[0.03] pointer-events-none">
              <Globe className="w-32 h-32" />
           </div>
           
           <div className="flex items-center gap-3">
             <div className="w-10 h-10 rounded-xl bg-gray-50 flex items-center justify-center text-gray-400 border border-gray-100">
               <Globe className="w-5 h-5" />
             </div>
             <div>
               <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">Section 01</h4>
               <h3 className="text-lg font-black tracking-tight text-gray-900 leading-none">Maven GAV Setup</h3>
             </div>
           </div>
           
           <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <Input 
                label="Group Definition" 
                value={config.project.groupId} 
                onChange={e => handleChange('groupId', e.target.value)} 
                placeholder="com.example"
                className="font-mono"
              />
              <Input 
                label="Artifact handle" 
                value={config.project.artifactId} 
                onChange={e => handleChange('artifactId', e.target.value)} 
                placeholder="demo-api"
                className="font-mono font-bold"
              />
              <div className="sm:col-span-2">
                <Input 
                  label="Display Nomenclature" 
                  value={config.project.name} 
                  onChange={e => handleChange('name', e.target.value)} 
                  placeholder="e.g. Finance Service"
                />
              </div>
           </div>
        </div>

        {/* Runtime Bento Box */}
        <div className="md:col-span-5 bg-[#1a1a1a] rounded-[2rem] p-8 shadow-precise space-y-8 text-white relative">
           <div className="flex items-center gap-3">
             <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center text-white/40 border border-white/10">
               <Server className="w-5 h-5" />
             </div>
             <div>
               <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-white/30">Section 02</h4>
               <h3 className="text-lg font-black tracking-tight text-white leading-none">Runtime Target</h3>
             </div>
           </div>

           <div className="space-y-6">
              <Select 
                label="Stack Version"
                value={config.project.springBootVersion}
                onChange={e => handleChange('springBootVersion', e.target.value)}
                options={[
                  { value: '3.2.0', label: 'Spring Boot 3.2.0 ARM64' },
                  { value: '3.1.5', label: 'Spring Boot 3.1.5 Stable' },
                  { value: '2.7.18', label: 'Spring Boot 2.7.18 Legacy' }
                ]}
                className="bg-white/5 border-white/10 text-white"
              />
              <div className="grid grid-cols-2 gap-4">
                <Select 
                  label="Runtime"
                  value={config.project.language}
                  onChange={e => handleChange('language', e.target.value)}
                  options={[
                    { value: 'Java', label: 'OpenJDK 21' },
                    { value: 'Kotlin', label: 'Kotlin 1.9' }
                  ]}
                  className="bg-white/5 border-white/10 text-white"
                />
                <Select 
                  label="Binary Type"
                  value={config.project.packaging}
                  onChange={e => handleChange('packaging', e.target.value)}
                  options={[
                    { value: 'Jar', label: 'Exec JAR' },
                    { value: 'War', label: 'Legacy WAR' }
                  ]}
                  className="bg-white/5 border-white/10 text-white"
                />
              </div>
           </div>
        </div>

        {/* Dependencies Full Width Bento */}
        <div className="md:col-span-12 bg-white rounded-[2rem] border border-gray-100 p-8 shadow-industrial space-y-8">
           <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gray-50 flex items-center justify-center text-gray-400 border border-gray-100">
                  <Code2 className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">Section 03</h4>
                  <h3 className="text-lg font-black tracking-tight text-gray-900 leading-none">Module Injection</h3>
                </div>
              </div>
              <div className="px-3 py-1 bg-gray-50 rounded-full text-[9px] font-black text-gray-400 uppercase tracking-widest border border-gray-100">
                {config.project.dependencies.length} Ready
              </div>
           </div>

           <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
             {DEPENDENCIES.map(dep => {
               const isActive = config.project.dependencies.includes(dep);
               return (
                 <button
                   key={dep}
                   onClick={() => toggleDependency(dep)}
                   className={`h-11 px-4 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all flex items-center gap-3 ${
                     isActive ? 'bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-100' : 'bg-white border-gray-100 text-gray-500 hover:border-gray-300'
                   }`}
                 >
                   <div className={`w-2 h-2 rounded-full ${isActive ? 'bg-white' : 'bg-gray-200'}`} />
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
