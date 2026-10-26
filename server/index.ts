import dotenv from 'dotenv';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app';
import { loadConfig } from './config';
import { cleanupWorkspace } from './workspace';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: [path.join(repoRoot, '.env.local'), path.join(repoRoot, '.env')], quiet: true });

const cfg = loadConfig();
const { app, jobs } = createApp({ cfg });

async function cleanup() {
  const removed = await cleanupWorkspace(cfg.workspace, cfg.workspaceTtlMs);
  jobs.prune(cfg.workspaceTtlMs);
  if (removed.length) console.info(`[factory] limpieza: ${removed.length} workspace(s) de más de 24 h borrados`);
}

await fs.mkdir(cfg.workspace, { recursive: true });
await cleanup();
const timer = setInterval(() => { cleanup().catch(err => console.error('[factory] limpieza', err)); }, cfg.cleanupIntervalMs);
timer.unref();

const server = app.listen(cfg.port, cfg.host, () => {
  console.info(`[factory] BFF en http://${cfg.host}:${cfg.port}/factory`);
  console.info(`[factory] workspace: ${cfg.workspace}`);
  console.info(`[factory] generator=${cfg.generatorUrl} relations=${cfg.relationsUrl} checker=${cfg.checkerUrl} reviewer=${cfg.reviewerUrl} (clave ${cfg.reviewerApiKey ? 'configurada' : 'NO configurada'})`);
});

function shutdown() {
  clearInterval(timer);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 3000).unref();
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
