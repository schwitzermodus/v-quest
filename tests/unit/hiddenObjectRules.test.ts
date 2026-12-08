import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import type { LevelData } from '../../src/content';
import { getCards } from '../../src/content';
import type { LifeValues } from '../../src/core';
import { formatClock } from '../../src/minigames/shared/clock';
import { validateMinigameResult } from '../../src/minigames/result';
import {
  advance,
  CHIP_COLUMNS,
  CHIP_GAP_X,
  CHIP_GAP_Y,
  CHIP_HEIGHT,
  CHIP_WIDTH,
  chipRect,
  createConfig,
  createRound,
  currentList,
  isLastList,
  LABEL,
  MAX_CHIP_ROWS,
  nextList,
  pause,
  remainingSeconds,
  resume,
  REVEAL_MS,
  start,
  tapIngredient,
  toResult,
  type HiddenObjectState,
} from '../../src/minigames/hiddenObject/rules';
import jonas02 from '../../src/content/data/levels/jonas-02.json';

const LEVEL = jonas02 as unknown as LevelData;
const KNOWN_CARDS = new Set(getCards().map((card) => card.id));
const FRAME_MS = 1000 / 60;
const DATA_ORDER = ['fruit-gums', 'choco-drops', 'raspberry-pudding', 'protein-bar', 'paprika-chips', 'coconut-curry'];

function values(serenity: number): LifeValues {
  return { relationships: 50, budget: 50, serenity };
}

/** Laufende Runde mit den Listen in der Reihenfolge der Leveldaten (für gezielte Szenarien). */
function running(serenity = 50): HiddenObjectState {
  const round = createRound(createConfig(LEVEL, values(serenity)), 7);
  const ordered: HiddenObjectState = { ...round, order: DATA_ORDER };
  const first = currentList(ordered);
  return start({ ...ordered, marks: (first?.ingredients ?? []).map(() => 'open') });
}

function run(state: HiddenObjectState, ms: number, frame = FRAME_MS): HiddenObjectState {
  let current = state;
  for (let t = 0; t < ms - 1e-9; t += frame) current = advance(current, Math.min(frame, ms - t)).state;
  return current;
}

function indexOf(state: HiddenObjectState, ingredientId: string): number {
  const index = currentList(state)?.ingredients.findIndex((ingredient) => ingredient.id === ingredientId) ?? -1;
  if (index < 0) throw new Error(`${ingredientId} steht nicht auf der Liste ${state.order[state.listIndex] ?? ''}`);
  return index;
}

function tap(state: HiddenObjectState, ingredientId: string): HiddenObjectState {
  return tapIngredient(state, indexOf(state, ingredientId)).state;
}

/** Läuft mit gleichmäßigen Bildern, bis das Aufdecken vorbei ist (keine Bilder danach). */
function finishReveal(state: HiddenObjectState): HiddenObjectState {
  let current = state;
  while (current.phase === 'reveal') current = advance(current, FRAME_MS).state;
  return current;
}

/** Blättert weiter und wartet ein Aufdecken ab. */
function next(state: HiddenObjectState): HiddenObjectState {
  const step = nextList(state).state;
  return finishReveal(step);
}

/** Tippt alle tierischen Felder der aktuellen Liste außer `skip` und blättert. */
function playList(state: HiddenObjectState, skip: readonly string[] = [], wrong: readonly string[] = []): HiddenObjectState {
  let current = state;
  for (const ingredient of currentList(current)?.ingredients ?? []) {
    if (ingredient.animal && !skip.includes(ingredient.id)) current = tap(current, ingredient.id);
    if (wrong.includes(ingredient.id)) current = tap(current, ingredient.id);
  }
  return next(current);
}

/** Spielt alle Listen; `skip`/`wrong` gelten über alle Listen. */
function playAll(state: HiddenObjectState, skip: readonly string[] = [], wrong: readonly string[] = []): HiddenObjectState {
  let current = state;
  while (current.phase === 'running') current = playList(current, skip, wrong);
  return current;
}

