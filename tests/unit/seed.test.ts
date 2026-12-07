import { describe, expect, it } from 'vitest';
import { mulberry32, nextRandom } from '../../src/minigames/reaction/random';
import { MAX_SEED, nextSeed, readSeed } from '../../src/seed';

describe('readSeed: Startwert aus der Adresse', () => {
  it('seed=7 ergibt 7, auch neben anderen Parametern', () => {
    expect(readSeed('?seed=7')).toBe(7);
    expect(readSeed('?vorschau&seed=7')).toBe(7);
    expect(readSeed('?seed=0')).toBe(0);
    expect(readSeed('?seed=4294967295')).toBe(MAX_SEED);
  });

  it.each(['?seed=abc', '?seed=-1', '?seed=4294967296', '?seed=1.5', '?seed=', '?seed= 7', '', '?vorschau'])(
    '%s ergibt null',
    (search) => {
      expect(readSeed(search)).toBeNull();
    },
  );
});

describe('nextSeed: zufälliger Startwert', () => {
  it('liefert ganze Zahlen von 0 bis 4294967295', () => {
    for (let i = 0; i < 200; i++) {
      const seed = nextSeed();
      expect(Number.isInteger(seed)).toBe(true);
      expect(seed).toBeGreaterThanOrEqual(0);
      expect(seed).toBeLessThanOrEqual(MAX_SEED);
    }
  });
});

describe('random: mulberry32', () => {
  it('gleicher Startwert, gleiche Folge in [0, 1)', () => {
    const a = mulberry32(7);
    const b = mulberry32(7);
    const first = Array.from({ length: 500 }, () => a());
    expect(Array.from({ length: 500 }, () => b())).toEqual(first);
    for (const value of first) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it('anderer Startwert, andere Folge; nextRandom ist rein', () => {
    expect(mulberry32(8)()).not.toBe(mulberry32(7)());
    expect(nextRandom(123)).toEqual(nextRandom(123));
    expect(nextRandom(MAX_SEED).value).toBeLessThan(1);
  });
});
