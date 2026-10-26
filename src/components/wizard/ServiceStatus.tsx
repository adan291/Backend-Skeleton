import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshCcw } from 'lucide-react';
import type { FactoryHealth, ServiceName } from '../../../shared/factory-types';
import { getHealth } from '../../lib/factoryApi';
import { FactoryError } from '../../lib/services';

const LABELS: Record<ServiceName, string> = {
  generator: 'Generador',
  relations: 'Relaciones',
  checker: 'Project Checker',
  reviewer: 'Revisión IA',
};

/** Indicador discreto del estado de los servicios (GET /factory/health). */
export function ServiceStatus() {
  const [health, setHealth] = useState<FactoryHealth | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const controllerRef = useRef<AbortController | null>(null);

  const refresh = useCallback(async () => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setLoading(true);
    try {
      const h = await getHealth(controller.signal);
      if (!controller.signal.aborted) {
        setHealth(h);
        setError(null);
      }
    } catch (e) {
      if (!controller.signal.aborted) {
        setHealth(null);
        setError(e instanceof FactoryError ? e.message : 'BFF no disponible');
      }
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    return () => controllerRef.current?.abort();
  }, [refresh]);

  return (
    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400" aria-live="polite">
      <span className="font-semibold">Servicios:</span>
      {error ? (
        <span className="text-red-600 dark:text-red-400">{error}</span>
      ) : health ? (
        (Object.keys(LABELS) as ServiceName[]).map(name => {
          const s = health[name];
          const up = s.status === 'up';
          return (
            <span
              key={name}
              title={s.detail ?? (up ? `${s.latencyMs ?? '?'} ms` : 'caído')}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700"
            >
              <span className={`w-1.5 h-1.5 rounded-full ${up ? 'bg-green-500' : 'bg-red-500'}`} aria-hidden="true" />
              {LABELS[name]} <span className="sr-only">{up ? 'disponible' : 'no disponible'}</span>
            </span>
          );
        })
      ) : (
        <span>comprobando…</span>
      )}
      <button
        type="button"
        onClick={refresh}
        disabled={loading}
        className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"
        aria-label="Volver a comprobar servicios"
        title="Volver a comprobar"
      >
        <RefreshCcw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
      </button>
    </div>
  );
}
