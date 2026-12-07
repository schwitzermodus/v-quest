import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import type { LevelData } from '../../src/content';
import { getCards } from '../../src/content';
import type { LifeValues } from '../../src/core';
import { validateMinigameResult } from '../../src/minigames/result';
import {
  advance,
  CARD_HEIGHT,
  CARD_WIDTH,
  createConfig,
  createRound,
  formatClock,
  itemRect,
  MAX_STEP_MS,
  pause,
  remainingSeconds,
  resume,
  speedAt,
  spawnIntervalAt,
  start,
  tap,
  toResult,
  type ReactionEvent,
  type ReactionItem,
  type ReactionState,
} from '../../src/minigames/reaction/rules';
import jonas01 from '../../src/content/data/levels/jonas-01.json';

const LEVEL = jonas01 as unknown as LevelData;
const NEW_VALUES: LifeValues = { relationships: 50, budget: 50, serenity: 50 };
const FRAME_MS = 1000 / 60;

function values(budget: number, serenity: number): LifeValues {
  return { relationships: 50, budget, serenity };
}

function running(seed = 7, lifeValues: LifeValues = NEW_VALUES): ReactionState {
  return start(createRound(createConfig(LEVEL, lifeValues), seed));
}

/** Lässt die Runde `ms` lang mit gleichmäßigen Bildern laufen und sammelt die Ereignisse. */
function run(state: ReactionState, ms: number, frame = FRAME_MS): { state: ReactionState; events: ReactionEvent[] } {
  const events: ReactionEvent[] = [];
  let current = state;
  for (let t = 0; t < ms - 1e-9; t += frame) {
    const step = advance(current, Math.min(frame, ms - t));
    current = step.state;
    events.push(...step.events);
  }
  return { state: current, events };
}

/** Legt ein Produkt mit der linken Kante bei `x` auf Boden `lane` ins Regal (für Tipp-Tests). */
function withItem(state: ReactionState, productId: string, x = 200, lane = 0, key = `t-${productId}`): ReactionState {
  const item: ReactionItem = { key, productId, lane, x, spawnedAtMs: state.elapsedMs, state: 'shelf' };
  return { ...state, items: [...state.items, item] };
}

/** Tippt in die Mitte eines Produkts. */
function tapItem(state: ReactionState, key: string) {
  const item = state.items.find((entry) => entry.key === key);
  if (item === undefined) throw new Error(`Produkt ${key} fehlt`);
  const rect = itemRect(state, item);
  return tap(state, rect.x + rect.width / 2, rect.y + rect.height / 2);
}

/** Endstand mit Zählern, ohne die Runde zu spielen. */
function over(fields: Partial<ReactionState>): ReactionState {
  return { ...running(), items: [], ...fields, phase: 'over' };
}

const KNOWN_CARDS = new Set(getCards().map((card) => card.id));

describe('Lebenswerte wirken auf die Runde', () => {
  it('Takt und Tempo zu Beginn bei Gelassenheit 50: 170 px/s, alle 1,4 s', () => {
    const config = createConfig(LEVEL, NEW_VALUES);
    expect(speedAt(config, 0)).toBeCloseTo(170, 6);
    expect(spawnIntervalAt(config, 0)).toBeCloseTo(1400, 6);
  });

  it('Gelassenheit bestimmt das Tempo: 0 → 187, 100 → 153', () => {
    expect(speedAt(createConfig(LEVEL, values(50, 0)), 0)).toBeCloseTo(187, 6);
    expect(speedAt(createConfig(LEVEL, values(50, 100)), 0)).toBeCloseTo(153, 6);
    expect(spawnIntervalAt(createConfig(LEVEL, values(50, 0)), 0)).toBeCloseTo(1400 / 1.1, 6);
  });

  it('Budget bestimmt das Geld: 0/50/59/100 → 20/25/25/30', () => {
    expect([0, 50, 59, 100].map((budget) => createConfig(LEVEL, values(budget, 50)).money)).toEqual([20, 25, 25, 30]);
    expect(createRound(createConfig(LEVEL, values(55, 50)), 1).moneyLeft).toBe(25);
    expect(createRound(createConfig(LEVEL, values(60, 50)), 1).moneyLeft).toBe(26);
  });

  it('Beziehungen beeinflussen die Runde nicht', () => {
    const a = createConfig(LEVEL, { relationships: 0, budget: 50, serenity: 50 });
    const b = createConfig(LEVEL, { relationships: 100, budget: 50, serenity: 50 });
    expect(a).toEqual(b);
  });
});

