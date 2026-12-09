import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import type { LevelData } from '../../src/content';
import type { LifeValues } from '../../src/core';
import { validateMinigameResult } from '../../src/minigames/result';
import {
  createConfig,
  createRound,
  currentOptions,
  currentSlot,
  isAffordable,
  lifeValueChangesOf,
  moneyOf,
  pick,
  start,
  starsOf,
  tileRect,
  TILE_GAP,
  toResult,
  type PuzzleState,
} from '../../src/minigames/puzzle/rules';
import jonas03 from '../../src/content/data/levels/jonas-03.json';

const LEVEL = jonas03 as LevelData;

function values(budget: number): LifeValues {
  return { relationships: 50, budget, serenity: 50 };
}

function round(budget = 50, seed = 7): PuzzleState {
  return start(createRound(createConfig(LEVEL, values(budget)), seed));
}

/** Wählt nacheinander die genannten Zutaten; jede Wahl muss wirken. */
function pickAll(state: PuzzleState, ids: readonly string[]): PuzzleState {
  let current = state;
  for (const id of ids) {
    const step = pick(current, id);
    expect(step.event, id).not.toBe('none');
    current = step.state;
  }
  return current;
}

describe('Geld nach Budget', () => {
  it('Budget bestimmt das Geld: 0, 9, 50, 99, 100 → 4, 4, 9, 13, 14 €', () => {
    expect([0, 9, 50, 99, 100].map((budget) => createConfig(LEVEL, values(budget)).money)).toEqual([4, 4, 9, 13, 14]);
    expect(moneyOf(4, 55)).toBe(9);
  });

  it('Wirkung der Level davor: Budget 55 ergibt 9 €', () => {
    expect(round(55).moneyLeft).toBe(9);
  });

  it('Level ohne Puzzle-Block wirft', () => {
    expect(() => createConfig({ ...LEVEL, puzzle: undefined }, values(50))).toThrow();
  });
});

describe('Feste Reihenfolge per Startwert', () => {
  it('Gleicher Startwert: gleiche Reihenfolge in jedem Schritt', () => {
    expect(round(50, 7).order).toEqual(round(50, 7).order);
  });

  it('Verschiedene Startwerte: mindestens zwei Reihenfolgen im ersten Schritt, jede Runde mit allen vier Zutaten', () => {
    const firsts = new Set<string>();
    for (let seed = 1; seed <= 20; seed += 1) {
      const state = round(50, seed);
      firsts.add(state.order[0]?.join(',') ?? '');
      state.order.forEach((ids, index) => {
        expect([...ids].sort()).toEqual(LEVEL.puzzle?.slots[index]?.options.map((option) => option.id).sort());
      });
    }
    expect(firsts.size).toBeGreaterThanOrEqual(2);
  });

  it('Schritte immer in Datenreihenfolge, Einführung zuerst', () => {
    const intro = createRound(createConfig(LEVEL, values(50)), 3);
    expect(intro.phase).toBe('intro');
    expect(pick(intro, 'apple-sauce').event).toBe('none');
    const state = start(intro);
    expect(currentSlot(state)?.id).toBe('egg');
    expect(currentOptions(state)).toHaveLength(4);
  });
});

describe('Passende Zutat wählen', () => {
  it('Apfelmus fürs Ei: Rezept, Geld 8 €, Schritt 2 Butter', () => {
    const step = pick(round(50), 'apple-sauce');
    expect(step.event).toBe('fit');
    expect(step.state.chosen).toEqual([{ slotId: 'egg', optionId: 'apple-sauce' }]);
    expect(step.state.moneyLeft).toBe(8);
    expect(currentSlot(step.state)?.id).toBe('butter');
    expect(step.state.hint).toBe('fit');
  });

  it('Doppeltipp: zweiter Tipp auf Apfelmus wirkt nicht, Geld sinkt einmal, Schritt 2', () => {
    const first = pick(round(50), 'apple-sauce');
    const second = pick(first.state, 'apple-sauce');
    expect(second.event).toBe('none');
    expect(second.state).toBe(first.state);
    expect(second.state.stepIndex).toBe(1);
    expect(second.state.moneyLeft).toBe(8);
  });
});

