import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ProjectConfig, defaultProjectConfig } from './types';
import { Step1Project } from './components/wizard/Step1Project';
import { Step2Architecture } from './components/wizard/Step2Architecture';
import { Step3Entities } from './components/wizard/Step3Entities';
import { Step4Features } from './components/wizard/Step4Features';
import { Step5Result } from './components/wizard/Step5Result';
import { EntityDiagram } from './components/dashboard/EntityDiagram';
import { Button } from './components/ui/Button';
import { ActivityLog } from './components/dashboard/ActivityLog';
import { CheckCircle2, ChevronRight, ChevronLeft, Settings, Layers, Database, Shield, FileCode2, Terminal, RefreshCcw, Cpu, Activity, Network, Upload } from 'lucide-react';

const STEPS = [
  { id: 1, title: 'Project Base', icon: <Settings className="w-4 h-4" /> },
  { id: 2, title: 'Architecture', icon: <Layers className="w-4 h-4" /> },
  { id: 3, title: 'Entities', icon: <Database className="w-4 h-4" /> },
  { id: 4, title: 'Features', icon: <Shield className="w-4 h-4" /> },
  { id: 5, title: 'Generate', icon: <FileCode2 className="w-4 h-4" /> },
];

interface LogEntry {
  id: string;
  message: string;
  timestamp: string;
  type: 'info' | 'success' | 'warning' | 'cpu';
}

const STORAGE_KEY = 'spring_architect_config';

