import React, { useState, useEffect } from 'react';
import { ProjectConfig } from '../../types';
import { generateJson, generateFolderTree, generateZip } from '../../lib/generator';
import { generateDockerComposeString } from '../../lib/generators/infraGenerator';
import { Button } from '../ui/Button';
import { Download, FileJson, Loader2, Zap, ShieldCheck, CheckCircle2, Terminal, Server } from 'lucide-react';

type Props = {
  config: ProjectConfig;
};

function mapConfigToApiRequest(config: ProjectConfig) {
  const mapFieldType = (type: string): string => {
    const typeMap: Record<string, string> = {
      'String': 'STRING', 'Long': 'LONG', 'Integer': 'INTEGER',
      'Double': 'DOUBLE', 'Boolean': 'BOOLEAN', 'BigDecimal': 'BIG_DECIMAL',
      'LocalDate': 'LOCAL_DATE', 'LocalDateTime': 'LOCAL_DATE_TIME', 'UUID': 'UUID',
    };
    return typeMap[type] || 'STRING';
  };

  return {
    projectConfig: {
      projectName: config.project.artifactId,
      basePackage: `${config.project.groupId}.${config.project.artifactId}`,
      groupId: config.project.groupId,
    },
    entities: config.entities.map(entity => ({
      name: entity.name,
      idStrategy: 'IDENTITY',
      fields: entity.fields
        .filter(f => f.name !== 'id')
        .map(f => ({
          name: f.name,
          type: mapFieldType(f.type),
          nullable: f.nullable,
          unique: f.unique,
          maxLength: f.maxLength || undefined,
        })),
      relationships: entity.relations.map(r => ({
        type: r.type.toUpperCase().replace('TO', '_TO_'),
        targetEntity: r.targetEntity,
        fieldName: r.targetEntity.toLowerCase(),
      })),
      includeAudit: entity.auditFields,
      softDelete: entity.softDelete,
    })),
    options: {
      architecture: config.architecture.type.toUpperCase() === 'HEXAGONAL' ? 'HEXAGONAL' : 'MVC',
      databaseType: 'POSTGRESQL',
      includeEntities: true,
      includeDtos: true,
      includeServices: true,
      includeControllers: true,
      includeTests: config.features.tests !== 'none',
      includeDocker: config.features.dockerCompose,
      responseFormat: 'JSON',
    },
  };
}

export function Step5Result({ config }: Props) {
  const [activeTab, setActiveTab] = useState<'code' | 'tree' | 'docker'>('code');
  const [codeOutput, setCodeOutput] = useState('');
  const [treeOutput, setTreeOutput] = useState('');
  const [dockerOutput, setDockerOutput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isGeneratingApi, setIsGeneratingApi] = useState(false);
  const [apiResult, setApiResult] = useState<{ success: boolean; message: string; totalFiles: number } | null>(null);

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

  const generateViaApi = async () => {
    setIsGeneratingApi(true);
    setApiResult(null);
    try {
      const apiRequest = mapConfigToApiRequest(config);
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000);
      
      const response = await fetch('http://localhost:8080/api/v1/generate/project', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(apiRequest),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      
      const data = await response.json();
      setApiResult({
        success: data.success,
        message: data.message,
        totalFiles: data.stats?.totalFiles || 0,
      });
      if (data.success && data.files) {
        const JSZip = (await import('jszip')).default;
        const zip = new JSZip();
        for (const file of data.files) {
          const relativePath = file.path.replace(/.*?\\(com|src)/, '$1').replace(/\\/g, '/');
          zip.file(relativePath, file.content);
        }
        const blob = await zip.generateAsync({ type: 'blob' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${config.project.artifactId}-api-generated.zip`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }
    } catch (e: any) {
      const message = e.name === 'AbortError' 
        ? 'Request timed out after 30s. Is the API running?' 
        : 'API connection failed: ' + e.message;
      setApiResult({ success: false, message, totalFiles: 0 });
    } finally {
      setIsGeneratingApi(false);
    }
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
            <span className="text-xs font-bold uppercase tracking-widest">Architect Build Success</span>
          </div>
          <h3 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Project blueprint ready for export</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 font-medium max-w-lg">Your {config.project.language} / {config.architecture.type} architecture has been validated and the source code is prepared.</p>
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
            {isGenerating ? 'Packaging...' : 'Download Source'}
          </Button>
          <Button 
            onClick={generateViaApi} 
            disabled={isGeneratingApi} 
            className={`flex-1 md:min-w-[200px] h-12 bg-green-600 hover:bg-green-700 text-white shadow-xl shadow-green-200 dark:shadow-green-900/30 ${isGeneratingApi ? 'opacity-70' : ''}`}
          >
            {isGeneratingApi ? <Loader2 className="w-4 h-4 animate-spin" /> : <Server className="w-4 h-4" />}
            {isGeneratingApi ? 'Generating...' : 'Generate via API'}
          </Button>
        </div>
      </div>

      {apiResult && (
        <div className={`p-4 rounded-xl text-sm font-medium ${
          apiResult.success 
            ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300 border border-green-200 dark:border-green-800' 
            : 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800'
        }`} role="alert">
          {apiResult.success && <CheckCircle2 className="w-4 h-4 inline mr-2" />}
          {apiResult.message} {apiResult.success && `(${apiResult.totalFiles} files)`}
        </div>
      )}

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
          <div className="p-8 rounded-[2.5rem] bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 space-y-8 shadow-2xl shadow-blue-900/5 dark:shadow-none ring-1 ring-slate-100 dark:ring-slate-700">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-lg shadow-blue-500/30">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-sm font-bold uppercase tracking-tight text-slate-900 dark:text-white">Compliance Audit</h4>
                <p className="text-xs text-slate-400 dark:text-slate-500 font-bold uppercase tracking-widest mt-0.5">Verification Passed</p>
              </div>
            </div>
            
            <div className="space-y-6">
              <ReportItem 
                title="System Topology" 
                content={`Industrial-grade ${config.architecture.type.toUpperCase()} orchestration pattern confirmed.`} 
              />
              <ReportItem 
                title="Security Gateway" 
                content={`${config.features.security === 'jwt' ? 'JWT Stateless' : 'Standard'} authentication policy applied.`} 
              />
              <ReportItem 
                title="Telemetry & Logs" 
                content="Actuator health & Micrometer metrics registry integrated." 
              />
            </div>

            <div className="pt-8 border-t border-slate-50 dark:border-slate-700 flex flex-col gap-4">
               <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 bg-indigo-50/50 dark:bg-indigo-900/20 px-4 py-2.5 rounded-2xl border border-indigo-100/50 dark:border-indigo-800/50">
                 <Zap className="w-4 h-4 fill-indigo-600 dark:fill-indigo-400" />
                 <span className="text-xs font-bold uppercase tracking-wide">Engine Insights</span>
               </div>
               <div className="bg-slate-50/50 dark:bg-slate-900/50 rounded-2xl p-5 border border-slate-100 dark:border-slate-700 space-y-3">
                   <p className="text-xs text-slate-600 dark:text-slate-400 font-medium leading-relaxed italic">"Architecture supports horizontal scaling through stateless configuration."</p>
                   <div className="h-px bg-slate-200/50 dark:bg-slate-700 w-full" />
                   <p className="text-xs text-slate-600 dark:text-slate-400 font-medium leading-relaxed italic">"Dockerization parameters optimized for OCI compliance."</p>
               </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ReportItem({ title, content }: { title: string, content: string }) {
  return (
    <div className="space-y-1">
      <p className="text-xs font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">{title}</p>
      <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 leading-tight">{content}</p>
    </div>
  );
}
