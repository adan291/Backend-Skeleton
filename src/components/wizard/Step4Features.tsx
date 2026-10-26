import React from 'react';
import { ProjectConfig } from '../../types';
import { Select } from '../ui/Select';
import { Globe, Shield, Cpu, Box, Terminal, Zap, Bug, Layers, Activity, Clock, Coffee } from 'lucide-react';

type Props = {
  config: ProjectConfig;
  updateConfig: (updater: (prev: ProjectConfig) => ProjectConfig) => void;
};

export function Step4Features({ config, updateConfig }: Props) {
  const dtoStyle = config.features.dtoStyle ?? 'CLASS';
  const toggleFeature = (feature: keyof ProjectConfig['features']) => {
    updateConfig(prev => ({
      ...prev,
      features: {
        ...prev.features,
        [feature]: typeof prev.features[feature] === 'boolean' ? !prev.features[feature] : prev.features[feature]
      }
    }));
  };

  const handleSelectChange = (feature: keyof ProjectConfig['features'], value: string) => {
    updateConfig(prev => ({
      ...prev,
      features: {
        ...prev.features,
        [feature]: value
      }
    }));
  };

  return (
    <div className="space-y-10 animate-in fade-in slide-in-from-bottom-8 duration-700 pb-12">
      <div className="border-b border-slate-100 dark:border-slate-800 pb-6">
        <h3 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">System Capabilities</h3>
        <p className="text-xs text-slate-400 dark:text-slate-500 font-medium uppercase tracking-widest mt-1">Configure cross-cutting concerns and integrations</p>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-10">
        {/* Group: API & Access */}
        <section className="space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 dark:text-slate-500">
              <Globe className="w-4 h-4" />
            </div>
            <h4 className="text-xs font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">API & Data Access</h4>
          </div>
          <div className="space-y-3">
            <FeatureCard 
              title="Pagination & Sorting" 
              desc="Full integration with Spring Data Pageable."
              icon={<Layers className="w-5 h-5 text-blue-500" />}
              checked={config.features.pagination}
              onChange={() => toggleFeature('pagination')}
            />
            <FeatureCard 
              title="Dynamic Filters" 
              desc="QueryDSL specifications for complex searches."
              icon={<Zap className="w-5 h-5 text-amber-500" />}
              checked={config.features.dynamicFilters}
              onChange={() => toggleFeature('dynamicFilters')}
            />
            <FeatureCard 
              title="OpenAPI 3 / Swagger" 
              desc="Automatic documentation for all endpoints."
              icon={<Terminal className="w-5 h-5 text-emerald-500" />}
              checked={config.features.swagger}
              onChange={() => toggleFeature('swagger')}
            />
          </div>
        </section>

        {/* Group: Security & Observability */}
        <section className="space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 dark:text-slate-500">
              <Shield className="w-4 h-4" />
            </div>
            <h4 className="text-xs font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">Security & Integrity</h4>
          </div>
          <div className="space-y-3">
            <div className="bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 p-4 rounded-2xl shadow-sm space-y-3">
              <p className="text-xs font-bold uppercase text-slate-400 dark:text-slate-500 ml-1">Authentication Strategy</p>
              <Select 
                value={config.features.security}
                onChange={e => handleSelectChange('security', e.target.value)}
                options={[
                  { value: 'none', label: 'No Security (Public)' },
                  { value: 'jwt', label: 'JWT (Stateless Identity)' },
                  { value: 'oauth2', label: 'OAuth2 Resource Server' },
                  { value: 'session', label: 'Server Sessions (Stateful)' }
                ]}
              />
            </div>
            <div className="grid grid-cols-1 gap-3">
               <FeatureCard 
                title="Global Exceptions" 
                desc="Structured error responses via @ControllerAdvice."
                icon={<Bug className="w-5 h-5 text-red-400" />}
                checked={config.features.globalExceptionHandler}
                onChange={() => toggleFeature('globalExceptionHandler')}
              />
              <FeatureCard 
                title="Audit Trail" 
                desc="AOP based logs for entity state changes."
                icon={<Clock className="w-5 h-5 text-indigo-400" />}
                checked={config.features.logging}
                onChange={() => toggleFeature('logging')}
              />
            </div>
          </div>
        </section>

        {/* Group: Modern Stack */}
        <section className="space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 dark:text-slate-500">
              <Cpu className="w-4 h-4" />
            </div>
            <h4 className="text-xs font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">Infrastructure & AI</h4>
          </div>
          <div className="space-y-3">
            <FeatureCard 
              title="Spring AI Integration" 
              desc="Pre-configured Vector store and LLM clients."
              icon={<Zap className="w-5 h-5 text-purple-500 fill-purple-100" />}
              checked={config.features.springAi}
              onChange={() => toggleFeature('springAi')}
            />
            <FeatureCard 
              title="Docker Overlay" 
              desc="Docker-compose with DB, Cache and API nodes."
              icon={<Box className="w-5 h-5 text-cyan-500" />}
              checked={config.features.dockerCompose}
              onChange={() => toggleFeature('dockerCompose')}
            />
          </div>
        </section>

        {/* Group: Quality Control */}
        <section className="space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 dark:text-slate-500">
              <Activity className="w-4 h-4" />
            </div>
            <h4 className="text-xs font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">Quality Intelligence</h4>
          </div>
          <div className="bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 p-5 rounded-2xl shadow-sm space-y-4">
             <div className="space-y-1">
                <p className="text-xs font-bold uppercase text-slate-400 dark:text-slate-500 ml-1">Testing Paradigm</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium ml-1">Select the coverage level for the generated code.</p>
             </div>
             <Select 
                value={config.features.tests}
                onChange={e => handleSelectChange('tests', e.target.value)}
                options={[
                  { value: 'none', label: 'Mock Testing only' },
                  { value: 'unit', label: 'Unit Coverage (JUnit + Mockito)' },
                  { value: 'integration', label: 'Full E2E (Testcontainers)' },
                  { value: 'both', label: 'Hybrid Coverage (Balanced)' }
                ]}
              />
          </div>
        </section>

        {/* Group: Java y DTOs (generación vía API) */}
        <section className="space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 dark:text-slate-500">
              <Coffee className="w-4 h-4" />
            </div>
            <h4 className="text-xs font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">Java y DTOs</h4>
          </div>
          <div className="bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 p-5 rounded-2xl shadow-sm space-y-4">
            <Select
              id="dto-style"
              label="Estilo de DTO"
              value={dtoStyle}
              onChange={e => handleSelectChange('dtoStyle', e.target.value)}
              options={[
                { value: 'CLASS', label: 'Clase' },
                { value: 'RECORD', label: 'Record' },
                { value: 'VALUE_RECORD', label: 'Value record (Valhalla, JDK 28 preview)' },
              ]}
            />
            <Select
              id="java-version"
              label="Versión de Java"
              value={dtoStyle === 'VALUE_RECORD' ? '28' : (config.project.javaVersion || '25')}
              disabled={dtoStyle === 'VALUE_RECORD'}
              onChange={e => updateConfig(prev => ({ ...prev, project: { ...prev.project, javaVersion: e.target.value } }))}
              options={dtoStyle === 'VALUE_RECORD'
                ? [{ value: '28', label: 'JDK 28 (preview, --enable-preview)' }]
                : [{ value: '25', label: 'Java 25 LTS' }, { value: '21', label: 'Java 21 LTS' }]}
            />
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Solo afecta a la generación vía API. Value record exige JDK 28 con --enable-preview; las entidades JPA siguen siendo clases.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}

function FeatureCard({ title, desc, icon, checked, onChange }: { title: string, desc: string, icon: React.ReactNode, checked: boolean, onChange: () => void }) {
  return (
    <div 
      className={`group cursor-pointer p-5 rounded-2xl border transition-all duration-300 relative overflow-hidden focus:outline-none focus:ring-2 focus:ring-blue-500/40 ${
        checked 
          ? 'bg-blue-50/20 dark:bg-blue-900/10 border-blue-100 dark:border-blue-800 shadow-sm' 
          : 'bg-white dark:bg-slate-800 border-slate-100 dark:border-slate-700 hover:border-slate-200 dark:hover:border-slate-600 hover:shadow-xs'
      }`}
      onClick={onChange}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onChange(); } }}
      role="switch"
      aria-checked={checked}
      tabIndex={0}
    >
      <div className="flex items-start gap-4 relative z-10">
        <div className={`p-3 rounded-xl transition-colors ${
          checked 
            ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-sm' 
            : 'bg-slate-50 dark:bg-slate-700 text-slate-400 dark:text-slate-500 group-hover:bg-slate-100 dark:group-hover:bg-slate-600'
        }`}>
          {icon}
        </div>
        <div className="flex-1 space-y-0.5">
          <h5 className={`text-sm font-bold tracking-tight transition-colors ${
            checked ? 'text-blue-700 dark:text-blue-300' : 'text-slate-900 dark:text-slate-100'
          }`}>{title}</h5>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium leading-relaxed">{desc}</p>
        </div>
        <div className={`w-5 h-5 rounded-full border flex items-center justify-center transition-all ${
          checked ? 'bg-blue-600 border-blue-600' : 'bg-white dark:bg-slate-700 border-slate-200 dark:border-slate-600'
        }`}>
          {checked && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
        </div>
      </div>
      {checked && (
        <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/5 blur-3xl -mr-12 -mt-12 rounded-full" />
      )}
    </div>
  );
}
