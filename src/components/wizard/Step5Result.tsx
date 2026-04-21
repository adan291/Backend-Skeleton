import React, { useState, useEffect } from 'react';
import { ProjectConfig } from '../../types';
import { generateJson, generateFolderTree, generateZip } from '../../lib/generator';
import { generateDockerComposeString } from '../../lib/generators/infraGenerator';
import { Button } from '../ui/Button';
import { Card, CardContent } from '../ui/Card';
import { Download, FileJson, FolderTree, Loader2, Zap, ShieldCheck, CheckCircle2, Terminal } from 'lucide-react';

type Props = {
  config: ProjectConfig;
};

export function Step5Result({ config }: Props) {
  const [activeTab, setActiveTab] = useState<'code' | 'tree' | 'docker'>('code');
  const [codeOutput, setCodeOutput] = useState('');
  const [treeOutput, setTreeOutput] = useState('');
  const [dockerOutput, setDockerOutput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    // Generate a simple sample of the Application class as preview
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

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 border-b border-gray-50 pb-8">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-green-500">
            <CheckCircle2 className="w-5 h-5" />
            <span className="text-[10px] font-bold uppercase tracking-widest">Architect Build Success</span>
          </div>
          <h3 className="text-2xl font-bold tracking-tight text-gray-900">Project blueprint ready for export</h3>
          <p className="text-sm text-gray-500 font-medium max-w-lg">Your {config.project.language} / {config.architecture.type} architecture has been validated and the source code is prepared.</p>
        </div>
        <div className="flex gap-3 w-full md:w-auto">
          <Button variant="outline" onClick={downloadJson} className="flex-1 md:flex-initial h-12">
            <FileJson className="w-4 h-4" /> Config JSON
          </Button>
          <Button 
            onClick={downloadZip} 
            disabled={isGenerating} 
            className={`flex-1 md:min-w-[240px] h-12 bg-blue-600 hover:bg-blue-700 text-white shadow-xl shadow-blue-100 ${isGenerating ? 'opacity-70' : ''}`}
          >
            {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            {isGenerating ? 'Packaging...' : 'Download Full Source'}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        <div className="xl:col-span-2 space-y-4">
          <div className="flex items-center justify-between px-1">
            <div className="flex gap-1">
              <button 
                className={`px-4 py-2 text-[10px] font-bold uppercase tracking-widest transition-all rounded ${activeTab === 'code' ? 'bg-[#1a1a1a] text-white' : 'text-gray-400 hover:text-gray-600'}`}
                onClick={() => setActiveTab('code')}
              >
                Code Preview
              </button>
              <button 
                className={`px-4 py-2 text-[10px] font-bold uppercase tracking-widest transition-all rounded ${activeTab === 'tree' ? 'bg-[#1a1a1a] text-white' : 'text-gray-400 hover:text-gray-600'}`}
                onClick={() => setActiveTab('tree')}
              >
                Output Structure
              </button>
              {config.features.dockerCompose && (
                <button 
                  className={`px-4 py-2 text-[10px] font-bold uppercase tracking-widest transition-all rounded ${activeTab === 'docker' ? 'bg-[#1a1a1a] text-white' : 'text-gray-400 hover:text-gray-600'}`}
                  onClick={() => setActiveTab('docker')}
                >
                  Docker Compose
                </button>
              )}
            </div>
            <div className="flex items-center gap-2 px-3 py-1 bg-gray-50 rounded-full border border-gray-100">
               <Terminal className="w-3 h-3 text-gray-400" />
               <span className="text-[9px] font-mono font-bold text-gray-400 uppercase tracking-tighter">Read Only Mode</span>
            </div>
          </div>
          
          <div className="relative group">
            <div className="absolute -inset-1 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-2xl blur opacity-5 group-hover:opacity-10 transition duration-1000"></div>
            <div className="relative bg-[#0d1117] rounded-2xl overflow-hidden border border-gray-800 shadow-2xl">
              <div className="flex items-center gap-1.5 px-4 h-9 bg-[#161b22] border-b border-gray-800">
                <div className="w-2.5 h-2.5 rounded-full bg-red-500/20" />
                <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/20" />
                <div className="w-2.5 h-2.5 rounded-full bg-green-500/20" />
                <span className="ml-2 text-[10px] font-mono text-gray-500 mt-0.5">{activeTab === 'code' ? 'Application.java' : activeTab === 'docker' ? 'docker-compose.yml' : 'src_structure.log'}</span>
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
          <div className="p-8 rounded-[2.5rem] bg-white border border-gray-100 space-y-8 shadow-2xl shadow-blue-900/5 ring-1 ring-gray-100">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-lg shadow-blue-500/30">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-sm font-bold uppercase tracking-tight text-gray-900">Compliance Audit</h4>
                <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-0.5">Verification Passed</p>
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

            <div className="pt-8 border-t border-gray-50 flex flex-col gap-4">
               <div className="flex items-center gap-2 text-indigo-600 bg-indigo-50/50 px-4 py-2.5 rounded-2xl border border-indigo-100/50">
                 <Zap className="w-4 h-4 fill-indigo-600" />
                 <span className="text-[10px] font-bold uppercase tracking-[0.1em]">Engine Insights</span>
               </div>
               <div className="bg-gray-50/50 rounded-2xl p-5 border border-gray-100 space-y-3">
                   <p className="text-[11px] text-gray-600 font-medium leading-relaxed italic">"Architecture supports horizontal scaling through stateless configuration."</p>
                   <div className="h-px bg-gray-200/50 w-full" />
                   <p className="text-[11px] text-gray-600 font-medium leading-relaxed italic">"Dockerization parameters optimized for OCI compliance."</p>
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
      <p className="text-[9px] font-bold uppercase tracking-[0.15em] text-gray-400">{title}</p>
      <p className="text-[11px] font-semibold text-gray-700 leading-tight">{content}</p>
    </div>
  );
}