describe('Tempo steigt im Lauf der Runde', () => {
  const config = createConfig(LEVEL, NEW_VALUES);

  it('Halbe Rundenzeit: 187 px/s und ≈ 1,27 s Takt', () => {
    expect(speedAt(config, 37_500)).toBeCloseTo(187, 6);
    expect(spawnIntervalAt(config, 37_500) / 1000).toBeCloseTo(1.27, 2);
  });

  it('Ende der Rundenzeit: höchstens 204 px/s', () => {
    expect(speedAt(config, 74_999)).toBeLessThanOrEqual(204);
    expect(speedAt(config, 75_000)).toBeCloseTo(204, 6);
  });

  it('Gemessen an der Spielzeit: Produkte bewegen sich in der Runde zur halben Zeit mit 187 px/s', () => {
    let state = run(running(), 37_500).state;
    const item = state.items[0];
    expect(item).toBeDefined();
    const before = item?.x ?? 0;
    state = advance(state, 10).state;
    const after = state.items.find((entry) => entry.key === item?.key)?.x ?? 0;
    expect((before - after) / 0.01).toBeCloseTo(187, 0);
  });
});

describe('Produkte ziehen vorbei', () => {
  it('Einführung: keine Spielzeit, kein Produkt', () => {
    const intro = createRound(createConfig(LEVEL, NEW_VALUES), 7);
    const step = advance(intro, 500);
    expect(step.state).toBe(intro);
    expect(step.events).toEqual([]);
    expect(intro.phase).toBe('intro');
    expect(remainingSeconds(intro)).toBe(75);
    expect(formatClock(remainingSeconds(intro))).toBe('1:15');
  });

  it('Start: das erste Produkt erscheint am rechten Rand', () => {
    const step = advance(running(), FRAME_MS);
    expect(step.events[0]).toEqual({ type: 'spawn', key: 'p1' });
    const item = step.state.items[0];
    expect(item?.x).toBeGreaterThan(715);
    expect(item?.x).toBeLessThanOrEqual(720);
    expect(step.state.items).toHaveLength(1);
  });

  it('Alle Produkte bewegen sich zur selben Zeit mit derselben Geschwindigkeit', () => {
    const state = run(running(), 5_000).state;
    const next = advance(state, 16).state;
    const moved = state.items
      .map((item) => [item.x, next.items.find((entry) => entry.key === item.key)?.x])
      .filter((pair): pair is [number, number] => pair[1] !== undefined)
      .map(([a, b]) => a - b);
    expect(moved.length).toBeGreaterThan(1);
    for (const distance of moved) expect(distance).toBeCloseTo(moved[0] ?? 0, 9);
  });

  it('Kein Boden zweimal hintereinander und keine Überlappung über 60 Produkte für 20 Startwerte', () => {
    for (let seed = 1; seed <= 20; seed++) {
      // Gelassenheit 0: schnellster Takt, damit 60 Produkte in die Rundenzeit passen
      let state = running(seed, values(50, 0));
      const lanes: number[] = [];
      while (lanes.length < 60 && state.phase === 'running') {
        const step = advance(state, FRAME_MS);
        state = step.state;
        for (const event of step.events) {
          if (event.type !== 'spawn') continue;
          const item = state.items.find((entry) => entry.key === event.key);
          if (item !== undefined) lanes.push(item.lane);
        }
        for (let i = 0; i < state.items.length; i++) {
          for (let j = i + 1; j < state.items.length; j++) {
            const a = state.items[i];
            const b = state.items[j];
            if (a === undefined || b === undefined || a.lane !== b.lane) continue;
            expect(Math.abs(a.x - b.x), `Startwert ${seed}: ${a.key}/${b.key}`).toBeGreaterThanOrEqual(CARD_WIDTH);
          }
        }
      }
      expect(lanes.length, `Startwert ${seed}`).toBeGreaterThanOrEqual(60);
      for (let i = 1; i < lanes.length; i++) expect(lanes[i], `Startwert ${seed}, Produkt ${i + 1}`).not.toBe(lanes[i - 1]);
    }
  });

  it('Nur Produkte aus den Leveldaten', () => {
    const ids = new Set(LEVEL.reaction?.products.map((product) => product.id));
    const { state, events } = run(running(3), 30_000);
    expect(events.filter((event) => event.type === 'spawn').length).toBeGreaterThan(15);
    for (const item of state.items) expect(ids.has(item.productId)).toBe(true);
  });

  it('Durchgerutscht: verschwindet, nur der Zähler steigt, keine Fehlgriffe oder Karten', () => {
    let state = withItem({ ...running(), nextSpawnMs: Number.POSITIVE_INFINITY }, 'oat-drink', 10);
    state = run(state, 2_000).state;
    expect(state.items).toEqual([]);
    expect(state.missed).toBe(1);
    expect(state.mistakes).toBe(0);
    expect(state.mistakeCardIds).toEqual([]);
    expect(tap(state, 100, 230).event).toBe('none');
  });

  it('Nicht vegane Produkte zählen beim Durchrutschen nicht', () => {
    let state = withItem({ ...running(), nextSpawnMs: Number.POSITIVE_INFINITY }, 'whey', 10);
    state = run(state, 2_000).state;
    expect(state.missed).toBe(0);
    expect(state.mistakeCardIds).toEqual([]);
  });
});