describe('Bedenkzeit und Einführung', () => {
  it.each([
    [0, 60],
    [45, 72],
    [50, 75],
    [59, 75],
    [100, 90],
  ])('Gelassenheit bestimmt die Bedenkzeit: %i → %i s', (serenity, seconds) => {
    expect(createConfig(LEVEL, values(serenity)).durationMs).toBe(seconds * 1000);
  });

  it('T ist die Zahl der tierischen Zutaten aller Listen (6)', () => {
    expect(createConfig(LEVEL, values(50)).total).toBe(6);
  });

  it('wirft ohne Such-Block', () => {
    expect(() => createConfig({ ...LEVEL, hiddenObject: undefined }, values(50))).toThrow();
  });

  it('Einführung: keine Spielzeit, Advance und Tipps wirken nicht, volle Restzeit 1:15', () => {
    const intro = createRound(createConfig(LEVEL, values(50)), 3);
    expect(intro.phase).toBe('intro');
    expect(run(intro, 5000).elapsedMs).toBe(0);
    expect(tapIngredient(intro, 0).event).toBe('none');
    expect(nextList(intro).event).toBe('none');
    expect(formatClock(remainingSeconds(intro))).toBe('1:15');
    expect(start(intro).phase).toBe('running');
  });
});

describe('Feste Reihenfolge per Startwert', () => {
  const config = createConfig(LEVEL, values(50));

  it('Gleicher Startwert: zwei Runden mit seed=7 zeigen dieselbe Reihenfolge', () => {
    expect(createRound(config, 7).order).toEqual(createRound(config, 7).order);
  });

  it('Verschiedene Startwerte: 1 bis 20 ergeben mindestens zwei Reihenfolgen, jede mit jeder Liste genau einmal', () => {
    const orders = new Set<string>();
    for (let seed = 1; seed <= 20; seed += 1) {
      const { order } = createRound(config, seed);
      expect([...order].sort()).toEqual([...DATA_ORDER].sort());
      orders.add(order.join(','));
    }
    expect(orders.size).toBeGreaterThanOrEqual(2);
  });

  it('Zutatenreihenfolge innerhalb einer Liste wie in den Leveldaten', () => {
    const round = createRound(config, 11);
    for (const id of round.order) {
      const fromData = jonas02.hiddenObject.lists.find((list) => list.id === id)?.ingredients;
      expect(config.lists.find((list) => list.id === id)?.ingredients.map((ingredient) => ingredient.id)).toEqual(fromData);
    }
  });

  it('Alle Listen einer Runde: jede genau einmal, auf der letzten heißt es „Fertig!“', () => {
    let state = start(createRound(config, 5));
    const seen: string[] = [];
    while (state.phase === 'running') {
      seen.push(currentList(state)?.id ?? '');
      expect(isLastList(state)).toBe(seen.length === 6);
      state = playList(state);
    }
    expect([...seen].sort()).toEqual([...DATA_ORDER].sort());
    expect(state.endReason).toBe('done');
  });
});

describe('Bedenkzeit nach echter Zeit', () => {
  it('Ruckler: 400 ms zwischen zwei Bildern bringen 100 ms', () => {
    expect(advance(running(), 400).state.elapsedMs).toBe(100);
  });

  it('negative oder ungültige Zeiten bringen nichts', () => {
    expect(advance(running(), -50).state.elapsedMs).toBe(0);
    expect(advance(running(), Number.NaN).state.elapsedMs).toBe(0);
  });

  it('Gleichmäßige Bilder: 10 s bei 1:15 → 1:05, Abweichung höchstens 0,2 s', () => {
    const state = run(running(), 10_000);
    expect(Math.abs(state.elapsedMs - 10_000)).toBeLessThanOrEqual(200);
    expect(formatClock(remainingSeconds(state))).toBe('1:05');
  });

  it('Pause und Weiter: in der Pause steht die Zeit, Markierungen bleiben', () => {
    let state = tap(run(running(), 20_000), 'gelatine');
    const before = state.elapsedMs;
    state = pause(state);
    expect(state.phase).toBe('paused');
    state = run(state, 10_000);
    expect(state.elapsedMs).toBe(before);
    expect(tapIngredient(state, indexOf(state, 'beeswax')).event).toBe('none');
    expect(nextList(state).event).toBe('none');
    state = resume(state);
    expect(state.phase).toBe('running');
    expect(state.marks[indexOf(state, 'gelatine')]).toBe('found');
    expect(formatClock(remainingSeconds(state))).toBe('0:55');
  });

  it('Kein Pausieren außerhalb der Liste: Einführung und Aufdecken bleiben, Zeit läuft dabei nicht', () => {
    const intro = createRound(createConfig(LEVEL, values(50)), 1);
    expect(pause(intro)).toBe(intro);
    const reveal = nextList(running()).state;
    expect(reveal.phase).toBe('reveal');
    expect(pause(reveal)).toBe(reveal);
    const after = finishReveal(reveal);
    expect(after.phase).toBe('running');
    expect(after.elapsedMs).toBe(0);
  });

  it('Zeit um: auf der vierten Liste übersehen, Liste 5 und 6 erscheinen nicht', () => {
    let state = running();
    for (let index = 0; index < 3; index += 1) state = playList(state);
    expect(currentList(state)?.id).toBe('protein-bar');
    state = run(state, 80_000);
    expect(state.phase).toBe('over');
    expect(state.endReason).toBe('time');
    expect(state.elapsedMs).toBe(state.config.durationMs);
    expect(state.missed).toBe(1);
    expect(state.missedCardIds).toEqual(['whey-is-milk']);
    expect(state.listIndex).toBe(3);
    const result = toResult(state);
    expect(result.lifeValueChanges).toEqual({ serenity: -5 });
    expect(result.cardIds).toEqual(['whey-is-milk']);
    // 4 gefunden bei T = 6 → 2 Sterne
    expect(result.stars).toBe(2);
  });
});

