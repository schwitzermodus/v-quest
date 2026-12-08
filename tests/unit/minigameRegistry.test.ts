import { describe, expect, it, vi } from 'vitest';

// Phaser braucht einen Browser; die Registry lädt die Minispiele, die Phaser erst beim Start nutzen.
vi.mock('phaser', () => ({ default: {} }));
import { MECHANICS } from '../../src/content';
import { getMinigame } from '../../src/minigames/registry';
import { hiddenObjectMinigame } from '../../src/minigames/hiddenObject';
import { reactionMinigame } from '../../src/minigames/reaction';

describe('Registry der Minispiele', () => {
  it('Registrierte Mechaniken: Reaktion & Geschick → Wocheneinkauf, Such- & Wimmelbild → Das Kleingedruckte', () => {
    const registered = MECHANICS.filter((mechanic) => getMinigame(mechanic) !== undefined);
    expect(registered).toEqual(['reaction', 'hidden-object']);
    expect(getMinigame('reaction')).toBe(reactionMinigame);
    expect(getMinigame('reaction')?.mechanic).toBe('reaction');
    expect(getMinigame('hidden-object')).toBe(hiddenObjectMinigame);
    expect(getMinigame('hidden-object')?.mechanic).toBe('hidden-object');
  });

  it.each(MECHANICS.filter((mechanic) => mechanic !== 'reaction' && mechanic !== 'hidden-object'))(
    'liefert für %s kein Minispiel',
    (mechanic) => {
      expect(getMinigame(mechanic)).toBeUndefined();
    },
  );

  it('liefert nie den Platzhalter', () => {
    for (const mechanic of MECHANICS) {
      const module = getMinigame(mechanic);
      if (module === undefined) continue;
      expect([reactionMinigame, hiddenObjectMinigame]).toContain(module);
    }
  });

  it('unbekannte Mechanik liefert nichts', () => {
    expect(getMinigame('toString' as never)).toBeUndefined();
  });
});
