import React from 'react';
import { ProjectConfig } from '../../types';
import { Card, CardContent } from '../ui/Card';
import { Layers, Hexagon, Box } from 'lucide-react';

type Props = {
  config: ProjectConfig;
  updateConfig: (updater: (prev: ProjectConfig) => ProjectConfig) => void;
};

export function Step2Architecture({ config, updateConfig }: Props) {
  const handleArchChange = (type: ProjectConfig['architecture']['type']) => {
    updateConfig(prev => ({
      ...prev,
      architecture: { ...prev.architecture, type }
    }));
  };

  const handleOrgChange = (org: ProjectConfig['architecture']['packageOrganization']) => {
    updateConfig(prev => ({
      ...prev,
      architecture: { ...prev.architecture, packageOrganization: org }
    }));
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h3 className="text-lg font-medium text-gray-900 mb-4">Select Architecture Pattern</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <ArchitectureOption 
            title="MVC (Model-View-Controller)" 
            description="Standard Spring Boot MVC pattern. Controller, Service, Repository layers."
            icon={<Layers className="w-6 h-6" />}
            selected={config.architecture.type === 'mvc'}
            onClick={() => handleArchChange('mvc')}
          />
          <ArchitectureOption 
            title="Monolithic" 
            description="Traditional layered architecture. Good for small to medium projects."
            icon={<Layers className="w-6 h-6" />}
            selected={config.architecture.type === 'monolithic'}
            onClick={() => handleArchChange('monolithic')}
          />
          <ArchitectureOption 
            title="Hexagonal" 
            description="Ports and Adapters. Isolates core logic from outside concerns."
            icon={<Hexagon className="w-6 h-6" />}
            selected={config.architecture.type === 'hexagonal'}
            onClick={() => handleArchChange('hexagonal')}
          />
          <ArchitectureOption 
            title="Clean Architecture" 
            description="Use cases, entities, and strict dependency rules."
            icon={<Box className="w-6 h-6" />}
            selected={config.architecture.type === 'clean'}
            onClick={() => handleArchChange('clean')}
          />
          <ArchitectureOption 
            title="Vertical Slice" 
            description="Organize code by feature instead of technical concerns. High cohesion."
            icon={<Box className="w-6 h-6" />}
            selected={config.architecture.type === 'vertical-slice'}
            onClick={() => handleArchChange('vertical-slice')}
          />
        </div>
      </div>

      <div>
        <h3 className="text-lg font-medium text-gray-900 mb-4">Package Organization</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card 
            className={`cursor-pointer transition-all ${config.architecture.packageOrganization === 'layered' ? 'ring-2 ring-blue-500 bg-blue-50/50' : 'hover:border-gray-300'}`}
            onClick={() => handleOrgChange('layered')}
          >
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-4 h-4 rounded-full border border-gray-300 flex items-center justify-center">
                {config.architecture.packageOrganization === 'layered' && <div className="w-2 h-2 rounded-full bg-blue-500" />}
              </div>
              <div>
                <div className="font-medium">By Layer</div>
                <div className="text-sm text-gray-500">com.example.controller, com.example.service...</div>
              </div>
            </CardContent>
          </Card>
          
          <Card 
            className={`cursor-pointer transition-all ${config.architecture.packageOrganization === 'feature' ? 'ring-2 ring-blue-500 bg-blue-50/50' : 'hover:border-gray-300'}`}
            onClick={() => handleOrgChange('feature')}
          >
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-4 h-4 rounded-full border border-gray-300 flex items-center justify-center">
                {config.architecture.packageOrganization === 'feature' && <div className="w-2 h-2 rounded-full bg-blue-500" />}
              </div>
              <div>
                <div className="font-medium">By Feature (Feature-first)</div>
                <div className="text-sm text-gray-500">com.example.user, com.example.order...</div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function ArchitectureOption({ title, description, icon, selected, onClick }: { title: string, description: string, icon: React.ReactNode, selected: boolean, onClick: () => void }) {
  return (
    <Card 
      className={`cursor-pointer transition-all ${selected ? 'ring-2 ring-blue-500 border-transparent shadow-md' : 'hover:border-gray-300 hover:shadow-sm'}`}
      onClick={onClick}
    >
      <CardContent className="p-5 flex flex-col items-center text-center gap-3">
        <div className={`p-3 rounded-full ${selected ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-600'}`}>
          {icon}
        </div>
        <div>
          <h4 className="font-semibold text-gray-900">{title}</h4>
          <p className="text-sm text-gray-500 mt-1">{description}</p>
        </div>
      </CardContent>
    </Card>
  );
}