describe('Antippen', () => {
  it('Gelatine gefunden: grün, Hinweis „found“, Gefundene +1', () => {
    const { state, event } = tapIngredient(running(), indexOf(running(), 'gelatine'));
    expect(event).toBe('found');
    expect(state.found).toBe(1);
    expect(state.marks[indexOf(state, 'gelatine')]).toBe('found');
    expect(state.hint).toBe('found');
    expect(state.hintIngredientIds).toEqual(['gelatine']);
  });

  it('Doppeltipp: zweimal dasselbe Feld zählt einmal', () => {
    const state = tap(tap(running(), 'gelatine'), 'gelatine');
    expect(state.found).toBe(1);
  });

  it('Kakaobutter angetippt: Fehlgriff, Hinweis notAnimal, zweiter Tipp wirkt nicht', () => {
    let state = next(running());
    expect(currentList(state)?.id).toBe('choco-drops');
    const first = tapIngredient(state, indexOf(state, 'cocoa-butter'));
    expect(first.event).toBe('notAnimal');
    state = first.state;
    expect(state.mistakes).toBe(1);
    expect(state.hint).toBe('notAnimal');
    expect(state.hintIngredientIds).toEqual(['cocoa-butter']);
    const second = tapIngredient(state, indexOf(state, 'cocoa-butter'));
    expect(second.event).toBe('none');
    expect(second.state.mistakes).toBe(1);
  });

  it('Meersalz angetippt: Fehlgriff mit Hinweis notAnimal, keine Karte', () => {
    let state = running();
    for (let index = 0; index < 4; index += 1) state = playList(state);
    expect(currentList(state)?.id).toBe('paprika-chips');
    state = tap(state, 'sea-salt');
    expect(state.mistakes).toBe(1);
    expect(state.hint).toBe('notAnimal');
    expect(state.missedCardIds).toEqual([]);
  });

  it('Hinweis bleibt bis zum nächsten Tipp bzw. Blättern', () => {
    let state = tap(running(), 'gelatine');
    state = run(state, 5000);
    expect(state.hint).toBe('found');
    state = tap(state, 'pectin');
    expect(state.hint).toBe('notAnimal');
    state = tap(state, 'beeswax');
    state = nextList(state).state;
    expect(state.phase).toBe('running');
    expect(state.hint).toBeNull();
    expect(state.hintIngredientIds).toEqual([]);
  });

  it('Liste ohne tierische Zutat: nichts antippen und blättern zählt nichts, sofort weiter', () => {
    let state = running();
    for (let index = 0; index < 5; index += 1) state = playList(state);
    expect(currentList(state)?.id).toBe('coconut-curry');
    const step = nextList(state);
    expect(step.event).toBe('end');
    expect(step.state.mistakes).toBe(0);
    expect(step.state.missed).toBe(0);
  });

  it('ungültiger Index wirkt nicht', () => {
    expect(tapIngredient(running(), 99).event).toBe('none');
  });
});

