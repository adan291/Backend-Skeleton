import React, { useState, useCallback, Suspense, lazy } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ProjectConfig } from './types';
import { Step1Project } from './components/wizard/Step1Project';
import { Step2Architecture } from './components/wizard/Step2Architecture';
import { Step3Entities } from './components/wizard/Step3Entities';
import { Step4Features } from './components/wizard/Step4Features';
// Step5 arrastra el generador local y jszip: se carga solo al llegar al paso 5.
const Step5Result = lazy(() => import('./components/wizard/Step5Result').then(m => ({ default: m.Step5Result })));
import { EntityDiagram, EntityDiagramModal } from './components/dashboard/EntityDiagram';
import { Button } from './components/ui/Button';
import { ActivityLog } from './components/dashboard/ActivityLog';
import { useProjectConfig } from './hooks/useProjectConfig';
import { useTheme } from './hooks/useTheme';
import { useWizardValidation } from './hooks/useWizardValidation';
import { CheckCircle2, ChevronRight, ChevronLeft, Settings, Layers, Database, Shield, FileCode2, Terminal, RefreshCcw, Cpu, Network, Upload, Moon, Sun, Maximize2, Menu, X } from 'lucide-react';

const STEPS = [
  { id: 1, title: 'Project Base', icon: <Settings className="w-4 h-4" /> },
  { id: 2, title: 'Architecture', icon: <Layers className="w-4 h-4" /> },
  { id: 3, title: 'Entities', icon: <Database className="w-4 h-4" /> },
  { id: 4, title: 'Features', icon: <Shield className="w-4 h-4" /> },
  { id: 5, title: 'Generate', icon: <FileCode2 className="w-4 h-4" /> },
];