describe('Spielzeit nach echter Zeit', () => {
  it('Ruckler: 400 ms zwischen zwei Bildern bringen 100 ms Spielzeit und 100 ms Strecke', () => {
    const state = run(running(), 2_000).state;
    const item = state.items[0];
    const next = advance(state, 400).state;
    expect(next.elapsedMs - state.elapsedMs).toBe(MAX_STEP_MS);
    const moved = (item?.x ?? 0) - (next.items.find((entry) => entry.key === item?.key)?.x ?? 0);
    expect(moved).toBeCloseTo((speedAt(state.config, state.elapsedMs + 50) * 100) / 1000, 6);
  });

  it('Gleichmäßige Bilder: nach 10 s zeigt die Restzeit 1:05, Abweichung höchstens 0,2 s', () => {
    const state = run(running(), 10_000).state;
    expect(Math.abs(state.elapsedMs - 10_000)).toBeLessThanOrEqual(200);
    expect(formatClock(remainingSeconds(state))).toBe('1:05');
  });
});

describe('Fester Ablauf per Startwert', () => {
  const spawns = (seed: number, lifeValues = NEW_VALUES) =>
    run(running(seed, lifeValues), 20_000).events
      .filter((event) => event.type === 'spawn')
      .length;

  it('Gleicher Startwert: dieselben Produkte, Böden und Zeiten', () => {
    const trace = (seed: number): string[] => {
      let state = running(seed);
      const out: string[] = [];
      for (let i = 0; i < 1200; i++) {
        const step = advance(state, FRAME_MS);
        state = step.state;
        for (const event of step.events) {
          if (event.type !== 'spawn') continue;
          const item = state.items.find((entry) => entry.key === event.key);
          out.push(`${item?.productId}@${item?.lane}@${item?.spawnedAtMs.toFixed(3)}`);
        }
      }
      return out;
    };
    expect(trace(7)).toEqual(trace(7));
    expect(trace(7)).not.toEqual(trace(8));
    expect(spawns(7)).toBe(spawns(7));
  });
});

describe('Pause', () => {
  it('Pause: Zeit, Produkte und Steigerung stehen still; Weiter setzt fort', () => {
    const before = run(running(), 5_000).state;
    const paused = pause(before);
    expect(paused.phase).toBe('paused');
    const step = advance(paused, 100);
    expect(step.state).toBe(paused);
    const resumed = resume(run(paused, 10_000).state);
    expect(resumed.phase).toBe('running');
    expect(resumed.elapsedMs).toBe(before.elapsedMs);
    expect(resumed.items).toEqual(before.items);
    expect(speedAt(resumed.config, resumed.elapsedMs)).toBe(speedAt(before.config, before.elapsedMs));
  });

  it('Pause und Weiter wirken nur in der passenden Phase', () => {
    const intro = createRound(createConfig(LEVEL, NEW_VALUES), 1);
    expect(pause(intro)).toBe(intro);
    expect(resume(running())).toEqual(running());
  });
});

