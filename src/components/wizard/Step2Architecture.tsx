import React from 'react';
import { ProjectConfig } from '../../types';
import { Layers, Box, Cpu, Server, Database, Globe, ArrowRight, Hexagon, Component } from 'lucide-react';

type Props = {
  config: ProjectConfig;
  updateConfig: (updater: (prev: ProjectConfig) => ProjectConfig) => void;
};

export function Step2Architecture({ config, updateConfig }: Props) {
  const setArchitecture = (type: ProjectConfig['architecture']['type']) => {
    updateConfig(prev => ({
      ...prev,
      architecture: { ...prev.architecture, type }
    }));
  };

  const setPkgOrg = (packageOrganization: ProjectConfig['architecture']['packageOrganization']) => {
    updateConfig(prev => ({
      ...prev,
      architecture: { ...prev.architecture, packageOrganization }
    }));
  };

  return (
    <div className="space-y-10 animate-in fade-in slide-in-from-bottom-8 duration-700 pb-12">
      <div className="border-b border-slate-100 dark:border-slate-800 pb-6">
        <h3 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">Infrastructure Blueprint</h3>
        <p className="text-xs text-slate-400 dark:text-slate-500 font-medium uppercase tracking-widest mt-1">Select structural pattern and namespace organization</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-12">
        <div className="space-y-12">
          {/* Architecture Pattern */}
          <section className="space-y-6" role="radiogroup" aria-label="Architecture pattern">
             <div className="flex items-center gap-3">
               <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 dark:text-slate-500">
                 <Layers className="w-4 h-4" />
               </div>
               <h4 className="text-xs font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">Pattern Strategy</h4>
             </div>
             
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <OptionCard 
                  title="Layered (MVC)"
                  desc="Traditional n-tier organization. Simple, linear flow."
                  icon={<Layers className="w-5 h-5 text-blue-500" />}
                  selected={config.architecture.type === 'mvc' || config.architecture.type === 'monolithic'}
                  onClick={() => setArchitecture('mvc')}
                />
                <OptionCard 
                  title="Hexagonal"
                  desc="Ports & Adapters. Isolation of the Domain Core."
                  icon={<Hexagon className="w-5 h-5 text-purple-500" />}
                  selected={config.architecture.type === 'hexagonal'}
                  onClick={() => setArchitecture('hexagonal')}
                />
                <OptionCard 
                  title="Clean Architecture"
                  desc="Strict dependency rules. Enterprise-grade decoupled logic."
                  icon={<Box className="w-5 h-5 text-emerald-500" />}
                  selected={config.architecture.type === 'clean'}
                  onClick={() => setArchitecture('clean')}
                />
                <OptionCard 
                  title="Vertical Slice"
                  desc="Organized by feature. Maximizes technical cohesion."
                  icon={<Component className="w-5 h-5 text-orange-500" />}
                  selected={config.architecture.type === 'vertical-slice'}
                  onClick={() => setArchitecture('vertical-slice')}
                />
             </div>
          </section>

          {/* Package Organization */}
          <section className="space-y-6" role="radiogroup" aria-label="Package organization">
             <div className="flex items-center gap-3">
               <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 dark:text-slate-500">
                 <Cpu className="w-4 h-4" />
               </div>
               <h4 className="text-xs font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">Namespace Orchestration</h4>
             </div>
             
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <OptionCard 
                  title="Package by Feature"
                  desc="Group controllers, services, and repos by business module."
                  selected={config.architecture.packageOrganization === 'feature'}
                  onClick={() => setPkgOrg('feature')}
                />
                <OptionCard 
                  title="Package by Layer"
                  desc="Traditional grouping by technical concern (e.g. .controller)."
                  selected={config.architecture.packageOrganization === 'layered'}
                  onClick={() => setPkgOrg('layered')}
                />
             </div>
          </section>
        </div>

        {/* Dynamic Visual Preview */}
        <aside className="space-y-6">
            <div className="flex items-center gap-2 px-1">
                <Globe className="w-3 h-3 text-blue-500" />
                <h5 className="text-xs font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">Deployment Topology</h5>
            </div>
            
            <div className="bg-[#0f172a] rounded-[2rem] p-8 shadow-2xl border border-slate-800 min-h-[400px] flex flex-col items-center justify-center relative overflow-hidden">
                <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-blue-500/50 to-transparent shadow-[0_0_20px_rgba(59,130,246,0.3)]" />
                
                {config.architecture.type === 'mvc' || config.architecture.type === 'monolithic' ? (
                   <div className="space-y-8 w-full max-w-[140px]">
                      <Node icon={<Globe className="w-4 h-4" />} label="REST Controller" color="bg-blue-500" glow="shadow-blue-500/20" />
                      <div className="h-4 w-px bg-slate-700 mx-auto relative"><ArrowRight className="w-2 h-2 absolute -bottom-1 -left-[3px] rotate-90 text-slate-700" /></div>
                      <Node icon={<Cpu className="w-4 h-4" />} label="Service Tier" color="bg-indigo-500" glow="shadow-indigo-500/20" />
                      <div className="h-4 w-px bg-slate-700 mx-auto relative"><ArrowRight className="w-2 h-2 absolute -bottom-1 -left-[3px] rotate-90 text-slate-700" /></div>
                      <Node icon={<Database className="w-4 h-4" />} label="JPA Repository" color="bg-cyan-500" glow="shadow-cyan-500/20" />
                   </div>
                ) : config.architecture.type === 'hexagonal' ? (
                   <div className="relative w-full aspect-square flex items-center justify-center">
                       <div className="absolute inset-x-0 inset-y-0 flex items-center justify-center">
                          <div className="w-40 h-40 border border-dashed border-slate-700 rounded-full animate-[spin_30s_linear_infinite]" />
                       </div>
                       <Node icon={<Box className="w-4 h-4" />} label="Domain Core" color="bg-purple-600" className="z-10 scale-125 shadow-2xl shadow-purple-500/30" />
                       
                       <div className="absolute top-4 left-4 -translate-x-2 -translate-y-2">
                          <Node label="Adapter" color="bg-slate-700" dotOnly />
                       </div>
                       <div className="absolute bottom-4 right-4 translate-x-2 translate-y-2">
                          <Node label="Adapter" color="bg-slate-700" dotOnly />
                       </div>
                   </div>
                ) : (
                   <div className="space-y-4 text-center">
                      <div className="w-20 h-20 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto mb-4 border border-emerald-500/20">
                         <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center animate-pulse shadow-lg shadow-emerald-500/40">
                             <Box className="w-6 h-6 text-white" />
                         </div>
                      </div>
                      <p className="text-xs text-slate-400 font-mono italic px-4">
                        Selected: <span className="text-emerald-400 uppercase tracking-widest">{config.architecture.type}</span>
                      </p>
                      <p className="text-xs text-slate-500 font-medium">Enterprise Blueprint Loaded</p>
                   </div>
                )}

                <div className="mt-12 pt-6 border-t border-slate-800/50 w-full text-center">
                   <p className="text-xs text-slate-500 font-mono uppercase tracking-widest">
                     {config.architecture.packageOrganization.replace('-', ' ')} mapping initialized
                   </p>
                </div>
            </div>
        </aside>
      </div>
    </div>
  );
}

