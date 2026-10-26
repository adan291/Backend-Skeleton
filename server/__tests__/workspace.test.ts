import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { summarizeCheckerLog } from '../steps/checker';
import { cleanupWorkspace, resolveInside, UnsafePathError, writeFiles } from '../workspace';

describe('resolveInside', () => {
  const base = path.resolve(os.tmpdir(), 'job');

  it('acepta rutas relativas normales', () => {
    expect(resolveInside(base, 'src/main/java/A.java')).toBe(path.join(base, 'src', 'main', 'java', 'A.java'));
    expect(resolveInside(base, './pom.xml')).toBe(path.join(base, 'pom.xml'));
  });

  it.each(['../x', 'a/../../x', '..\\x', '/etc/passwd', '\\\\server\\share\\x', 'C:/Windows/x', 'C:x', '', '.', 'a\u0000b'])(
    'rechaza %j', p => {
      expect(() => resolveInside(base, p)).toThrow(UnsafePathError);
    },
  );
});

describe('writeFiles', () => {
  it('no escribe nada si alguna ruta es insegura', async () => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), 'ws-'));
    const job = path.join(root, 'job');
    await expect(writeFiles(job, [{ path: 'a.txt', content: 'a' }, { path: '../x', content: 'x' }])).rejects.toThrow(UnsafePathError);
    await expect(fs.access(path.join(job, 'a.txt'))).rejects.toThrow();
    await expect(fs.access(path.join(root, 'x'))).rejects.toThrow();
  });
});

describe('cleanupWorkspace', () => {
  it('borra solo directorios de job (UUID) más antiguos que el TTL', async () => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), 'ws-'));
    const oldId = '11111111-1111-1111-1111-111111111111';
    const newId = '22222222-2222-2222-2222-222222222222';
    await fs.mkdir(path.join(root, oldId));
    await fs.mkdir(path.join(root, newId));
    await fs.mkdir(path.join(root, 'otra-cosa'));
    const old = new Date(Date.now() - 25 * 3600_000);
    await fs.utimes(path.join(root, oldId), old, old);
    await fs.utimes(path.join(root, 'otra-cosa'), old, old);
    const removed = await cleanupWorkspace(root, 24 * 3600_000);
    expect(removed).toEqual([oldId]);
    expect((await fs.readdir(root)).sort()).toEqual([newId, 'otra-cosa'].sort());
  });
});

describe('summarizeCheckerLog', () => {
  it('cuenta checks, errores y avisos y quita ANSI', () => {
    const log =
      '<!--CHECK_START:utf8-->\n\x1b[1;33m[!] a.txt: cp1252 (80%)\x1b[0m\n\x1b[0;31m[ERROR] no se pudo leer b.bin\x1b[0m\n<!--CHECK_END:utf8:done-->\n' +
      '<!--CHECK_START:owasp-->\n\x1b[0;31m[owasp] Error de validación: falta CLI\x1b[0m\n<!--CHECK_END:owasp:error-->\n' +
      '\x1b[0;31m[Motor]   - owasp: falta CLI\x1b[0m\n';
    const s = summarizeCheckerLog(log, 1234);
    expect(s.checks).toEqual([{ name: 'utf8', status: 'done' }, { name: 'owasp', status: 'error' }]);
    expect(s.errors).toBe(2);
    expect(s.warnings).toBe(1);
    expect(s.durationMs).toBe(1234);
    expect(s.excerpt).toContain('[!] a.txt');
    expect(s.excerpt).not.toMatch(/\x1b|<!--/);
  });
});
