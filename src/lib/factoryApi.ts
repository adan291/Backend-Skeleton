import type { FactoryHealth, JobState, RelationFeedback, SuggestResponse } from '../../shared/factory-types';
import type { ProjectConfig } from '../types';
import { factoryFetch, factoryUrls } from './services';

export function getHealth(signal?: AbortSignal): Promise<FactoryHealth> {
  return factoryFetch<FactoryHealth>(factoryUrls.health(), { signal }, 10000);
}

export function suggestRelations(config: ProjectConfig, signal?: AbortSignal): Promise<SuggestResponse> {
  return factoryFetch<SuggestResponse>(factoryUrls.relationsSuggest(), {
    method: 'POST',
    body: JSON.stringify({ config }),
    signal,
  }, 60000);
}

export async function sendRelationFeedback(feedback: RelationFeedback): Promise<void> {
  await factoryFetch<unknown>(factoryUrls.relationsFeedback(), { method: 'POST', body: JSON.stringify(feedback) }, 15000);
}

export function createJob(
  config: ProjectConfig,
  steps: { checker: boolean; review: boolean },
  signal?: AbortSignal,
): Promise<{ jobId: string }> {
  return factoryFetch<{ jobId: string }>(factoryUrls.jobs(), {
    method: 'POST',
    body: JSON.stringify({ config, steps }),
    signal,
  });
}

export function getJob(jobId: string, signal?: AbortSignal): Promise<JobState> {
  return factoryFetch<JobState>(factoryUrls.job(jobId), { signal }, 15000);
}
