import fs from 'node:fs/promises';
import path from 'node:path';
import JSZip from 'jszip';

export const JOB_ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export class UnsafePathError extends Error {
  constructor(readonly filePath: string) {
    super(`Ruta no permitida en la respuesta del generador: ${JSON.stringify(filePath.slice(0, 200))}`);
    this.name = 'UnsafePathError';
  }
}

/**
 * Resuelve una ruta relativa del generador dentro de baseDir.
 * Rechaza rutas absolutas, con unidad, con '..', vacías o con caracteres de control,
 * y comprueba que la ruta final queda dentro de baseDir.
 */
export function resolveInside(baseDir: string, relPath: string): string {
  if (typeof relPath !== 'string' || relPath.length === 0 || relPath.length > 1024) throw new UnsafePathError(String(relPath));
  // eslint-disable-next-line no-control-regex
  if (/[\x00-\x1f]/.test(relPath)) throw new UnsafePathError(relPath);
  const normalized = relPath.replace(/\\/g, '/');
  if (normalized.startsWith('/') || /^[A-Za-z]:/.test(normalized)) throw new UnsafePathError(relPath);
  const segments = normalized.split('/');
  if (segments.some(s => s === '..')) throw new UnsafePathError(relPath);
  const base = path.resolve(baseDir);
  const resolved = path.resolve(base, ...segments.filter(s => s !== '' && s !== '.'));
  if (resolved === base || !resolved.startsWith(base + path.sep)) throw new UnsafePathError(relPath);
  return resolved;
}

export interface GeneratedFile {
  path: string;
  content: string;
}

/** Valida todas las rutas antes de escribir nada. */
export async function writeFiles(jobDir: string, files: GeneratedFile[]): Promise<number> {
  const targets = files.map(f => ({ target: resolveInside(jobDir, f.path), content: f.content }));
  await fs.mkdir(jobDir, { recursive: true });
  for (const { target, content } of targets) {
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, content, 'utf8');
  }
  return targets.length;
}

/** Lista ficheros (rutas relativas con '/') bajo dir, sin seguir enlaces simbólicos. */
export async function listFiles(dir: string): Promise<string[]> {
  const out: string[] = [];
  async function walk(current: string, rel: string) {
    const entries = await fs.readdir(current, { withFileTypes: true });
    for (const entry of entries) {
      const abs = path.join(current, entry.name);
      const relPath = rel ? `${rel}/${entry.name}` : entry.name;
      if (entry.isDirectory()) await walk(abs, relPath);
      else if (entry.isFile()) out.push(relPath);
    }
  }
  await walk(dir, '');
  return out.sort();
}

export async function buildZip(jobDir: string, rootName: string): Promise<Buffer> {
  const zip = new JSZip();
  const folder = zip.folder(rootName) ?? zip;
  for (const rel of await listFiles(jobDir)) {
    folder.file(rel, await fs.readFile(path.join(jobDir, ...rel.split('/'))));
  }
  return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
}

/** Borra directorios de jobs (nombre UUID) con más de ttlMs. Devuelve los borrados. */
export async function cleanupWorkspace(workspace: string, ttlMs: number, now = Date.now()): Promise<string[]> {
  let entries: import('node:fs').Dirent[];
  try {
    entries = await fs.readdir(workspace, { withFileTypes: true });
  } catch {
    return [];
  }
  const removed: string[] = [];
  for (const entry of entries) {
    if (!entry.isDirectory() || !JOB_ID_RE.test(entry.name)) continue;
    const dir = path.join(workspace, entry.name);
    try {
      const stat = await fs.stat(dir);
      if (now - stat.mtimeMs > ttlMs) {
        await fs.rm(dir, { recursive: true, force: true });
        removed.push(entry.name);
      }
    } catch {
      // Si no se puede borrar ahora, se reintentará en la próxima pasada.
    }
  }
  return removed;
}
