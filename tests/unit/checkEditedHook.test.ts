import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('check-edited Hook', () => {
  it('endet ohne installierte Werkzeuge mit Exitcode 0', () => {
    const dir = mkdtempSync(join(tmpdir(), 'vq-hook-'));
    try {
      mkdirSync(join(dir, 'src'));
      const file = join(dir, 'src', 'a.ts');
      writeFileSync(file, 'export const a = 1;\n');
      const script = resolve(process.cwd(), '.claude/hooks/check-edited.mjs');
      const out = execFileSync(process.execPath, [script], {
        input: JSON.stringify({ cwd: dir, tool_input: { file_path: file } }),
        stdio: ['pipe', 'pipe', 'pipe'],
      });
      expect(out.toString()).toBe('');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