describe('Nicht passende Zutat', () => {
  it('Quark fürs Ei: Fehlgriff, Feld grau, Geld bleibt; zweiter Tipp ohne Wirkung', () => {
    const state = round(50);
    const step = pick(state, 'quark');
    expect(step.event).toBe('notFit');
    expect(step.state.mistakes).toBe(1);
    expect(step.state.moneyLeft).toBe(9);
    expect(step.state.hint).toBe('notFit');
    expect(step.state.hintOptionId).toBe('quark');
    const index = step.state.order[0]?.indexOf('quark') ?? -1;
    expect(step.state.marks[index]).toBe('wrong');
    expect(pick(step.state, 'quark').event).toBe('none');
  });

  it('Schritt bleibt: Butterschmalz im Schritt Butter', () => {
    const state = pickAll(round(50), ['apple-sauce']);
    const step = pick(state, 'clarified-butter');
    expect(step.event).toBe('notFit');
    expect(step.state.stepIndex).toBe(1);
  });

  it('Zutat eines anderen Schritts wirkt nicht', () => {
    expect(pick(round(50), 'oat-drink').event).toBe('none');
  });
});

describe('Zu teuer', () => {
  it('Teures Ei bei knappem Geld: Seidentofu bei 4 € ist zu teuer, ohne Fehlgriff und Abzug', () => {
    const state = round(0);
    expect(state.moneyLeft).toBe(4);
    const step = pick(state, 'silken-tofu');
    expect(step.event).toBe('tooExpensive');
    expect(step.state).toMatchObject({ moneyLeft: 4, mistakes: 0, stepIndex: 0, hint: 'tooExpensive', hintOptionId: 'silken-tofu' });
  });

  it('Billigste Kombination reicht immer: Budget 0, Rest 0 €', () => {
    const state = pickAll(round(0), ['apple-sauce', 'rapeseed-oil', 'oat-drink']);
    expect(state.phase).toBe('done');
    expect(state.moneyLeft).toBe(0);
  });

  it('Grenzfall: nach Seidentofu und Kokosöl bei 9 € ist Mandeldrink zu teuer, Haferdrink wählbar', () => {
    const state = pickAll(round(50), ['silken-tofu', 'coconut-oil']);
    expect(state.moneyLeft).toBe(2);
    const options = currentOptions(state);
    const almond = options.find((option) => option.id === 'almond-drink');
    const oat = options.find((option) => option.id === 'oat-drink');
    expect(almond && isAffordable(state, almond)).toBe(false);
    expect(oat && isAffordable(state, oat)).toBe(true);
    expect(pick(state, 'almond-drink').event).toBe('tooExpensive');
    expect(pick(state, 'oat-drink').event).toBe('end');
  });

  it('Keine Sackgasse: jede Folge wählbarer Zutaten endet bei jedem Budget', () => {
    for (const budget of [0, 9, 25, 50, 100]) {
      const walk = (state: PuzzleState): void => {
        if (state.phase === 'done') {
          expect(state.moneyLeft).toBeGreaterThanOrEqual(0);
          return;
        }
        const fits = currentOptions(state).filter((option) => option.fit && isAffordable(state, option));
        expect(fits.length, `Budget ${budget}`).toBeGreaterThan(0);
        for (const option of fits) walk(pick(state, option.id).state);
      };
      walk(round(budget));
    }
  });
});

describe('Sterne aus Fehlgriffen', () => {
  it.each([
    [0, 3],
    [1, 2],
    [2, 1],
    [3, 0],
  ])('%i Fehlgriffe ergeben %i Sterne', (mistakes, stars) => {
    expect(starsOf(mistakes)).toBe(stars);
  });

  it('Drei Fehlgriffe in einer Runde ergeben 0 Sterne', () => {
    const state = pickAll(round(50), ['quark', 'apple-sauce', 'clarified-butter', 'rapeseed-oil', 'buttermilk', 'oat-drink']);
    expect(toResult(state).stars).toBe(0);
  });

  it('Nur zu teuer: dreimal „Zu teuer“, dann sparsam fertig, ergibt 3 Sterne', () => {
    let state = round(0);
    expect(pick(state, 'silken-tofu').event).toBe('tooExpensive');
    state = pick(state, 'silken-tofu').state;
    expect(pick(state, 'flax-egg').event).toBe('tooExpensive');
    state = pick(state, 'flax-egg').state;
    state = pickAll(state, ['apple-sauce']);
    expect(pick(state, 'coconut-oil').event).toBe('tooExpensive');
    state = pickAll(pick(state, 'coconut-oil').state, ['rapeseed-oil', 'oat-drink']);
    expect(toResult(state).stars).toBe(3);
  });
});