describe('Tippen', () => {
  const quiet = (): ReactionState => ({ ...running(), nextSpawnMs: Number.POSITIVE_INFINITY });

  it('Tippfläche eines Kärtchens: 230 × 170, mindestens 100 × 100 und bei 375 × 635 mindestens 44 Bildschirmpixel', () => {
    expect(CARD_WIDTH).toBe(230);
    expect(CARD_HEIGHT).toBe(170);
    expect(Math.min(CARD_WIDTH, CARD_HEIGHT)).toBeGreaterThanOrEqual(100);
    expect(Math.min(CARD_WIDTH, CARD_HEIGHT) * (635 / 1280)).toBeGreaterThanOrEqual(44);
  });

  it('Haferdrink kaufen: in den Wagen, 25 € → 23 €, Zähler 1', () => {
    const state = withItem(quiet(), 'oat-drink');
    const result = tapItem(state, 't-oat-drink');
    expect(result.event).toBe('cart');
    expect(result.productId).toBe('oat-drink');
    expect(result.state.moneyLeft).toBe(23);
    expect(result.state.inCart).toBe(1);
    expect(result.state.items[0]?.state).toBe('taken');
  });

  it('Doppeltipp: Zähler genau +1, Preis genau einmal', () => {
    const state = withItem(quiet(), 'oat-drink');
    const second = tapItem(tapItem(state, 't-oat-drink').state, 't-oat-drink');
    expect(second.event).toBe('none');
    expect(second.state.inCart).toBe(1);
    expect(second.state.moneyLeft).toBe(23);
  });

  it('Tipp daneben: nichts ändert sich', () => {
    const state = withItem(quiet(), 'oat-drink', 200, 0);
    for (const [x, y] of [
      [100, 230],
      [315, 330],
      [-5, 230],
      [725, 230],
    ] as const) {
      const result = tap(state, x, y);
      expect(result.event).toBe('none');
      expect(result.state).toBe(state);
    }
  });

  it('Kuhmilch angetippt: ein Fehlgriff, Geld und Wagen gleich, ein zweiter Tipp zählt nicht', () => {
    const state = withItem(quiet(), 'cow-milk');
    const first = tapItem(state, 't-cow-milk');
    expect(first.event).toBe('notVegan');
    expect(first.state.mistakes).toBe(1);
    expect(first.state.moneyLeft).toBe(25);
    expect(first.state.inCart).toBe(0);
    expect(first.state.items[0]?.state).toBe('rejected');
    const second = tapItem(first.state, 't-cow-milk');
    expect(second.event).toBe('none');
    expect(second.state.mistakes).toBe(1);
  });

  it('Geld reicht nicht: 3 € und Veganer Käse für 4 € bleibt im Regal, kein Fehlgriff', () => {
    const state = withItem({ ...quiet(), moneyLeft: 3 }, 'vegan-cheese');
    const result = tapItem(state, 't-vegan-cheese');
    expect(result.event).toBe('noMoney');
    expect(result.state.moneyLeft).toBe(3);
    expect(result.state.inCart).toBe(0);
    expect(result.state.mistakes).toBe(0);
    expect(result.state.failedPurchases).toBe(1);
    expect(result.state.items[0]?.state).toBe('shelf');
    expect(result.state.phase).toBe('running');
  });

  it('Oberstes Produkt: bei zwei Kärtchen am selben Punkt zählt das zuletzt erschienene', () => {
    const state = withItem(withItem(quiet(), 'cow-milk', 200, 0, 'a'), 'oat-drink', 250, 0, 'b');
    const result = tap(state, 300, 230);
    expect(result.key).toBe('b');
  });

  it('Tipps in Einführung, Pause und nach dem Ende wirken nicht', () => {
    const intro = withItem(createRound(createConfig(LEVEL, NEW_VALUES), 1), 'oat-drink');
    expect(tapItem(intro, 't-oat-drink').event).toBe('none');
    const paused = pause(withItem(quiet(), 'oat-drink'));
    expect(tapItem(paused, 't-oat-drink').event).toBe('none');
    const ended = { ...withItem(quiet(), 'oat-drink'), phase: 'over' as const };
    expect(tapItem(ended, 't-oat-drink').event).toBe('none');
  });
});