export default function App() {
  const [currentStep, setCurrentStep] = useState(1);
  const [config, setConfig] = useState<ProjectConfig>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return defaultProjectConfig;
      }
    }
    return defaultProjectConfig;
  });
  
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [isBuilding, setIsBuilding] = useState(false);

  const addLog = useCallback((message: string, type: LogEntry['type'] = 'info') => {
    const timestamp = new Date().toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setLogs(prev => [...prev.slice(-49), { id: Date.now().toString(), message, timestamp, type }]);
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  }, [config]);

  useEffect(() => {
    addLog('System initialized. Ready for domain mapping.', 'success');
  }, [addLog]);

  const handleNext = async () => {
    // Validation before progression
    if (currentStep === 1) {
      if (!config.project.groupId || !config.project.artifactId) {
        addLog('VALIDATION FAILED: Group ID and Artifact ID are required.', 'warning');
        return;
      }
    }

    if (currentStep < STEPS.length) {
      setIsBuilding(true);
      addLog(`Optimizing config for STEP 0${currentStep + 1}...`, 'cpu');
      
      // Simulate "Building" feel
      await new Promise(resolve => setTimeout(resolve, 600));
      
      setIsBuilding(false);
      setCurrentStep(prev => prev + 1);
    }
  };

  const handlePrev = () => {
    if (currentStep > 1) setCurrentStep(prev => prev - 1);
  };

  const handleReset = () => {
    if (confirm('Verify: Complete data erasure initiated. Proceed?')) {
      setConfig(defaultProjectConfig);
      setCurrentStep(1);
      addLog('User initiated system wipe. Defaults restored.', 'warning');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        // In a real app we'd fully validate the imported JSON structure matching ProjectConfig
        // Here we do a lightweight check assuming it's from this tool.
        const importedConfig = JSON.parse(content);
        if (importedConfig.project && importedConfig.entities && importedConfig.architecture) {
           setConfig(importedConfig as ProjectConfig);
           setCurrentStep(1);
           addLog('Blueprint successfully loaded from local filesystem.', 'success');
        } else {
           addLog('Invalid blueprint format.', 'warning');
        }
      } catch (err) {
        addLog('Blueprint parse failure.', 'warning');
      }
    };
    reader.readAsText(file);
    e.target.value = ''; // Reset input
  };

  const updateConfig = useCallback((updater: (prev: ProjectConfig) => ProjectConfig) => {
    setConfig(prev => {
      const next = updater(prev);
      if (next.project.name !== prev.project.name) addLog(`Namespace update: ${next.project.name}`);
      if (next.entities.length > prev.entities.length) addLog(`Schema expansion: Entity ${next.entities[next.entities.length-1].name} registered.`, 'success');
      if (next.architecture.type !== prev.architecture.type) addLog(`Pattern shift: ${next.architecture.type.toUpperCase()} architecture applied.`, 'cpu');
      return next;
    });
  }, [addLog]);

  return (
    <div className="min-h-screen bg-surface text-[#1a1a1a] font-sans overflow-hidden flex flex-col">
      {/* Universal Terminal Header */}
      <header className="h-14 border-b border-gray-100 bg-white/90 backdrop-blur-xl flex items-center justify-between px-6 shrink-0 z-50">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-brand rounded-lg flex items-center justify-center text-white shadow-industrial ring-1 ring-white/20">
              <Terminal className="w-4 h-4" />
            </div>
            <div className="flex flex-col">
              <h1 className="text-[12px] font-black tracking-tight leading-none uppercase">Architect Engine</h1>
              <span className="text-[8px] uppercase tracking-[0.3em] text-gray-400 font-black mt-0.5">Automata Protocol v1.2.0</span>
            </div>
          </div>
          <div className="h-4 w-px bg-gray-100 mx-2" />
          <div className="hidden md:flex items-center gap-4">
            <div className="flex items-center gap-1.5 px-2.5 py-1 bg-gray-50 border border-gray-100 rounded-md">
               <span className="w-1.5 h-1.5 rounded-full bg-green-500 shadow-[0_0_8px_#22c55e] animate-pulse" />
               <span className="text-[9px] font-mono font-black text-gray-400 uppercase tracking-tighter">IO_STATUS: OK</span>
            </div>
            <div className="flex items-center gap-1.5 px-2.5 py-1 bg-gray-50 border border-gray-100 rounded-md">
               <Cpu className="w-3 h-3 text-gray-300" />
               <span className="text-[9px] font-mono font-black text-gray-400 uppercase tracking-tighter">LOAD: 0.22%</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div className="hidden sm:flex items-center gap-2">
            <div className="px-3 py-1 rounded-md bg-gray-900 border border-black text-[9px] font-mono font-black text-gray-400 shadow-precise">
              <span className="text-gray-600">HANDLE:</span> {config.project.artifactId || 'UNDEFINED'}
            </div>
          </div>
          <div className="flex gap-2">
            <label 
              title="Load Config JSON"
              className="cursor-pointer group p-2.5 hover:bg-blue-50 rounded-xl transition-all border border-transparent hover:border-blue-100 flex items-center justify-center"
            >
              <Upload className="w-4 h-4 text-gray-400 group-hover:text-blue-500 transition-colors" />
              <input type="file" accept=".json" className="hidden" onChange={handleFileUpload} />
            </label>
            <button 
              onClick={handleReset}
              className="group p-2.5 hover:bg-red-50 rounded-xl transition-all border border-transparent hover:border-red-100"
              title="System Purge"
            >
              <RefreshCcw className="w-4 h-4 text-gray-400 group-hover:text-red-500 transition-transform duration-500 group-hover:rotate-180" />
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Left Control Rail */}
        <nav className="w-[72px] border-r border-gray-100 bg-white flex flex-col items-center py-8 gap-5 z-40">
          {STEPS.map((step) => {
            const isCompleted = currentStep > step.id;
            const isCurrent = currentStep === step.id;
            
            return (
              <button
                key={step.id}
                onClick={() => (isCompleted || isCurrent) && setCurrentStep(step.id)}
                disabled={!isCompleted && !isCurrent}
                className={`relative w-12 h-12 flex items-center justify-center rounded-2xl transition-all duration-300 group ${
                  isCurrent ? 'bg-brand text-white shadow-industrial scale-105 ring-4 ring-blue-500/5' : 
                  isCompleted ? 'bg-green-50 text-green-600 border border-green-100' : 
                  'text-gray-300 hover:bg-gray-50 hover:text-gray-500'
                }`}
              >
                {isCompleted ? <CheckCircle2 className="w-5 h-5" /> : step.icon}
                
                <div className="absolute left-full ml-4 px-3 py-1.5 bg-gray-900 text-white text-[10px] font-black uppercase tracking-widest rounded-lg opacity-0 group-hover:opacity-100 pointer-events-none transition-all translate-x-1 group-hover:translate-x-0 z-50 shadow-xl border border-white/10">
                  {step.title}
                </div>

                {isCurrent && (
                  <motion.div 
                    layoutId="active-nav-indicator"
                    className="absolute -left-[35px] w-1 h-6 bg-brand rounded-r-full shadow-[0_0_10px_#3b82f6]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Workspace */}
        <main className="flex-1 flex flex-col overflow-auto bg-surface/50 relative">
          {isBuilding && (
            <div className="absolute inset-0 bg-white/20 backdrop-blur-[2px] z-30 flex items-center justify-center">
              <div className="flex flex-col items-center gap-4">
                <RefreshCcw className="w-8 h-8 text-blue-500 animate-spin" />
                <span className="text-[10px] font-mono font-bold text-blue-600 uppercase tracking-[0.3em]">Building Modules...</span>
              </div>
            </div>
          )}

          <div className="flex-1 p-8 lg:p-12 max-w-5xl mx-auto w-full">
            <header className="mb-10 flex items-end justify-between">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-[10px] font-mono font-bold text-blue-600">ID: PROTOCOL_0{currentStep}</span>
                  <span className="w-1 h-1 rounded-full bg-gray-300" />
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{STEPS[currentStep-1].title}</span>
                </div>
                <h2 className="text-3xl font-black tracking-tight text-gray-900 leading-tight">
                  {currentStep === 1 && "Define System Architecture"}
                  {currentStep === 2 && "Configure Pattern Topology"}
                  {currentStep === 3 && "Model Domain Entities"}
                  {currentStep === 4 && "Integrate Core Protocols"}
                  {currentStep === 5 && "Review & Deploy Artifact"}
                </h2>
              </div>
              <div className="text-right">
                <span className="text-[48px] font-mono font-black text-gray-100 leading-none">0{currentStep}</span>
              </div>
            </header>

            <AnimatePresence mode="wait">
              <motion.div
                key={currentStep}
                initial={{ opacity: 0, scale: 0.98, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.98, y: -8 }}
                transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
                className="min-h-[400px]"
              >
                {currentStep === 1 && <Step1Project config={config} updateConfig={updateConfig} />}
                {currentStep === 2 && <Step2Architecture config={config} updateConfig={updateConfig} />}
                {currentStep === 3 && <Step3Entities config={config} updateConfig={updateConfig} />}
                {currentStep === 4 && <Step4Features config={config} updateConfig={updateConfig} />}
                {currentStep === 5 && <Step5Result config={config} />}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Footer Persistence Bar */}
          <footer className="h-20 border-t border-gray-100 bg-white/50 backdrop-blur-md px-12 flex items-center justify-between shrink-0">
            <Button 
              variant="outline" 
              onClick={handlePrev} 
              disabled={currentStep === 1}
              className="px-6 h-10 text-[11px] font-bold uppercase tracking-widest border-gray-200 disabled:opacity-30"
            >
              <ChevronLeft className="w-4 h-4 mr-2" /> Previous Stage
            </Button>
            
            <div className="flex gap-2">
              {STEPS.map(s => (
                <div key={s.id} className={`h-1 rounded-full transition-all duration-700 ${currentStep === s.id ? 'bg-blue-600 w-12' : currentStep > s.id ? 'bg-green-500 w-4' : 'bg-gray-200 w-4'}`} />
              ))}
            </div>

            <Button 
              onClick={handleNext} 
              disabled={currentStep === STEPS.length}
              className="px-8 h-12 bg-blue-600 hover:bg-blue-700 text-white text-[12px] font-black uppercase tracking-widest rounded-xl shadow-xl shadow-blue-200 flex items-center gap-3 transition-all active:scale-95 disabled:opacity-0"
            >
              {currentStep === STEPS.length - 1 ? 'Execute Engine Build' : 'Ack & Continue'} <ChevronRight className="w-4 h-4" />
            </Button>
          </footer>
        </main>

        {/* Right Inspection Panel */}
        <aside className="w-[320px] border-l border-gray-100 bg-white flex flex-col shrink-0">
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Snapshot */}
            <div className="p-6 border-b border-gray-100 space-y-6">
               <div className="flex items-center justify-between px-1">
                  <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">Registry Snapshot</h3>
                  <div className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
               </div>
               
               <div className="grid grid-cols-2 gap-3">
                  <div className="bg-gray-50 rounded-2xl p-4 border border-gray-100 shadow-sm col-span-2">
                    <span className="text-[9px] uppercase font-black text-gray-400 tracking-widest">Active Schema</span>
                    <div className="flex items-baseline gap-2 mt-1">
                      <span className="text-3xl font-mono font-black text-gray-900 leading-none">{config.entities.length}</span>
                      <span className="text-[10px] font-black text-gray-400 uppercase tracking-tighter">DATA_NODES</span>
                    </div>
                  </div>
                  
                  <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm">
                    <span className="text-[9px] uppercase font-black text-gray-400 tracking-widest leading-none block mb-2">JDK_BIN</span>
                    <span className="text-[11px] font-black text-blue-600 font-mono">LATEST_21</span>
                  </div>
                  
                  <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm">
                    <span className="text-[9px] uppercase font-black text-gray-400 tracking-widest leading-none block mb-2">RUN_ENV</span>
                    <span className="text-[11px] font-black text-brand font-mono">{config.architecture.type.toUpperCase()}</span>
                  </div>
               </div>

               <div className="p-4 bg-gray-900 rounded-2xl border border-black shadow-precise space-y-3">
                  <div className="flex items-center gap-2">
                    <Shield className="w-3 h-3 text-blue-500" />
                    <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Protocols Enabled</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {Object.entries(config.features).filter(([_, v]) => v === true).slice(0, 4).map(([k]) => (
                      <span key={k} className="px-2 py-0.5 bg-white/5 text-white/50 text-[8px] font-mono font-black rounded uppercase border border-white/10">{k}</span>
                    ))}
                    <span className="px-2 py-0.5 bg-blue-500/10 text-blue-400 text-[8px] font-mono font-black rounded uppercase border border-blue-500/20">+{Object.values(config.features).filter(v => v === true).length - 4} MORE</span>
                  </div>
               </div>
            </div>

            {/* Live ER Diagram */}
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-white">
              <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 flex items-center gap-2">
                 <Network className="w-3 h-3 text-gray-300" /> Domain Model
              </h3>
            </div>
            <div className="p-4 bg-gray-50/50 border-b border-gray-100 min-h-[160px] max-h-[260px] overflow-y-auto">
               <EntityDiagram config={config} />
            </div>

            {/* Live Logs */}
            <div className="flex-1 flex flex-col overflow-hidden bg-white">
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 flex items-center gap-2">
                   System Telemetry
                </h3>
                <span className="text-[10px] font-mono text-gray-300">LIVE</span>
              </div>
              <div className="flex-1 overflow-auto p-6">
                <ActivityLog logs={logs} />
              </div>
            </div>

            <div className="p-6 border-t border-gray-100 bg-gray-50/50">
              <div className="flex items-center justify-between mb-3 px-1">
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Compiler Progress</span>
                <span className="text-[10px] font-black text-brand uppercase tracking-tighter">PHASE_0{(currentStep)}</span>
              </div>
              <div className="w-full bg-gray-200 h-1.5 rounded-full overflow-hidden shadow-inner ring-1 ring-gray-100">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${(currentStep / STEPS.length) * 100}%` }}
                  className="bg-brand h-full shadow-[0_0_10px_#3b82f6]" 
                />
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