describe('Beziehungen und Budget im Ergebnis', () => {
  it('Gelungener Kuchen, gut gewirtschaftet: Beziehungen +5, Budget +5, keine Gelassenheit', () => {
    const state = pickAll(round(50), ['apple-sauce', 'rapeseed-oil', 'oat-drink']);
    expect(state.moneyLeft).toBe(5);
    expect(toResult(state).lifeValueChanges).toEqual({ relationships: 5, budget: 5 });
  });

  it('Alles ausgegeben mit 1 Fehlgriff: nur Budget −5', () => {
    const state = pickAll(round(0), ['quark', 'apple-sauce', 'rapeseed-oil', 'oat-drink']);
    expect(toResult(state).lifeValueChanges).toEqual({ budget: -5 });
  });

  it('Drei Fehlgriffe und 2 € Rest: nur Beziehungen −5', () => {
    expect(lifeValueChangesOf({ mistakes: 3, moneyLeft: 2 })).toEqual({ relationships: -5 });
  });

  it('Mittelfeld: 1 Fehlgriff und 2 € Rest ändert nichts', () => {
    expect(lifeValueChangesOf({ mistakes: 1, moneyLeft: 2 })).toEqual({});
  });

  it('Ergebnis besteht die Prüfung des Rahmens und gibt es erst am Ende', () => {
    expect(() => toResult(round(50))).toThrow();
    const result = toResult(pickAll(round(50), ['apple-sauce', 'rapeseed-oil', 'oat-drink']));
    expect(validateMinigameResult(result, new Set(['egg-substitutes', 'butter-substitutes', 'milk-substitutes'])).ok).toBe(true);
  });
});

describe('Wissenskarten nach Fehlgriffen', () => {
  it('Quark: genau egg-substitutes', () => {
    const state = pickAll(round(50), ['quark', 'apple-sauce', 'rapeseed-oil', 'oat-drink']);
    expect(toResult(state).cardIds).toEqual(['egg-substitutes']);
  });

  it('Alle drei in der Reihenfolge des ersten Fehlgriffs', () => {
    const state = pickAll(round(50), ['quark', 'apple-sauce', 'clarified-butter', 'rapeseed-oil', 'buttermilk', 'oat-drink']);
    expect(toResult(state).cardIds).toEqual(['egg-substitutes', 'butter-substitutes', 'milk-substitutes']);
  });

  it('Fehlerfrei: keine Karte, auch nicht nach „Zu teuer“', () => {
    let state = round(0);
    state = pick(state, 'silken-tofu').state;
    state = pickAll(state, ['apple-sauce', 'rapeseed-oil', 'oat-drink']);
    expect(toResult(state).cardIds).toEqual([]);
  });
});

describe('Raster', () => {
  it('2 × 2 Felder, 320 × 150, Lücken mindestens 20', () => {
    const [a, b, c] = [0, 1, 2].map(tileRect);
    if (!a || !b || !c) throw new Error('Feld fehlt');
    expect(b.x - (a.x + a.width)).toBeGreaterThanOrEqual(TILE_GAP);
    expect(c.y - (a.y + a.height)).toBeGreaterThanOrEqual(TILE_GAP);
    expect(a.x).toBeGreaterThanOrEqual(0);
    expect(b.x + b.width).toBeLessThanOrEqual(720);
  });
});

describe('Regeln ohne Laufzeit-Import aus src/content und src/core', () => {
  it('rules.ts importiert aus src/content und src/core nur Typen und nichts aus Phaser', () => {
    const source = readFileSync(fileURLToPath(new URL('../../src/minigames/puzzle/rules.ts', import.meta.url)), 'utf8');
    const imports = source.match(/^import[^;]*;/gm) ?? [];
    expect(imports.length).toBeGreaterThan(0);
    for (const line of imports) {
      if (/(content|core)['"]/.test(line)) expect(line).toMatch(/^import type /);
      expect(line).not.toMatch(/phaser/i);
    }
  });
});