describe('Rundenende', () => {
  const quiet = (fields: Partial<ReactionState> = {}): ReactionState => ({
    ...running(),
    nextSpawnMs: Number.POSITIVE_INFINITY,
    ...fields,
  });

  it('Liste voll: das fünfzehnte Produkt beendet die Runde sofort', () => {
    const result = tapItem(withItem(quiet({ inCart: 14, elapsedMs: 20_000 }), 'oats'), 't-oats');
    expect(result.state.phase).toBe('over');
    expect(result.state.endReason).toBe('goal');
    expect(advance(result.state, 16).state).toBe(result.state);
  });

  it('Zeit um: nach 75 s Spielzeit mit 7 Produkten', () => {
    const { state, events } = run(quiet({ inCart: 7, elapsedMs: 74_950 }), 200);
    expect(state.phase).toBe('over');
    expect(state.endReason).toBe('time');
    expect(state.elapsedMs).toBe(75_000);
    expect(events).toContainEqual({ type: 'end', reason: 'time' });
  });

  it('Geld alle: nach einem Kauf 0 € und Liste nicht voll', () => {
    const result = tapItem(withItem(quiet({ moneyLeft: 2, inCart: 5 }), 'tofu'), 't-tofu');
    expect(result.state.moneyLeft).toBe(0);
    expect(result.state.endReason).toBe('money');
  });

  it('Geld unter dem billigsten veganen Produkt reicht nicht mehr: Runde endet', () => {
    expect(createConfig(LEVEL, NEW_VALUES).minVeganPrice).toBe(1);
    const result = tapItem(withItem(quiet({ moneyLeft: 1, inCart: 5 }), 'oats'), 't-oats');
    expect(result.state.endReason).toBe('money');
  });

  it('Letzter Euro für das fünfzehnte Produkt: Liste komplett geht vor', () => {
    const result = tapItem(withItem(quiet({ moneyLeft: 1, inCart: 14 }), 'oats'), 't-oats');
    expect(result.state.moneyLeft).toBe(0);
    expect(result.state.endReason).toBe('goal');
  });
});

describe('Sterne aus Treffern und Fehlgriffen', () => {
  it.each([
    ['Fehlerfrei mit voller Liste', { inCart: 15, mistakes: 0, endReason: 'goal' as const }, 3],
    ['Ein Fehlgriff', { inCart: 15, mistakes: 1, endReason: 'goal' as const }, 2],
    ['Zeit um mit wenigen Produkten', { inCart: 5, mistakes: 0, endReason: 'time' as const }, 1],
    ['Nicht bestanden: 4 Produkte', { inCart: 4, mistakes: 0, endReason: 'time' as const }, 0],
    ['Nicht bestanden: 15 Produkte, 6 Fehlgriffe', { inCart: 15, mistakes: 6, endReason: 'goal' as const }, 0],
    ['Schwelle 10 Punkte', { inCart: 12, mistakes: 1, endReason: 'time' as const }, 2],
    ['Durchgerutschte und gescheiterte Käufe senken nicht', { inCart: 15, missed: 9, failedPurchases: 2, endReason: 'goal' as const }, 3],
  ])('%s', (_name, fields, stars) => {
    expect(toResult(over(fields)).stars).toBe(stars);
  });
});

describe('Lebenswert-Änderungen des Wocheneinkaufs', () => {
  it('Clever eingekauft: Budget +5, Gelassenheit +5, Beziehungen fehlt', () => {
    expect(toResult(over({ inCart: 15, moneyLeft: 7, endReason: 'goal' })).lifeValueChanges).toEqual({ budget: 5, serenity: 5 });
  });

  it('Knapp, aber voll: nur Gelassenheit +5', () => {
    expect(toResult(over({ inCart: 15, moneyLeft: 2, endReason: 'goal' })).lifeValueChanges).toEqual({ serenity: 5 });
  });

  it('Geld knapp: Budget −5, Gelassenheit fehlt', () => {
    expect(
      toResult(over({ inCart: 15, mistakes: 1, failedPurchases: 1, moneyLeft: 5, endReason: 'goal' })).lifeValueChanges,
    ).toEqual({ budget: -5 });
  });

  it('Zeit abgelaufen: Gelassenheit −5, Budget fehlt', () => {
    expect(toResult(over({ inCart: 8, moneyLeft: 9, endReason: 'time' })).lifeValueChanges).toEqual({ serenity: -5 });
  });

  it('Viele Fehlgriffe: Gelassenheit −5, Budget fehlt', () => {
    expect(toResult(over({ inCart: 15, mistakes: 3, moneyLeft: 2, endReason: 'goal' })).lifeValueChanges).toEqual({ serenity: -5 });
  });

  it('Geld alle ohne Fehlgriff und ohne gescheiterten Kauf: keine Änderung', () => {
    expect(toResult(over({ inCart: 12, moneyLeft: 0, endReason: 'money' })).lifeValueChanges).toEqual({});
  });

  it('Ergebnis gibt es erst nach dem Rundenende', () => {
    expect(() => toResult(running())).toThrow();
  });
});

