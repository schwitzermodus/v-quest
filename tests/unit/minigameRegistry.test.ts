import { describe, expect, it, vi } from 'vitest';

// Phaser braucht einen Browser; die Registry lädt das Reaktionsspiel, das Phaser erst beim Start nutzt.
vi.mock('phaser', () => ({ default: {} }));
import { MECHANICS } from '../../src/content';
import { getMinigame } from '../../src/minigames/registry';
import { reactionMinigame } from '../../src/minigames/reaction';

describe('Registry der Minispiele', () => {
  it('Registrierte Mechaniken: nur Reaktion & Geschick liefert ein Minispiel, den Wocheneinkauf', () => {
    const registered = MECHANICS.filter((mechanic) => getMinigame(mechanic) !== undefined);
    expect(registered).toEqual(['reaction']);
    expect(getMinigame('reaction')).toBe(reactionMinigame);
    expect(getMinigame('reaction')?.mechanic).toBe('reaction');
  });

  it.each(MECHANICS.filter((mechanic) => mechanic !== 'reaction'))('liefert für %s kein Minispiel', (mechanic) => {
    expect(getMinigame(mechanic)).toBeUndefined();
  });

  it('liefert nie den Platzhalter', () => {
    for (const mechanic of MECHANICS) {
      const module = getMinigame(mechanic);
      if (module === undefined) continue;
      expect(module).toBe(reactionMinigame);
    }
  });

  it('unbekannte Mechanik liefert nichts', () => {
    expect(getMinigame('toString' as never)).toBeUndefined();
  });
});
