import { describe, expect, it } from 'vitest';
import { mulberry32 as reactionMulberry, nextRandom as reactionNext } from '../../src/minigames/reaction/random';
import { mulberry32, nextRandom, shuffle } from '../../src/minigames/shared/random';

const ITEMS = ['a', 'b', 'c', 'd', 'e', 'f'] as const;

describe('shared/random: shuffle', () => {
  it('gleicher Startwert → gleiche Reihenfolge', () => {
    expect(shuffle(7, ITEMS).items).toEqual(shuffle(7, ITEMS).items);
  });

  it('jede Eingabe genau einmal, Eingabe bleibt unverändert', () => {
    const input = [...ITEMS];
    for (let seed = 0; seed < 50; seed += 1) {
      const { items } = shuffle(seed, input);
      expect([...items].sort()).toEqual([...ITEMS]);
    }
    expect(input).toEqual([...ITEMS]);
  });

  it('mindestens zwei verschiedene Reihenfolgen über die Startwerte 1 bis 20', () => {
    const orders = new Set<string>();
    for (let seed = 1; seed <= 20; seed += 1) orders.add(shuffle(seed, ITEMS).items.join(','));
    expect(orders.size).toBeGreaterThanOrEqual(2);
  });

  it('leere und einelementige Listen', () => {
    expect(shuffle(3, []).items).toEqual([]);
    expect(shuffle(3, ['x']).items).toEqual(['x']);
  });
});

describe('shared/random ist dieselbe Folge wie bisher im Wocheneinkauf', () => {
  it('reaction/random reicht nur weiter', () => {
    expect(reactionNext).toBe(nextRandom);
    expect(reactionMulberry).toBe(mulberry32);
  });
});
