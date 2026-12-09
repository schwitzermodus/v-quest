import { describe, expect, it, vi } from 'vitest';

// Phaser braucht einen Browser; die Registry lädt die Minispiele, die Phaser erst beim Start nutzen.
vi.mock('phaser', () => ({ default: {} }));
import { MECHANICS } from '../../src/content';
import { getMinigame } from '../../src/minigames/registry';
import { dialogueMinigame } from '../../src/minigames/dialogue';
import { hiddenObjectMinigame } from '../../src/minigames/hiddenObject';
import { puzzleMinigame } from '../../src/minigames/puzzle';
import { reactionMinigame } from '../../src/minigames/reaction';

describe('Registry der Minispiele', () => {
  it('Registrierte Mechaniken: Reaktion & Geschick → Wocheneinkauf, Such- & Wimmelbild → Das Kleingedruckte, Puzzle & Kombinieren → Kuchen ohne Ei, Dialog-Duell → Sonntagsessen', () => {
    const registered = MECHANICS.filter((mechanic) => getMinigame(mechanic) !== undefined);
    expect(registered).toEqual(['reaction', 'hidden-object', 'puzzle', 'dialogue']);
    expect(getMinigame('reaction')).toBe(reactionMinigame);
    expect(getMinigame('reaction')?.mechanic).toBe('reaction');
    expect(getMinigame('hidden-object')).toBe(hiddenObjectMinigame);
    expect(getMinigame('hidden-object')?.mechanic).toBe('hidden-object');
    expect(getMinigame('puzzle')).toBe(puzzleMinigame);
    expect(getMinigame('puzzle')?.mechanic).toBe('puzzle');
    expect(getMinigame('dialogue')).toBe(dialogueMinigame);
    expect(getMinigame('dialogue')?.mechanic).toBe('dialogue');
  });

  it.each(MECHANICS.filter((mechanic) => !['reaction', 'hidden-object', 'puzzle', 'dialogue'].includes(mechanic)))(
    'liefert für %s kein Minispiel',
    (mechanic) => {
      expect(getMinigame(mechanic)).toBeUndefined();
    },
  );

  it('liefert nie den Platzhalter', () => {
    for (const mechanic of MECHANICS) {
      const module = getMinigame(mechanic);
      if (module === undefined) continue;
      expect([reactionMinigame, hiddenObjectMinigame, puzzleMinigame, dialogueMinigame]).toContain(module);
    }
  });

  it('unbekannte Mechanik liefert nichts', () => {
    expect(getMinigame('toString' as never)).toBeUndefined();
  });
});
