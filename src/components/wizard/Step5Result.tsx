import React, { useState, useEffect } from 'react';
import { ProjectConfig } from '../../types';
import { generateJson, generateFolderTree, generateZip } from '../../lib/generator';
import { Button } from '../ui/Button';
import { Card, CardContent } from '../ui/Card';
import { Download, FileJson, FolderTree, Loader2 } from 'lucide-react';

type Props = {
  config: ProjectConfig;
};

export function Step5Result({ config }: Props) {
  const [activeTab, setActiveTab] = useState<'json' | 'tree'>('json');
  const [jsonOutput, setJsonOutput] = useState('');
  const [treeOutput, setTreeOutput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    setJsonOutput(generateJson(config));
    setTreeOutput(generateFolderTree(config));
  }, [config]);

  const downloadJson = () => {
    const blob = new Blob([jsonOutput], { type: 'application/json' });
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
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <h3 className="text-lg font-medium text-gray-900">Review & Export</h3>
        <div className="flex gap-3">
          <Button variant="outline" onClick={downloadJson} className="flex items-center gap-2">
            <FileJson className="w-4 h-4" /> Download JSON
          </Button>
          <Button onClick={downloadZip} disabled={isGenerating} className="flex items-center gap-2 min-w-[200px] justify-center">
            {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            {isGenerating ? 'Generating...' : 'Download Project (ZIP)'}
          </Button>
        </div>
      </div>

      <Card>
        <div className="flex border-b border-gray-200">
          <button 
            className={`px-4 py-3 text-sm font-medium flex items-center gap-2 ${activeTab === 'json' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
            onClick={() => setActiveTab('json')}
          >
            <FileJson className="w-4 h-4" /> Architecture JSON
          </button>
          <button 
            className={`px-4 py-3 text-sm font-medium flex items-center gap-2 ${activeTab === 'tree' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
            onClick={() => setActiveTab('tree')}
          >
            <FolderTree className="w-4 h-4" /> Folder Structure
          </button>
        </div>
        <CardContent className="p-0">
          <pre className="p-4 bg-gray-900 text-gray-100 overflow-x-auto text-sm font-mono rounded-b-xl max-h-[500px] overflow-y-auto">
            {activeTab === 'json' ? jsonOutput : treeOutput}
          </pre>
        </CardContent>
      </Card>
      
      <div className="bg-blue-50 text-blue-800 p-4 rounded-lg text-sm">
        <h4 className="font-semibold mb-1">Architecture Recommendations</h4>
        <ul className="list-disc pl-5 space-y-1">
          <li><strong>Separation of Concerns:</strong> Keep your controllers clean. Delegate business logic to services.</li>
          <li><strong>DTOs:</strong> Never expose your domain entities directly in REST controllers. Use MapStruct to map between Entities and DTOs.</li>
          <li><strong>Dependency Inversion:</strong> Depend on interfaces, not implementations (especially between layers).</li>
          {config.architecture.type === 'hexagonal' && (
            <li><strong>Hexagonal:</strong> Ensure your domain model has no dependencies on Spring or infrastructure frameworks.</li>
          )}
        </ul>
      </div>
    </div>
  );
}
