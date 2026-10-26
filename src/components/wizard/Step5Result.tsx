import React, { useState, useEffect } from 'react';
import { ProjectConfig } from '../../types';
import { generateJson, generateFolderTree, generateZip } from '../../lib/generator';
import { generateDockerComposeString } from '../../lib/generators/infraGenerator';
import { factoryUrls } from '../../lib/services';
import { useFactoryJob } from '../../hooks/useFactoryJob';
import { Button } from '../ui/Button';
import { Checkbox } from '../ui/Checkbox';
import { ReviewPanel } from './ReviewPanel';
import { ServiceStatus } from './ServiceStatus';
import { Download, FileJson, Loader2, CheckCircle2, Terminal, Server, Archive } from 'lucide-react';

type Props = {
  config: ProjectConfig;
};

export function Step5Result({ config }: Props) {
  const [activeTab, setActiveTab] = useState<'code' | 'tree' | 'docker'>('code');
  const [codeOutput, setCodeOutput] = useState('');
  const [treeOutput, setTreeOutput] = useState('');
  const [dockerOutput, setDockerOutput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [runChecker, setRunChecker] = useState(true);
  const [runReview, setRunReview] = useState(true);
  const { job, error: jobError, isRunning, start } = useFactoryJob();
  const zipReady = !!job && job.steps.generate.status === 'done';

  useEffect(() => {
    const basePackage = `${config.project.groupId}.${config.project.artifactId}`;
    const codeSample = `package ${basePackage};

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * Auto-generated ${config.project.name} Application
 * Architecture: ${config.architecture.type}
 * Stack: Java, Spring Boot ${config.project.springBootVersion}
 */
@SpringBootApplication
public class Application {
    public static void main(String[] args) {
        SpringApplication.run(Application.class, args);
    }
}
`;
    setCodeOutput(codeSample);
    setTreeOutput(generateFolderTree(config));
    if (config.features.dockerCompose) {
      setDockerOutput(generateDockerComposeString(config));
    }
  }, [config]);

  const downloadJson = () => {
    const jsonStr = generateJson(config);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${config.project.artifactId}-architecture.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const downloadZip = async () => {
    setIsGenerating(true);
    try {
      const blob = await generateZip(config);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${config.project.artifactId}.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } finally {
      setIsGenerating(false);
    }
  };

  const generateViaApi = () => {
    start(config, { checker: runChecker, review: runReview });
  };

  const tabs = [
    { id: 'code' as const, label: 'Code Preview', file: 'Application.java' },
    { id: 'tree' as const, label: 'Output Structure', file: 'src_structure.log' },
    ...(config.features.dockerCompose ? [{ id: 'docker' as const, label: 'Docker Compose', file: 'docker-compose.yml' }] : []),
  ];

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 border-b border-slate-100 dark:border-slate-800 pb-8">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-green-500">
            <CheckCircle2 className="w-5 h-5" />
            <span className="text-xs font-bold uppercase tracking-widest">Configuración completa</span>
          </div>
          <h3 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Listo para generar</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 font-medium max-w-lg">
            {config.project.language} / {config.architecture.type}. La generación local no pasa ninguna revisión; la generación vía API genera el proyecto en el BFF y lo revisa con Project Checker y con IA.
          </p>
        </div>
        <div className="flex gap-3 w-full md:w-auto flex-wrap">
          <Button variant="outline" onClick={downloadJson} className="flex-1 md:flex-initial h-12">
            <FileJson className="w-4 h-4" /> Config JSON
          </Button>
          <Button 
            onClick={downloadZip} 
            disabled={isGenerating} 
            className={`flex-1 md:min-w-[200px] h-12 bg-blue-600 hover:bg-blue-700 text-white shadow-xl shadow-blue-200 dark:shadow-blue-900/30 ${isGenerating ? 'opacity-70' : ''}`}
          >
            {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            {isGenerating ? 'Empaquetando…' : 'Descargar (generación local, sin revisión)'}
          </Button>
          <Button 
            onClick={generateViaApi} 
            disabled={isRunning} 
            className={`flex-1 md:min-w-[200px] h-12 bg-green-600 hover:bg-green-700 text-white shadow-xl shadow-green-200 dark:shadow-green-900/30 ${isRunning ? 'opacity-70' : ''}`}
          >
            {isRunning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Server className="w-4 h-4" />}
            {isRunning ? 'Generando…' : 'Generar vía API'}
          </Button>
          {zipReady && (
            <a
              href={factoryUrls.jobZip(job!.jobId)}
              download={`${config.project.artifactId}.zip`}
              className="flex-1 md:flex-initial h-12 px-4 inline-flex items-center justify-center gap-2 rounded-xl text-sm font-semibold border border-green-600 text-green-700 dark:text-green-300 hover:bg-green-50 dark:hover:bg-green-900/20"
            >
              <Archive className="w-4 h-4" /> Descargar ZIP
            </a>
          )}
        </div>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <ServiceStatus />
        <div className="flex gap-4">
          <Checkbox label="Project Checker" checked={runChecker} onChange={() => setRunChecker(v => !v)} />
          <Checkbox label="Revisión IA" checked={runReview} onChange={() => setRunReview(v => !v)} />
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        <div className="xl:col-span-2 space-y-4">
          <div className="flex items-center justify-between px-1">
            <div className="flex gap-1" role="tablist" aria-label="Code output tabs">
              {tabs.map(tab => (
                <button 
                  key={tab.id}
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  aria-controls={`tabpanel-${tab.id}`}
                  className={`px-4 py-2 text-xs font-bold uppercase tracking-widest transition-all rounded ${
                    activeTab === tab.id 
                      ? 'bg-slate-900 dark:bg-slate-700 text-white' 
                      : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'
                  }`}
                  onClick={() => setActiveTab(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 px-3 py-1 bg-slate-50 dark:bg-slate-800 rounded-full border border-slate-100 dark:border-slate-700">
               <Terminal className="w-3 h-3 text-slate-400 dark:text-slate-500" />
               <span className="text-[9px] font-mono font-bold text-slate-400 dark:text-slate-500 uppercase tracking-tighter">Read Only</span>
            </div>
          </div>
          
          <div 
            className="relative group"
            role="tabpanel"
            id={`tabpanel-${activeTab}`}
            aria-label={`${activeTab} output`}
          >
            <div className="absolute -inset-1 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-2xl blur opacity-5 group-hover:opacity-10 transition duration-1000"></div>
            <div className="relative bg-[#0d1117] rounded-2xl overflow-hidden border border-slate-800 shadow-2xl">
              <div className="flex items-center gap-1.5 px-4 h-9 bg-[#161b22] border-b border-slate-800">
                <div className="w-2.5 h-2.5 rounded-full bg-red-500/20" />
                <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/20" />
                <div className="w-2.5 h-2.5 rounded-full bg-green-500/20" />
                <span className="ml-2 text-[10px] font-mono text-slate-500 mt-0.5">
                  {tabs.find(t => t.id === activeTab)?.file}
                </span>
              </div>
              <pre className="p-6 text-blue-300 overflow-x-auto text-xs font-mono leading-relaxed max-h-[600px] overflow-y-auto selection:bg-blue-500/30">
                <code className="block">
                  {activeTab === 'code' ? codeOutput : activeTab === 'docker' ? dockerOutput : treeOutput}
                </code>
              </pre>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <ReviewPanel job={job} error={jobError} />
        </div>
      </div>
    </div>
  );
}
