// Leitfaden docs/stil.md und Tokens in src/config.ts stimmen überein (Spec visual-style).
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { PALETTE, STYLE } from '../../src/config';

const guide = readFileSync(fileURLToPath(new URL('../../docs/stil.md', import.meta.url)), 'utf8');

/** Zeilen der Token-Tabelle: | `SCHLÜSSEL` | `WERT` | */
function tokenRows(markdown: string): Array<{ key: string; value: string }> {
  const section = markdown.split(/^## Tokens$/m)[1]?.split(/^## /m)[0] ?? '';
  return [...section.matchAll(/^\|\s*`([^`]+)`\s*\|\s*`([^`]+)`\s*\|$/gm)].map((match) => ({
    key: match[1] ?? '',
    value: match[2] ?? '',
  }));
}

function lookup(path: string): unknown {
  const [root, ...rest] = path.split('.');
  const start: unknown = root === 'PALETTE' ? PALETTE : root === 'STYLE' ? STYLE : undefined;
  return rest.reduce<unknown>((value, part) => (typeof value === 'object' && value !== null ? (value as Record<string, unknown>)[part] : undefined), start);
}

function hex(value: unknown): string {
  if (typeof value === 'number') return `#${value.toString(16).padStart(6, '0')}`.toUpperCase();
  return String(value).toUpperCase();
}

/** Alle Blätter eines Token-Objekts als Pfad. */
function leaves(prefix: string, value: unknown): string[] {
  if (typeof value !== 'object' || value === null) return [prefix];
  return Object.entries(value).flatMap(([key, child]) => leaves(`${prefix}.${key}`, child));
}

describe('Stilleitfaden', () => {
  const rows = tokenRows(guide);

  it('nennt Kontur, Grundfarben, fünf Figurenfarben und beide Schriften', () => {
    for (const needle of ['#111111', '#FFE97A', '#CFEAF4', '#FFFFFF', '#F4EFDF', '#E4572E', '#F2A541', '#2E86AB', '#A23B72', '#3BB273', 'Lilita One', 'Nunito']) {
      expect(guide, needle).toContain(needle);
    }
  });

  it('hat eine Token-Tabelle, deren Werte mit src/config.ts übereinstimmen', () => {
    expect(rows.length).toBeGreaterThan(20);
    for (const { key, value } of rows) {
      const actual = lookup(key);
      expect(actual, `Token ${key} fehlt in src/config.ts`).toBeDefined();
      if (value.startsWith('#')) expect(hex(actual), key).toBe(value.toUpperCase());
      else expect(actual, key).toBe(Number(value));
    }
  });

  it('führt jede Farbe und jedes Maß aus PALETTE und STYLE in der Tabelle', () => {
    const documented = new Set(rows.map((row) => row.key));
    const expected = [...leaves('PALETTE', PALETTE), ...leaves('STYLE', STYLE)].filter((path) => path !== 'PALETTE.whiteText');
    for (const path of expected) expect(documented.has(path), `${path} fehlt in docs/stil.md`).toBe(true);
  });

  it('nutzt die Werte des Entwurfs in Spielpixeln: Kontur 6, Schatten 8/12, Ecken 24–30, Raster 22', () => {
    expect(STYLE.outline).toBe(6);
    expect([STYLE.shadow, STYLE.shadowHighlight]).toEqual([8, 12]);
    expect(STYLE.radius).toBeGreaterThanOrEqual(24);
    expect(STYLE.radiusLarge).toBeLessThanOrEqual(30);
    expect(STYLE.grid).toBe(22);
  });
});