export default function App() {
  const [currentStep, setCurrentStep] = useState(1);
  const [isBuilding, setIsBuilding] = useState(false);
  const [isDiagramExpanded, setIsDiagramExpanded] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const { config, updateConfig, resetConfig, importConfig, logs, addLog } = useProjectConfig();
  const { isDark, toggleTheme } = useTheme();
  const { errors, isStepValid } = useWizardValidation(config, currentStep);

  const handleNext = async () => {
    if (!isStepValid) {
      addLog('VALIDATION FAILED: Please fix the highlighted errors.', 'warning');
      return;
    }

    if (currentStep < STEPS.length) {
      setIsBuilding(true);
      addLog(`Optimizing config for STEP 0${currentStep + 1}...`, 'cpu');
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
      resetConfig();
      setCurrentStep(1);
    }
  };

  const handleFileUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (ev) => {
      const content = ev.target?.result as string;
      if (importConfig(content)) {
        setCurrentStep(1);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }, [importConfig]);

  return (
    <div className="min-h-screen bg-surface dark:bg-surface-dark text-slate-800 dark:text-slate-200 font-sans overflow-hidden flex flex-col">
      {/* Header */}
      <header className="h-14 border-b border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl flex items-center justify-between px-4 md:px-6 shrink-0 z-50">
        <div className="flex items-center gap-4">
          {/* Mobile menu toggle */}
          <button
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="lg:hidden p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
            aria-label="Toggle sidebar"
          >
            {isSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-slate-900 dark:bg-blue-600 rounded-lg flex items-center justify-center text-white shadow-lg">
              <Terminal className="w-4 h-4" />
            </div>
            <div className="flex flex-col">
              <h1 className="text-sm font-extrabold tracking-tight leading-none text-slate-900 dark:text-white">Architect Engine</h1>
              <span className="text-[10px] uppercase tracking-widest text-slate-400 dark:text-slate-500 font-semibold mt-0.5 hidden sm:block">Backend Generator v1.2</span>
            </div>
          </div>
          <div className="h-4 w-px bg-slate-200 dark:bg-slate-700 mx-2 hidden md:block" />
          <div className="hidden md:flex items-center gap-3">
            <div className="flex items-center gap-1.5 px-2.5 py-1 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-md">
               <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
               <span className="text-[10px] font-semibold text-green-700 dark:text-green-400">Online</span>
            </div>
            <div className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md">
               <Cpu className="w-3 h-3 text-slate-400 dark:text-slate-500" />
               <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">Ready</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 md:gap-6">
          <div className="hidden sm:flex items-center gap-2">
            <div className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300">
              {config.project.artifactId || 'untitled'}
            </div>
          </div>
          <div className="flex gap-1 md:gap-2">
            <button
              onClick={toggleTheme}
              className="group p-2 md:p-2.5 hover:bg-amber-50 dark:hover:bg-slate-700 rounded-xl transition-all border border-transparent hover:border-amber-200 dark:hover:border-slate-600"
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-400 group-hover:text-amber-500" /> : <Moon className="w-4 h-4 text-slate-400 group-hover:text-slate-600" />}
            </button>
            <label 
              title="Load Config JSON"
              className="cursor-pointer group p-2 md:p-2.5 hover:bg-blue-50 dark:hover:bg-slate-700 rounded-xl transition-all border border-transparent hover:border-blue-200 dark:hover:border-slate-600 flex items-center justify-center"
              aria-label="Upload configuration file"
            >
              <Upload className="w-4 h-4 text-slate-400 group-hover:text-blue-500 transition-colors" />
              <input type="file" accept=".json" className="hidden" onChange={handleFileUpload} />
            </label>
            <button 
              onClick={handleReset}
              className="group p-2 md:p-2.5 hover:bg-red-50 dark:hover:bg-slate-700 rounded-xl transition-all border border-transparent hover:border-red-200 dark:hover:border-slate-600"
              title="Reset Configuration"
              aria-label="Reset all configuration to defaults"
            >
              <RefreshCcw className="w-4 h-4 text-slate-400 group-hover:text-red-500 transition-transform duration-500 group-hover:rotate-180" />
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden relative">
        {/* Left Control Rail - hidden on mobile, shown on lg+ */}
        <nav 
          className="hidden lg:flex w-[72px] border-r border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex-col items-center py-8 gap-4 z-40"
          aria-label="Wizard steps"
        >
          {STEPS.map((step) => {
            const isCompleted = currentStep > step.id;
            const isCurrent = currentStep === step.id;
            
            return (
              <button
                key={step.id}
                onClick={() => (isCompleted || isCurrent) && setCurrentStep(step.id)}
                disabled={!isCompleted && !isCurrent}
                aria-label={`${step.title}${isCompleted ? ' (completed)' : isCurrent ? ' (current)' : ''}`}
                aria-current={isCurrent ? 'step' : undefined}
                className={`relative w-11 h-11 flex items-center justify-center rounded-xl transition-all duration-300 group ${
                  isCurrent ? 'bg-blue-600 text-white shadow-lg shadow-blue-200 dark:shadow-blue-900/40' : 
                  isCompleted ? 'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 border border-green-200 dark:border-green-800 hover:bg-green-100 dark:hover:bg-green-900/30' : 
                  'text-slate-300 dark:text-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-500 dark:hover:text-slate-400 border border-transparent'
                }`}
              >
                {isCompleted ? <CheckCircle2 className="w-5 h-5" /> : step.icon}
                
                <div className="absolute left-full ml-4 px-3 py-1.5 bg-slate-800 dark:bg-slate-700 text-white text-xs font-semibold rounded-lg opacity-0 group-hover:opacity-100 pointer-events-none transition-all translate-x-1 group-hover:translate-x-0 z-50 shadow-xl whitespace-nowrap">
                  {step.title}
                </div>

                {isCurrent && (
                  <motion.div 
                    layoutId="active-nav-indicator"
                    className="absolute -left-[36px] w-1 h-6 bg-blue-600 rounded-r-full"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Mobile bottom nav - shown on small screens */}
        <div className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700 px-4 py-2 flex items-center justify-between">
          <Button 
            variant="outline" 
            size="sm"
            onClick={handlePrev} 
            disabled={currentStep === 1}
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>
          
          <div className="flex gap-1.5">
            {STEPS.map(s => (
              <button
                key={s.id}
                onClick={() => currentStep >= s.id && setCurrentStep(s.id)}
                disabled={currentStep < s.id}
                className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${
                  currentStep === s.id ? 'bg-blue-600 text-white' : 
                  currentStep > s.id ? 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400' : 
                  'bg-slate-100 dark:bg-slate-800 text-slate-400'
                }`}
                aria-label={s.title}
              >
                {currentStep > s.id ? <CheckCircle2 className="w-3.5 h-3.5" /> : <span className="text-xs font-bold">{s.id}</span>}
              </button>
            ))}
          </div>

          <Button 
            size="sm"
            onClick={handleNext} 
            disabled={currentStep === STEPS.length || !isStepValid}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>

        {/* Workspace */}
        <main className="flex-1 flex flex-col overflow-auto bg-surface/50 dark:bg-slate-900/50 relative pb-16 lg:pb-0">
          {isBuilding && (
            <div className="absolute inset-0 bg-white/60 dark:bg-slate-900/60 backdrop-blur-sm z-30 flex items-center justify-center">
              <div className="flex flex-col items-center gap-3 bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-xl border border-slate-100 dark:border-slate-700">
                <RefreshCcw className="w-6 h-6 text-blue-500 animate-spin" />
                <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">Loading next step...</span>
              </div>
            </div>
          )}

          <div className="flex-1 p-6 md:p-8 lg:p-12 max-w-5xl mx-auto w-full">
            <header className="mb-8 md:mb-10 flex items-end justify-between">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs font-semibold text-blue-600 dark:text-blue-400">Step {currentStep}</span>
                  <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{STEPS[currentStep-1].title}</span>
                </div>
                <h2 className="text-xl md:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
                  {currentStep === 1 && "Define Project Configuration"}
                  {currentStep === 2 && "Choose Architecture Pattern"}
                  {currentStep === 3 && "Model Your Entities"}
                  {currentStep === 4 && "Select Features"}
                  {currentStep === 5 && "Review & Generate"}
                </h2>
              </div>
              <div className="text-right hidden md:block">
                <span className="text-5xl font-extrabold text-slate-100 dark:text-slate-800 leading-none">0{currentStep}</span>
              </div>
            </header>

            {/* Validation banner */}
            {!isStepValid && Object.keys(errors).length > 0 && (
              <div className="mb-6 p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl" role="alert">
                <p className="text-sm font-semibold text-amber-700 dark:text-amber-300">Please fix the following before continuing:</p>
                <ul className="mt-2 space-y-1">
                  {Object.values(errors).slice(0, 3).map((err, i) => (
                    <li key={i} className="text-xs text-amber-600 dark:text-amber-400">• {err}</li>
                  ))}
                  {Object.keys(errors).length > 3 && (
                    <li className="text-xs text-amber-500 dark:text-amber-500">...and {Object.keys(errors).length - 3} more</li>
                  )}
                </ul>
              </div>
            )}

            <AnimatePresence mode="wait">
              <motion.div
                key={currentStep}
                initial={{ opacity: 0, scale: 0.98, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.98, y: -8 }}
                transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
                className="min-h-[400px]"
              >
                {currentStep === 1 && <Step1Project config={config} updateConfig={updateConfig} errors={errors} />}
                {currentStep === 2 && <Step2Architecture config={config} updateConfig={updateConfig} />}
                {currentStep === 3 && <Step3Entities config={config} updateConfig={updateConfig} />}
                {currentStep === 4 && <Step4Features config={config} updateConfig={updateConfig} />}
                {currentStep === 5 && (
                  <Suspense fallback={<p className="text-sm text-slate-500 dark:text-slate-400">Cargando…</p>}>
                    <Step5Result config={config} />
                  </Suspense>
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Footer Navigation - desktop only */}
          <footer className="hidden lg:flex h-18 border-t border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md px-8 items-center justify-between shrink-0">
            <Button 
              variant="outline" 
              onClick={handlePrev} 
              disabled={currentStep === 1}
              className="h-10"
            >
              <ChevronLeft className="w-4 h-4" /> Previous
            </Button>
            
            <div className="flex gap-2">
              {STEPS.map(s => (
                <div key={s.id} className={`h-1.5 rounded-full transition-all duration-700 ${currentStep === s.id ? 'bg-blue-600 w-10' : currentStep > s.id ? 'bg-green-500 w-4' : 'bg-slate-200 dark:bg-slate-700 w-4'}`} />
              ))}
            </div>

            <Button 
              onClick={handleNext} 
              disabled={currentStep === STEPS.length || !isStepValid}
              className="h-10 bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-200 dark:shadow-blue-900/30 disabled:opacity-40"
            >
              {currentStep === STEPS.length - 1 ? 'Generate' : 'Continue'} <ChevronRight className="w-4 h-4" />
            </Button>
          </footer>
        </main>

        {/* Right Inspection Panel - responsive drawer on mobile */}
        {isSidebarOpen && (
          <div 
            className="lg:hidden fixed inset-0 bg-black/40 z-40"
            onClick={() => setIsSidebarOpen(false)}
          />
        )}
        <aside className={`
          fixed lg:relative right-0 top-14 bottom-0 z-40
          w-[300px] border-l border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex flex-col shrink-0
          transform transition-transform duration-300 lg:transform-none
          ${isSidebarOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'}
        `}>
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Snapshot */}
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 space-y-4">
               <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Project Overview</h3>
               
               <div className="grid grid-cols-2 gap-3">
                  <div className="bg-slate-50 dark:bg-slate-800 rounded-xl p-4 border border-slate-100 dark:border-slate-700 col-span-2">
                    <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-wide">Entities</span>
                    <div className="flex items-baseline gap-2 mt-1">
                      <span className="text-3xl font-extrabold text-slate-900 dark:text-white leading-none">{config.entities.length}</span>
                      <span className="text-xs font-medium text-slate-500 dark:text-slate-400">defined</span>
                    </div>
                  </div>
                  
                  <div className="bg-white dark:bg-slate-800/50 rounded-xl p-3 border border-slate-100 dark:border-slate-700">
                    <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-wide block mb-1">Java</span>
                    <span className="text-xs font-bold text-blue-600 dark:text-blue-400">
                      {config.features.dtoStyle === 'VALUE_RECORD' ? '28 (preview)' : (config.project.javaVersion || '25')}
                    </span>
                  </div>
                  
                  <div className="bg-white dark:bg-slate-800/50 rounded-xl p-3 border border-slate-100 dark:border-slate-700">
                    <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-wide block mb-1">Pattern</span>
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">{config.architecture.type}</span>
                  </div>
               </div>

               <div className="p-4 bg-slate-800 dark:bg-slate-950 rounded-xl space-y-3">
                  <div className="flex items-center gap-2">
                    <Shield className="w-3.5 h-3.5 text-blue-400" />
                    <span className="text-xs font-semibold text-slate-300">Features Enabled</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {Object.entries(config.features).filter(([_, v]) => v === true).slice(0, 5).map(([k]) => (
                      <span key={k} className="px-2 py-0.5 bg-white/10 text-white/80 text-[10px] font-medium rounded border border-white/10">{k}</span>
                    ))}
                    {Object.values(config.features).filter(v => v === true).length > 5 && (
                      <span className="px-2 py-0.5 bg-blue-500/20 text-blue-300 text-[10px] font-medium rounded border border-blue-500/20">+{Object.values(config.features).filter(v => v === true).length - 5}</span>
                    )}
                  </div>
               </div>
            </div>

            {/* Live ER Diagram */}
            <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400 flex items-center gap-2">
                 <Network className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" /> Entity Diagram
              </h3>
              <button
                onClick={() => setIsDiagramExpanded(true)}
                className="p-1.5 hover:bg-blue-50 dark:hover:bg-slate-700 rounded-lg transition-all text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 border border-transparent hover:border-blue-200 dark:hover:border-slate-600"
                title="Expand Diagram"
                aria-label="Expand entity diagram to fullscreen"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="p-4 bg-slate-50/50 dark:bg-slate-800/30 border-b border-slate-100 dark:border-slate-800 min-h-[140px] max-h-[220px] overflow-y-auto">
               <EntityDiagram config={config} />
            </div>

            {/* Live Logs */}
            <div className="flex-1 flex flex-col overflow-hidden bg-white dark:bg-slate-900">
              <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Activity Log</h3>
                <span className="text-[10px] font-semibold text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/30 px-2 py-0.5 rounded" aria-live="polite">LIVE</span>
              </div>
              <div className="flex-1 overflow-auto p-4" aria-live="polite" aria-atomic="false">
                <ActivityLog logs={logs} />
              </div>
            </div>

            <div className="p-5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Progress</span>
                <span className="text-xs font-bold text-blue-600 dark:text-blue-400">Step {currentStep}/{STEPS.length}</span>
              </div>
              <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden" role="progressbar" aria-valuenow={currentStep} aria-valuemin={1} aria-valuemax={STEPS.length}>
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${(currentStep / STEPS.length) * 100}%` }}
                  className="bg-blue-600 h-full rounded-full" 
                />
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Entity Diagram Fullscreen Modal */}
      <EntityDiagramModal 
        config={config} 
        isOpen={isDiagramExpanded} 
        onClose={() => setIsDiagramExpanded(false)} 
      />
    </div>
  );
}
