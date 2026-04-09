import React from 'react';
import { ProjectConfig } from '../../types';
import { Card, CardContent } from '../ui/Card';
import { Checkbox } from '../ui/Checkbox';
import { Select } from '../ui/Select';

type Props = {
  config: ProjectConfig;
  updateConfig: (updater: (prev: ProjectConfig) => ProjectConfig) => void;
};

export function Step4Features({ config, updateConfig }: Props) {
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
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <h3 className="text-lg font-medium text-gray-900 mb-4">Additional Features</h3>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardContent className="p-5 space-y-4">
            <h4 className="font-medium text-gray-900 border-b pb-2">API & Data</h4>
            <Checkbox 
              id="feat-pagination" 
              label="Pagination (Spring Data Pageable)" 
              checked={config.features.pagination}
              onChange={() => toggleFeature('pagination')}
            />
            <Checkbox 
              id="feat-filters" 
              label="Dynamic Filters (Specifications/QueryDSL)" 
              checked={config.features.dynamicFilters}
              onChange={() => toggleFeature('dynamicFilters')}
            />
            <Checkbox 
              id="feat-swagger" 
              label="Swagger / OpenAPI Documentation" 
              checked={config.features.swagger}
              onChange={() => toggleFeature('swagger')}
            />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 space-y-4">
            <h4 className="font-medium text-gray-900 border-b pb-2">Core & Cross-cutting</h4>
            <Checkbox 
              id="feat-exception" 
              label="Global Exception Handler (@ControllerAdvice)" 
              checked={config.features.globalExceptionHandler}
              onChange={() => toggleFeature('globalExceptionHandler')}
            />
            <Checkbox 
              id="feat-logging" 
              label="AOP Logging (Request/Response)" 
              checked={config.features.logging}
              onChange={() => toggleFeature('logging')}
            />
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardContent className="p-5 space-y-4">
            <h4 className="font-medium text-gray-900 border-b pb-2">Security</h4>
            <Select 
              value={config.features.security}
              onChange={e => handleSelectChange('security', e.target.value)}
              options={[
                { value: 'none', label: 'None' },
                { value: 'jwt', label: 'JWT (Stateless)' },
                { value: 'oauth2', label: 'OAuth2 Resource Server' },
                { value: 'session', label: 'Session based (Stateful)' }
              ]}
            />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 space-y-4">
            <h4 className="font-medium text-gray-900 border-b pb-2">Testing</h4>
            <Select 
              value={config.features.tests}
              onChange={e => handleSelectChange('tests', e.target.value)}
              options={[
                { value: 'none', label: 'None' },
                { value: 'unit', label: 'Unit Tests (JUnit + Mockito)' },
                { value: 'integration', label: 'Integration Tests (Testcontainers)' },
                { value: 'both', label: 'Both (Unit + Integration)' }
              ]}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