function Node({ icon, label, color, dotOnly, className = '', glow = '' }: any) {
  return (
    <div className={`flex flex-col items-center gap-3 ${className}`}>
      <div className={`transition-all duration-500 shadow-industrial ${dotOnly ? 'w-4 h-4 rounded-full' : 'w-12 h-12 rounded-2xl'} flex items-center justify-center text-white border border-white/10 ${color} ${glow}`}>
        {icon}
      </div>
      {!dotOnly && <span className="text-xs font-bold text-slate-500 uppercase tracking-tight whitespace-nowrap">{label}</span>}
    </div>
  );
}

function OptionCard({ title, desc, icon, selected, onClick }: any) {
  return (
    <div 
      onClick={onClick}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); } }}
      role="radio"
      aria-checked={selected}
      tabIndex={0}
      className={`cursor-pointer p-6 rounded-[2rem] border transition-all duration-300 relative overflow-hidden group focus:outline-none focus:ring-2 focus:ring-blue-500/40 ${
        selected 
          ? 'bg-white dark:bg-slate-800 border-blue-200 dark:border-blue-700 shadow-industrial ring-4 ring-blue-50/50 dark:ring-blue-900/20' 
          : 'bg-white dark:bg-slate-800 border-slate-100 dark:border-slate-700 hover:border-slate-200 dark:hover:border-slate-600 shadow-sm'
      }`}
    >
      <div className="flex items-start gap-5 relative z-10">
        {icon && (
          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-500 shadow-sm ${
            selected 
              ? 'bg-blue-600 text-white shadow-blue-500/20' 
              : 'bg-slate-50 dark:bg-slate-700 text-slate-400 dark:text-slate-500 group-hover:bg-blue-50 dark:group-hover:bg-blue-900/20 group-hover:text-blue-500'
          }`}>
            {icon}
          </div>
        )}
        <div className="flex-1 space-y-1">
          <div className="flex items-center justify-between">
             <h4 className={`text-base font-black tracking-tight transition-colors uppercase ${
               selected ? 'text-blue-700 dark:text-blue-400' : 'text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400'
             }`}>{title}</h4>
             <div className={`w-5 h-5 rounded-full border-2 transition-all ${
               selected ? 'bg-blue-600 border-blue-600' : 'border-slate-200 dark:border-slate-600 group-hover:border-blue-200 dark:group-hover:border-blue-700'
             }`}>
                {selected && <div className="w-1.5 h-1.5 rounded-full bg-white mx-auto mt-1" />}
             </div>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-medium">{desc}</p>
        </div>
      </div>
      {selected && (
        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 blur-3xl -mr-16 -mt-16 pointer-events-none" />
      )}
    </div>
  );
}