describe('Blättern und Aufdecken', () => {
  it('Bienenwachs übersehen: Aufdecken 1,5 s, Zeit steht, danach nächste Liste', () => {
    let state = run(tap(running(), 'gelatine'), 3000);
    const elapsed = state.elapsedMs;
    const step = nextList(state);
    expect(step.event).toBe('reveal');
    state = step.state;
    expect(state.phase).toBe('reveal');
    expect(state.hint).toBe('missed');
    expect(state.hintIngredientIds).toEqual(['beeswax']);
    expect(state.marks[indexOf(state, 'beeswax')]).toBe('missed');
    expect(state.missed).toBe(1);
    expect(tapIngredient(state, indexOf(state, 'pectin')).event).toBe('none');
    expect(nextList(state).event).toBe('none');
    state = run(state, REVEAL_MS - 100);
    expect(state.phase).toBe('reveal');
    state = finishReveal(state);
    expect(state.phase).toBe('running');
    expect(currentList(state)?.id).toBe('choco-drops');
    expect(state.elapsedMs).toBe(elapsed);
    expect(state.marks.every((mark) => mark === 'open')).toBe(true);
  });

  it('Zwei übersehen: Gelatine und Bienenwachs', () => {
    const { state } = nextList(running());
    expect(state.hintIngredientIds).toEqual(['gelatine', 'beeswax']);
    expect(state.missed).toBe(2);
  });

  it('Tipps und Blättern wirken in Pause und nach dem Ende nicht', () => {
    const paused = pause(running());
    expect(tapIngredient(paused, 0).event).toBe('none');
    expect(nextList(paused).event).toBe('none');
    const over = playAll(running());
    expect(over.phase).toBe('over');
    expect(tapIngredient(over, 0).event).toBe('none');
    expect(nextList(over).event).toBe('none');
    expect(advance(over, 100).state).toBe(over);
  });

  it('Aufdecken auf der letzten Liste führt zum Ende „Alles gelesen!“', () => {
    let state = running();
    state = { ...state, order: ['coconut-curry', 'choco-drops'] as readonly string[] } as HiddenObjectState;
    state = { ...state, listIndex: 1, marks: (currentList({ ...state, listIndex: 1 })?.ingredients ?? []).map(() => 'open') };
    const step = nextList(state);
    expect(step.event).toBe('reveal');
    const after = finishReveal(step.state);
    expect(after.phase).toBe('over');
    expect(after.endReason).toBe('done');
  });
});

describe('Sterne aus Gefundenen und Fehlgriffen', () => {
  it('Alles gefunden, kein Fehlgriff → 3 Sterne, Gelassenheit +5, keine Karte', () => {
    const result = toResult(playAll(running()));
    expect(result).toEqual({ stars: 3, lifeValueChanges: { serenity: 5 }, cardIds: [] });
  });

  it('Ein Fehlgriff → 2 Sterne', () => {
    expect(toResult(playAll(running(), [], ['pectin'])).stars).toBe(2);
  });

  it('Eins übersehen → 2 Sterne', () => {
    expect(toResult(playAll(running(), ['gelatine'])).stars).toBe(2);
  });

  it('Knapp bestanden: 3 gefunden, 1 Fehlgriff → 1 Stern', () => {
    const state = playAll(running(), ['gelatine', 'beeswax', 'shellac'], ['pectin']);
    expect([state.found, state.mistakes]).toEqual([3, 1]);
    expect(toResult(state).stars).toBe(1);
  });

  it('Alles angetippt → 0 Sterne', () => {
    let state = running();
    while (state.phase === 'running') {
      for (let index = 0; index < state.marks.length; index += 1) state = tapIngredient(state, index).state;
      state = next(state);
    }
    expect(toResult(state).stars).toBe(0);
  });

  it('Ergebnis gibt es erst nach dem Ende', () => {
    expect(() => toResult(running())).toThrow();
  });
});

describe('Gelassenheit im Kleingedruckten', () => {
  it('Gelassen gelesen: 0 übersehen, 1 Fehlgriff → +5, nichts für Budget oder Beziehungen', () => {
    const result = toResult(playAll(running(), [], ['pectin']));
    expect(result.lifeValueChanges).toEqual({ serenity: 5 });
  });

  it('Ein bisschen übersehen: 1 übersehen, 1 Fehlgriff → keine Änderung (0 fehlt)', () => {
    const result = toResult(playAll(running(), ['shellac'], ['pectin']));
    expect(result.lifeValueChanges).toEqual({});
  });

  it('Viele Fehler: 1 übersehen, 2 Fehlgriffe → −5', () => {
    const result = toResult(playAll(running(), ['shellac'], ['pectin', 'cocoa-butter']));
    expect(result.lifeValueChanges).toEqual({ serenity: -5 });
  });

  it('Zeit abgelaufen ohne Fehlgriff → −5', () => {
    const state = run(running(), 80_000);
    expect(state.endReason).toBe('time');
    expect(state.mistakes).toBe(0);
    expect(toResult(state).lifeValueChanges).toEqual({ serenity: -5 });
  });
});

