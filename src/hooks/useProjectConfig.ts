import { useState, useEffect, useCallback } from 'react';
import { ProjectConfig, defaultProjectConfig } from '../types';

export interface LogEntry {
  id: string;
  message: string;
  timestamp: string;
  type: 'info' | 'success' | 'warning' | 'cpu';
}

const STORAGE_KEY = 'spring_architect_config';

export function useProjectConfig() {
  const [config, setConfig] = useState<ProjectConfig>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return defaultProjectConfig;
      }
    }
    return defaultProjectConfig;
  });

  const [logs, setLogs] = useState<LogEntry[]>([]);

  const addLog = useCallback((message: string, type: LogEntry['type'] = 'info') => {
    const timestamp = new Date().toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setLogs(prev => [...prev.slice(-49), { id: Date.now().toString(), message, timestamp, type }]);
  }, []);

  // Persist config to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  }, [config]);

  // Initial log
  useEffect(() => {
    addLog('System initialized. Ready for domain mapping.', 'success');
  }, [addLog]);

  const updateConfig = useCallback((updater: (prev: ProjectConfig) => ProjectConfig) => {
    setConfig(prev => {
      const next = updater(prev);
      if (next.project.name !== prev.project.name) addLog(`Namespace update: ${next.project.name}`);
      if (next.entities.length > prev.entities.length) addLog(`Schema expansion: Entity ${next.entities[next.entities.length - 1].name} registered.`, 'success');
      if (next.architecture.type !== prev.architecture.type) addLog(`Pattern shift: ${next.architecture.type.toUpperCase()} architecture applied.`, 'cpu');
      return next;
    });
  }, [addLog]);

  const resetConfig = useCallback(() => {
    setConfig(defaultProjectConfig);
    addLog('User initiated system wipe. Defaults restored.', 'warning');
  }, [addLog]);

  const importConfig = useCallback((jsonString: string): boolean => {
    try {
      const importedConfig = JSON.parse(jsonString);
      if (importedConfig.project && importedConfig.entities && importedConfig.architecture) {
        setConfig(importedConfig as ProjectConfig);
        addLog('Blueprint successfully loaded from local filesystem.', 'success');
        return true;
      } else {
        addLog('Invalid blueprint format.', 'warning');
        return false;
      }
    } catch {
      addLog('Blueprint parse failure.', 'warning');
      return false;
    }
  }, [addLog]);

  return {
    config,
    updateConfig,
    resetConfig,
    importConfig,
    logs,
    addLog,
  };
}
