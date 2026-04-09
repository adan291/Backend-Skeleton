import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ProjectConfig, defaultProjectConfig } from './types';
import { Step1Project } from './components/wizard/Step1Project';
import { Step2Architecture } from './components/wizard/Step2Architecture';
import { Step3Entities } from './components/wizard/Step3Entities';
import { Step4Features } from './components/wizard/Step4Features';
import { Step5Result } from './components/wizard/Step5Result';
import { Button } from './components/ui/Button';
import { CheckCircle2, ChevronRight, ChevronLeft, Settings, Layers, Database, Shield, FileCode2 } from 'lucide-react';

const STEPS = [
  { id: 1, title: 'Project Base', icon: <Settings className="w-5 h-5" /> },
  { id: 2, title: 'Architecture', icon: <Layers className="w-5 h-5" /> },
  { id: 3, title: 'Entities', icon: <Database className="w-5 h-5" /> },
  { id: 4, title: 'Features', icon: <Shield className="w-5 h-5" /> },
  { id: 5, title: 'Generate', icon: <FileCode2 className="w-5 h-5" /> },
];

export default function App() {
  const [currentStep, setCurrentStep] = useState(1);
  const [config, setConfig] = useState<ProjectConfig>(defaultProjectConfig);

  const handleNext = () => {
    if (currentStep < STEPS.length) setCurrentStep(prev => prev + 1);
  };

  const handlePrev = () => {
    if (currentStep > 1) setCurrentStep(prev => prev - 1);
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-600 rounded-md flex items-center justify-center text-white font-bold text-xl">S</div>
            <h1 className="text-xl font-bold text-gray-900 tracking-tight">Spring Boot Architect</h1>
          </div>
          <div className="text-sm text-gray-500 font-medium">Backend Generator Wizard</div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stepper */}
        <div className="mb-8">
          <div className="flex items-center justify-between relative">
            <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-0.5 bg-gray-200 -z-10"></div>
            <div className="absolute left-0 top-1/2 -translate-y-1/2 h-0.5 bg-blue-600 -z-10 transition-all duration-500" style={{ width: `${((currentStep - 1) / (STEPS.length - 1)) * 100}%` }}></div>
            
            {STEPS.map((step) => {
              const isCompleted = currentStep > step.id;
              const isCurrent = currentStep === step.id;
              
              return (
                <div key={step.id} className="flex flex-col items-center gap-2 bg-gray-50 px-2">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-colors duration-300 ${
                    isCompleted ? 'bg-blue-600 border-blue-600 text-white' : 
                    isCurrent ? 'bg-white border-blue-600 text-blue-600' : 
                    'bg-white border-gray-300 text-gray-400'
                  }`}>
                    {isCompleted ? <CheckCircle2 className="w-6 h-6" /> : step.icon}
                  </div>
                  <span className={`text-xs font-medium hidden sm:block ${isCurrent ? 'text-blue-600' : 'text-gray-500'}`}>
                    {step.title}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Content */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 sm:p-8 min-h-[400px] overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
            >
              {currentStep === 1 && <Step1Project config={config} updateConfig={setConfig} />}
              {currentStep === 2 && <Step2Architecture config={config} updateConfig={setConfig} />}
              {currentStep === 3 && <Step3Entities config={config} updateConfig={setConfig} />}
              {currentStep === 4 && <Step4Features config={config} updateConfig={setConfig} />}
              {currentStep === 5 && <Step5Result config={config} />}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Navigation */}
        <div className="mt-6 flex items-center justify-between">
          <Button 
            variant="outline" 
            onClick={handlePrev} 
            disabled={currentStep === 1}
            className="flex items-center gap-2"
          >
            <ChevronLeft className="w-4 h-4" /> Previous
          </Button>
          
          <Button 
            onClick={handleNext} 
            disabled={currentStep === STEPS.length}
            className="flex items-center gap-2"
          >
            {currentStep === STEPS.length - 1 ? 'Generate Project' : 'Next Step'} <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </main>
    </div>
  );
}