describe('Wissenskarten nach Übersehenem', () => {
  it('Gelatine übersehen → genau gelatine', () => {
    expect(toResult(playAll(running(), ['gelatine'])).cardIds).toEqual(['gelatine']);
  });

  it('Bienenwachs und Schellack übersehen → glazing-agents genau einmal', () => {
    expect(toResult(playAll(running(), ['beeswax', 'shellac'])).cardIds).toEqual(['glazing-agents']);
  });

  it('Zuordnung: Molkenpulver, Laktose, Karmin in dieser Reihenfolge', () => {
    let state = running();
    state = { ...state, order: ['protein-bar', 'paprika-chips', 'raspberry-pudding', 'fruit-gums', 'choco-drops', 'coconut-curry'] };
    state = { ...state, marks: (currentList(state)?.ingredients ?? []).map(() => 'open') };
    const result = toResult(playAll(state, ['whey-powder', 'lactose', 'carmine']));
    expect(result.cardIds).toEqual(['whey-is-milk', 'lactose', 'carmine']);
  });

  it('Laktose übersehen → lactose', () => {
    expect(toResult(playAll(running(), ['lactose'])).cardIds).toEqual(['lactose']);
  });

  it('Nur Fehlgriffe: 6 gefunden, 2 Fehlgriffe → keine Karte', () => {
    const state = playAll(running(), [], ['pectin', 'sea-salt']);
    expect(state.found).toBe(6);
    expect(state.mistakes).toBeGreaterThanOrEqual(2);
    expect(toResult(state).cardIds).toEqual([]);
  });

  it('Jedes Ergebnis besteht validateMinigameResult mit den echten Karten', () => {
    const cases = [[], ['gelatine'], ['beeswax', 'shellac', 'carmine', 'whey-powder', 'lactose', 'gelatine']];
    for (const skip of cases) {
      expect(validateMinigameResult(toResult(playAll(running(), skip)), KNOWN_CARDS).ok).toBe(true);
    }
    expect(validateMinigameResult(toResult(run(running(), 80_000)), KNOWN_CARDS).ok).toBe(true);
  });
});

describe('Raster der Felder', () => {
  it('jede Liste von jonas-02: höchstens 4 Reihen, letzte Reihe im Etikett', () => {
    for (const list of jonas02.hiddenObject.lists) {
      const rows = Math.ceil(list.ingredients.length / 2);
      expect(rows, list.id).toBeLessThanOrEqual(MAX_CHIP_ROWS);
      const last = chipRect(list.ingredients.length - 1);
      expect(last.y + last.height, list.id).toBeLessThanOrEqual(LABEL.bottom);
      expect(chipRect(0).y).toBeGreaterThanOrEqual(LABEL.top);
    }
    const eighth = chipRect(7);
    expect(eighth.y + eighth.height).toBeLessThanOrEqual(LABEL.bottom);
  });

  it('Tippfläche eines Feldes: 320 × 110, mindestens 100 × 100', () => {
    expect([CHIP_WIDTH, CHIP_HEIGHT]).toEqual([320, 110]);
    expect(Math.min(CHIP_WIDTH, CHIP_HEIGHT)).toBeGreaterThanOrEqual(100);
  });

  it('Felder berühren sich nicht: Spalten 30–350 und 370–690, Lücke 20, Reihenabstand 15', () => {
    const left = chipRect(0);
    const right = chipRect(1);
    const below = chipRect(2);
    expect([left.x, left.x + left.width]).toEqual([30, 350]);
    expect([right.x, right.x + right.width]).toEqual([370, 690]);
    expect(right.x - (left.x + left.width)).toBe(CHIP_GAP_X);
    expect(CHIP_GAP_X).toBeGreaterThanOrEqual(20);
    expect(below.y - (left.y + left.height)).toBe(CHIP_GAP_Y);
    expect(CHIP_GAP_Y).toBeGreaterThanOrEqual(15);
    expect(CHIP_COLUMNS).toEqual([190, 530]);
    expect(left.x).toBeGreaterThanOrEqual(LABEL.left);
    expect(right.x + right.width).toBeLessThanOrEqual(LABEL.right);
  });
});

describe('Regeln ohne Laufzeit-Import aus src/content', () => {
  it('rules.ts importiert aus src/content nur Typen und nichts aus Phaser', () => {
    const source = readFileSync(fileURLToPath(new URL('../../src/minigames/hiddenObject/rules.ts', import.meta.url)), 'utf8');
    const imports = source.match(/^import[^;]*;/gm) ?? [];
    expect(imports.length).toBeGreaterThan(0);
    for (const line of imports) {
      if (/content['"]/.test(line)) expect(line).toMatch(/^import type /);
      expect(line).not.toMatch(/phaser/i);
    }
  });
});
