import { describe, expect, it } from 'vitest';
import { formatClock as reactionFormatClock } from '../../src/minigames/reaction/rules';
import { formatClock } from '../../src/minigames/shared/clock';
import { breakAtHyphens } from '../../src/minigames/shared/text';

describe('shared/text: breakAtHyphens', () => {
  it('„Sonnenblumen-Lecithin“ → „Sonnenblumen-“ / „Lecithin“', () => {
    expect(breakAtHyphens('Sonnenblumen-Lecithin').split('\n')).toEqual(['Sonnenblumen-', 'Lecithin']);
  });

  it('Namen ohne Bindestrich bleiben unverändert', () => {
    expect(breakAtHyphens('Kakaobutter')).toBe('Kakaobutter');
    expect(breakAtHyphens('Rote Bete')).toBe('Rote Bete');
  });
});

describe('shared/clock: formatClock', () => {
  it('m:ss', () => {
    expect(formatClock(75)).toBe('1:15');
    expect(formatClock(65)).toBe('1:05');
    expect(formatClock(0)).toBe('0:00');
  });

  it('der Wocheneinkauf nutzt dieselbe Funktion', () => {
    expect(reactionFormatClock).toBe(formatClock);
  });
});
