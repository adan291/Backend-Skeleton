import { useCallback, useEffect, useRef, useState } from 'react';
import type { JobState } from '../../shared/factory-types';
import { createJob, getJob } from '../lib/factoryApi';
import { FactoryError } from '../lib/services';
import type { ProjectConfig } from '../types';

const POLL_MS = 1500;
const MAX_POLL_ERRORS = 5;

/**
 * Crea un job en el BFF y hace polling de su estado hasta que termina.
 * El polling se cancela al desmontar el componente o al lanzar otro job.
 */
export function useFactoryJob() {
  const [job, setJob] = useState<JobState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const controllerRef = useRef<AbortController | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stop = useCallback(() => {
    controllerRef.current?.abort();
    controllerRef.current = null;
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
  }, []);

  useEffect(() => stop, [stop]);

  const start = useCallback(async (config: ProjectConfig, steps: { checker: boolean; review: boolean }) => {
    stop();
    const controller = new AbortController();
    controllerRef.current = controller;
    setJob(null);
    setError(null);
    setIsStarting(true);
    let jobId: string;
    try {
      jobId = (await createJob(config, steps, controller.signal)).jobId;
    } catch (e) {
      if (!controller.signal.aborted) setError(e instanceof FactoryError ? e.message : 'No se pudo crear el job');
      return;
    } finally {
      if (!controller.signal.aborted) setIsStarting(false);
    }

    let pollErrors = 0;
    const poll = async () => {
      if (controller.signal.aborted) return;
      try {
        const state = await getJob(jobId, controller.signal);
        if (controller.signal.aborted) return;
        pollErrors = 0;
        setJob(state);
        if (state.status === 'done' || state.status === 'failed') return;
      } catch (e) {
        if (controller.signal.aborted) return;
        pollErrors++;
        if (e instanceof FactoryError && e.status === 404) {
          setError('El BFF ya no conoce este job (¿se reinició?)');
          return;
        }
        if (pollErrors >= MAX_POLL_ERRORS) {
          setError(e instanceof FactoryError ? e.message : 'Se perdió la conexión con el BFF');
          return;
        }
      }
      timerRef.current = setTimeout(poll, POLL_MS);
    };
    await poll();
  }, [stop]);

  const isRunning = isStarting || (!!job && (job.status === 'queued' || job.status === 'running') && !error);

  return { job, error, isRunning, start, cancel: stop };
}
