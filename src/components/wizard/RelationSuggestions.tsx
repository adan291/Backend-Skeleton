import React, { useEffect, useRef, useState } from 'react';
import { Check, Loader2, Sparkles, X } from 'lucide-react';
import type { RelationSuggestion } from '../../../shared/factory-types';
import { sendRelationFeedback, suggestRelations } from '../../lib/factoryApi';
import { FactoryError } from '../../lib/services';
import type { ProjectConfig, Relation } from '../../types';
import { Button } from '../ui/Button';

type Props = {
  config: ProjectConfig;
  updateConfig: (updater: (prev: ProjectConfig) => ProjectConfig) => void;
};

const ORIGIN_LABEL: Record<string, string> = {
  STRUCTURAL: 'estructural',
  SEMANTIC: 'semántico',
  ML: 'modelo ML',
  MEMORY: 'memoria',
  COMBINED: 'combinado',
};

const keyOf = (s: RelationSuggestion) => `${s.source}|${s.type}|${s.target}|${s.fieldName ?? ''}`;

/** Botón "Sugerir relaciones" y lista de sugerencias del servicio de relaciones (vía BFF). */
export function RelationSuggestions({ config, updateConfig }: Props) {
  const [suggestions, setSuggestions] = useState<RelationSuggestion[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [mlAvailable, setMlAvailable] = useState<boolean | null>(null);
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => () => controllerRef.current?.abort(), []);

  const entityNames = new Set(config.entities.map(e => e.name));

  const fetchSuggestions = async () => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      const res = await suggestRelations(config, controller.signal);
      if (controller.signal.aborted) return;
      setSuggestions(res.suggestions);
      setMlAvailable(res.mlAvailable);
    } catch (e) {
      if (controller.signal.aborted) return;
      setSuggestions(null);
      if (e instanceof FactoryError && e.status === 503) {
        setError('El servicio de relaciones no está disponible. Arranca la API de RelacionarClases (puerto 8090) y vuelve a intentarlo.');
      } else if (e instanceof FactoryError && e.status === 0) {
        setError(e.message);
      } else {
        setError(e instanceof Error ? e.message : 'No se pudieron obtener sugerencias');
      }
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  };

  const feedback = async (s: RelationSuggestion, decision: 'accepted' | 'rejected') => {
    try {
      await sendRelationFeedback({ source: s.source, target: s.target, type: s.type, decision });
    } catch {
      setNotice('No se pudo registrar la decisión en el servicio de relaciones (no afecta al modelo).');
    }
  };

  const remove = (s: RelationSuggestion) => setSuggestions(list => (list ? list.filter(x => keyOf(x) !== keyOf(s)) : list));

  const accept = (s: RelationSuggestion) => {
    const relation: Relation = { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, type: s.type, targetEntity: s.target };
    if (s.fieldName) relation.fieldName = s.fieldName;
    if (s.mappedBy) relation.mappedBy = s.mappedBy;
    if (s.bidirectional) relation.bidirectional = true;
    updateConfig(prev => ({
      ...prev,
      entities: prev.entities.map(e => (e.name === s.source ? { ...e, relations: [...e.relations, relation] } : e)),
    }));
    remove(s);
    void feedback(s, 'accepted');
  };

  const reject = (s: RelationSuggestion) => {
    remove(s);
    void feedback(s, 'rejected');
  };

  return (
    <div className="space-y-3">
      <Button
        variant="outline"
        onClick={fetchSuggestions}
        disabled={loading || config.entities.length < 2}
        className="h-10 px-4 rounded-xl"
        title={config.entities.length < 2 ? 'Hacen falta al menos dos entidades' : undefined}
      >
        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
        <span className="font-bold">Sugerir relaciones</span>
      </Button>

      {error && (
        <p role="alert" className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3">
          {error}
        </p>
      )}
      {notice && <p className="text-xs text-amber-600 dark:text-amber-400">{notice}</p>}

      {suggestions && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h5 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Sugerencias ({suggestions.length})
            </h5>
            <div className="flex items-center gap-3">
              {mlAvailable === false && <span className="text-[10px] text-slate-400">modelo ML no disponible</span>}
              <button type="button" onClick={() => setSuggestions(null)} className="text-slate-400 hover:text-slate-600" aria-label="Cerrar sugerencias">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          {suggestions.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">No hay sugerencias nuevas para este modelo.</p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-700">
              {suggestions.map(s => {
                const valid = entityNames.has(s.source) && entityNames.has(s.target);
                return (
                  <li key={keyOf(s)} className="py-2 flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs text-slate-700 dark:text-slate-300 font-mono break-all">
                      <span className="font-bold">{s.source}</span>
                      {s.fieldName ? `.${s.fieldName}` : ''} <span className="text-blue-600 dark:text-blue-400">{s.type}</span>{' '}
                      <span className="font-bold">{s.target}</span>
                      {s.mappedBy ? ` (mappedBy ${s.mappedBy})` : ''}
                      <span className="ml-2 text-slate-500 dark:text-slate-400 font-sans">
                        {Math.round(s.confidence * 100)}% · {ORIGIN_LABEL[s.origin] ?? s.origin}
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" onClick={() => accept(s)} disabled={!valid} className="h-8 px-3 bg-green-600 hover:bg-green-700 text-white"
                        title={valid ? undefined : 'La entidad origen o destino ya no existe'}>
                        <Check className="w-3.5 h-3.5" /> Aceptar
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => reject(s)} className="h-8 px-3">
                        <X className="w-3.5 h-3.5" /> Rechazar
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