describe('Wissenskarten nach Fehlgriffen im Einkauf', () => {
  const quiet = (): ReactionState => ({ ...running(), nextSpawnMs: Number.POSITIVE_INFINITY });
  const end = (state: ReactionState): ReactionState => ({ ...state, phase: 'over', endReason: 'time' });

  it('Whey-Pulver angetippt: genau whey-is-milk', () => {
    const state = tapItem(withItem(quiet(), 'whey'), 't-whey').state;
    expect(toResult(end(state)).cardIds).toEqual(['whey-is-milk']);
  });

  it('Zweimal Whey: whey-is-milk genau einmal', () => {
    let state = withItem(withItem(quiet(), 'whey', 200, 0, 'w1'), 'whey', 200, 1, 'w2');
    state = tapItem(state, 'w1').state;
    state = tapItem(state, 'w2').state;
    expect(state.mistakes).toBe(2);
    expect(toResult(end(state)).cardIds).toEqual(['whey-is-milk']);
  });

  it('Fehlgriff ohne Karte: Butter zählt, Kartenliste leer', () => {
    const state = tapItem(withItem(quiet(), 'butter'), 't-butter').state;
    expect(state.mistakes).toBe(1);
    expect(toResult(end(state)).cardIds).toEqual([]);
  });

  it('Viel durchgerutscht, kein Fehlgriff: 3 Sterne, Kartenliste leer', () => {
    const result = toResult(over({ inCart: 15, missed: 8, endReason: 'goal' }));
    expect(result.stars).toBe(3);
    expect(result.cardIds).toEqual([]);
  });

  it('Jedes Ergebnis besteht die Prüfung des Rahmens mit den echten Karten', () => {
    const cases: Array<Partial<ReactionState>> = [
      { inCart: 15, moneyLeft: 7, endReason: 'goal' },
      { inCart: 15, mistakes: 1, failedPurchases: 1, moneyLeft: 5, endReason: 'goal', mistakeCardIds: ['whey-is-milk'] },
      { inCart: 3, mistakes: 4, endReason: 'time', mistakeCardIds: ['whey-is-milk'] },
      { inCart: 10, moneyLeft: 0, endReason: 'money' },
    ];
    for (const fields of cases) {
      const result = toResult(over(fields));
      expect(validateMinigameResult(result, KNOWN_CARDS)).toEqual({ ok: true, result });
    }
  });

  it('Simulierte Runde mit Startwert: ein Bot, der Whey antippt, bekommt genau die Karte', () => {
    let state = running(11);
    let tappedWhey = false;
    while (state.phase === 'running') {
      state = advance(state, FRAME_MS).state;
      for (const item of state.items) {
        if (item.state !== 'shelf' || item.x > 400 || item.x < 0) continue;
        const product = LEVEL.reaction?.products.find((entry) => entry.id === item.productId);
        if (product === undefined) continue;
        if ((product.vegan && product.price <= 2) || (product.id === 'whey' && !tappedWhey)) {
          const result = tapItem(state, item.key);
          if (product.id === 'whey') tappedWhey = true;
          state = result.state;
        }
      }
    }
    const result = toResult(state);
    expect(result.cardIds).toEqual(tappedWhey ? ['whey-is-milk'] : []);
    expect(validateMinigameResult(result, KNOWN_CARDS).ok).toBe(true);
  });
});

describe('Regeln ohne Laufzeit-Import aus src/content', () => {
  const dir = fileURLToPath(new URL('../../src/minigames/reaction/', import.meta.url));

  it.each(['rules.ts', 'random.ts'])('%s importiert aus src/content nur Typen', (name) => {
    const source = readFileSync(`${dir}${name}`, 'utf8');
    const imports = source.match(/^import[^;]*;/gm) ?? [];
    for (const line of imports) {
      if (/content['"]/.test(line)) expect(line, name).toMatch(/^import type /);
      expect(line, name).not.toMatch(/phaser/i);
    }
  });
});
