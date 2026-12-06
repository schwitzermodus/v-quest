import { describe, expect, it } from 'vitest';
import { MECHANICS } from '../../src/content';
import { getMinigame } from '../../src/minigames/registry';

describe('Registry der Minispiele', () => {
  it.each(MECHANICS)('liefert in diesem Change kein Minispiel für %s', (mechanic) => {
    expect(getMinigame(mechanic)).toBeUndefined();
  });
});
