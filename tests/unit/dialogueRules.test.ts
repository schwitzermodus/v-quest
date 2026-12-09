import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import type { DialogueData } from '../../src/content';
import type { LifeValues } from '../../src/core';
import { validateMinigameResult } from '../../src/minigames/result';
import {
  answer,
  ANSWER_GAP,
  answerRect,
  createConfig,
  createRound,
  currentAnswers,
  lifeValueChangesOf,
  next,
  pause,
  resume,
  start,
  starsOf,
  startMoodOf,
  thinkMsOf,
  tick,
  toResult,
  type DialogueState,
} from '../../src/minigames/dialogue/rules';
import sundayLunch from '../../src/content/data/dialogues/jonas-04-sunday-lunch.json';

const DIALOGUE = sundayLunch as DialogueData;
/** In den Daten: Antwort 1 freundlich (+20), 2 ausweichend (0), 3 belehrend (−15). */
const FRIENDLY = 'answer-1';
const EVASIVE = 'answer-2';
const LECTURING = 'answer-3';

function values(relationships = 50, serenity = 50): LifeValues {
  return { relationships, budget: 50, serenity };
}

function round(seed = 7, lifeValues = values()): DialogueState {
  return start(createRound(createConfig(DIALOGUE, lifeValues), seed));
}

/** Läuft `ms` Spielzeit in Schritten zu 100 ms. */
function run(state: DialogueState, ms: number): DialogueState {
  let current = state;
  for (let t = 0; t < ms; t += 100) current = tick(current, 100).state;
  return current;
}

/** Spielt alle Runden mit den genannten Antworten (`null` = Zeit läuft ab) und beendet die Runde. */
function playAll(choices: readonly (string | null)[], state = round()): DialogueState {
  let current = state;
  for (const choice of choices) {
    current = choice === null ? run(current, current.leftMs) : answer(current, choice).state;
    expect(current.phase).toBe('reacting');
    current = next(current).state;
  }
  expect(current.phase).toBe('done');
  return current;
}

describe('Stimmungsbalken', () => {
  it('Startstimmung: Beziehungen 0, 9, 50, 100 → 40, 40, 45, 50', () => {
    expect([0, 9, 50, 100].map(startMoodOf)).toEqual([40, 40, 45, 50]);
    expect(round(7, values(50)).mood).toBe(45);
  });

  it('Antwort mit +20: Stimmung 45 → 65', () => {
    expect(answer(round(), FRIENDLY).state.mood).toBe(65);
  });

  it('Begrenzung: 95 + 20 → 100, 10 − 15 → 0', () => {
    expect(answer({ ...round(), mood: 95 }, FRIENDLY).state.mood).toBe(100);
    expect(answer({ ...round(), mood: 10 }, LECTURING).state.mood).toBe(0);
  });
});

describe('Ablauf', () => {
  it('Einführung: keine Antwort wirkt, die Uhr steht', () => {
    const intro = createRound(createConfig(DIALOGUE, values()), 7);
    expect(intro.phase).toBe('intro');
    expect(answer(intro, FRIENDLY).event).toBe('none');
    expect(tick(intro, 100).state.leftMs).toBe(intro.leftMs);
    expect(start(intro).phase).toBe('asking');
  });

  it('Antwort: Reaktion mit gewählter Antwort, Felder gesperrt, nur Weiter wirkt', () => {
    const state = answer(round(), EVASIVE).state;
    expect(state).toMatchObject({ phase: 'reacting', reaction: 'answer', chosenId: EVASIVE, mood: 45, slips: 0 });
    expect(next(state).state).toMatchObject({ phase: 'asking', roundIndex: 1, chosenId: null, reaction: null });
  });

  it('Doppeltipp: der zweite Tipp ändert nichts', () => {
    const once = answer(round(), FRIENDLY).state;
    const twice = answer(once, FRIENDLY);
    expect(twice.event).toBe('none');
    expect(twice.state).toBe(once);
    expect(answer(once, LECTURING).state.mood).toBe(65);
  });

  it('Unbekannte Antwort wirkt nicht', () => {
    expect(answer(round(), 'answer-9').event).toBe('none');
  });
});

describe('Bedenkzeit', () => {
  it('Zeit nach Gelassenheit: 0, 50, 100 → 20, 25, 30 Sekunden', () => {
    expect([0, 50, 100].map(thinkMsOf)).toEqual([20_000, 25_000, 30_000]);
    expect(round(7, values(50, 0)).leftMs).toBe(20_000);
  });

  it('Uhr steht in der Reaktion: 60 s ohne Weiter ändern nichts', () => {
    const reacting = answer(round(), LECTURING).state;
    const later = run(reacting, 60_000);
    expect(later).toEqual(reacting);
  });

  it('Zeit abgelaufen: Stille, Stimmung −10, ein Patzer, keine Karte, Weiter zur nächsten Runde', () => {
    let state = round();
    state = next(answer(state, FRIENDLY).state).state; // Runde 2 hat eine Karte
    const before = state.mood;
    const almost = run(state, state.leftMs - 100);
    expect(almost.phase).toBe('asking');
    const step = tick(almost, 100);
    expect(step.event).toBe('silence');
    expect(step.state).toMatchObject({ phase: 'reacting', reaction: 'silence', mood: before - 10, slips: 1, chosenId: null, leftMs: 0 });
    expect(step.state.cardIds).toEqual([]);
    expect(answer(step.state, LECTURING).event).toBe('none');
    expect(next(step.state).state).toMatchObject({ phase: 'asking', roundIndex: 2, leftMs: 25_000 });
  });

  it('Ruckler: ein großer Zeitschritt zählt höchstens 100 ms', () => {
    expect(tick(round(), 5_000).state.leftMs).toBe(24_900);
    expect(tick(round(), Number.NaN).state.leftMs).toBe(25_000);
  });

  it('Pause: 30 s Pause ändern die Restzeit nicht, danach läuft sie weiter', () => {
    const running = run(round(), 3_000);
    const paused = pause(running);
    expect(paused.phase).toBe('paused');
    expect(run(paused, 30_000).leftMs).toBe(running.leftMs);
    expect(answer(paused, FRIENDLY).event).toBe('none');
    const resumed = resume(paused);
    expect(resumed.phase).toBe('asking');
    expect(tick(resumed, 100).state.leftMs).toBe(running.leftMs - 100);
  });

  it('Keine Pause in Einführung und Reaktion', () => {
    const intro = createRound(createConfig(DIALOGUE, values()), 7);
    expect(pause(intro)).toBe(intro);
    const reacting = answer(round(), FRIENDLY).state;
    expect(pause(reacting)).toBe(reacting);
  });

  it('Das Spiel endet nie vor der fünften Runde, auch nicht bei Stimmung 0', () => {
    let state = round();
    for (let i = 0; i < 4; i++) {
      state = run(state, 30_000);
      state = next({ ...state, mood: 0 }).state;
      expect(state.phase).toBe('asking');
    }
  });
});

describe('Feste Reihenfolge per Startwert', () => {
  it('Gleicher Startwert: gleiche Reihenfolge in jeder Runde', () => {
    expect(createRound(createConfig(DIALOGUE, values()), 7).order).toEqual(createRound(createConfig(DIALOGUE, values()), 7).order);
  });

  it('Verschiedene Startwerte 1–20: mindestens zwei Reihenfolgen in Runde 1, jede Runde zeigt alle drei Antworten', () => {
    const firsts = new Set<string>();
    for (let seed = 1; seed <= 20; seed++) {
      const state = createRound(createConfig(DIALOGUE, values()), seed);
      firsts.add(JSON.stringify(state.order[0]));
      for (const order of state.order) expect([...order].sort()).toEqual([0, 1, 2]);
    }
    expect(firsts.size).toBeGreaterThanOrEqual(2);
  });

  it('Runden in der Reihenfolge der Daten', () => {
    let state = round(3);
    const prompts: string[] = [];
    for (let i = 0; i < 5; i++) {
      prompts.push(DIALOGUE.rounds[state.roundIndex]?.promptKey ?? '');
      state = next(answer(state, EVASIVE).state).state;
    }
    expect(prompts).toEqual(DIALOGUE.rounds.map((entry) => entry.promptKey));
  });

  it('currentAnswers liefert die drei Antworten mit IDs in der Reihenfolge der Felder', () => {
    const state = round(7);
    const ids = currentAnswers(state).map((entry) => entry.id);
    expect(ids).toEqual((state.order[0] ?? []).map((index) => `answer-${index + 1}`));
  });
});

describe('Sterne aus der Endstimmung', () => {
  it.each([
    [100, 3],
    [90, 3],
    [89, 2],
    [65, 2],
    [64, 1],
    [40, 1],
    [39, 0],
    [0, 0],
  ] as const)('Stimmung %i → %i Sterne', (mood, stars) => {
    expect(starsOf(mood)).toBe(stars);
  });

  it('Nur ausweichend: Beziehungen 50 → Stimmung 45, 1 Stern', () => {
    const end = playAll([EVASIVE, EVASIVE, EVASIVE, EVASIVE, EVASIVE]);
    expect(end.mood).toBe(45);
    expect(toResult(end).stars).toBe(1);
  });

  it('Immer freundlich: Beziehungen 50 → Stimmung 100, 3 Sterne', () => {
    const end = playAll([FRIENDLY, FRIENDLY, FRIENDLY, FRIENDLY, FRIENDLY]);
    expect(end.mood).toBe(100);
    expect(toResult(end).stars).toBe(3);
  });
});

describe('Beziehungen und Gelassenheit im Ergebnis', () => {
  it('Rundum gelungen: 3 Sterne, 0 Patzer → Beziehungen +5, Gelassenheit +5, kein Budget', () => {
    const result = toResult(playAll([FRIENDLY, FRIENDLY, FRIENDLY, FRIENDLY, FRIENDLY]));
    expect(result).toEqual({ stars: 3, lifeValueChanges: { relationships: 5, serenity: 5 }, cardIds: [] });
  });

  it('Holpriger Abend: 0 Sterne, 3 Patzer → Beziehungen −5, Gelassenheit −5', () => {
    expect(lifeValueChangesOf(0, 3)).toEqual({ relationships: -5, serenity: -5 });
    const end = playAll([LECTURING, LECTURING, LECTURING, EVASIVE, EVASIVE]);
    expect(end.mood).toBe(0);
    expect(toResult(end).lifeValueChanges).toEqual({ relationships: -5, serenity: -5 });
  });

  it('Ein Patzer bei 2 Sternen: keine Lebenswert-Änderung', () => {
    expect(lifeValueChangesOf(2, 1)).toEqual({});
    const end = playAll([FRIENDLY, LECTURING, FRIENDLY, EVASIVE, EVASIVE]);
    expect(end).toMatchObject({ mood: 70, slips: 1 });
    expect(toResult(end).lifeValueChanges).toEqual({});
  });

  it('Stille zählt als Patzer: zweimal Zeit abgelaufen, sonst ausweichend → Gelassenheit −5', () => {
    const end = playAll([null, EVASIVE, null, EVASIVE, EVASIVE]);
    expect(end).toMatchObject({ slips: 2, mood: 25 });
    expect(toResult(end).lifeValueChanges).toEqual({ relationships: -5, serenity: -5 });
    expect(toResult(end).cardIds).toEqual([]);
  });

  it('Ergebnis gibt es erst am Ende und es besteht die Prüfung des Rahmens', () => {
    expect(() => toResult(round())).toThrow();
    const result = toResult(playAll([FRIENDLY, LECTURING, FRIENDLY, FRIENDLY, LECTURING]));
    expect(validateMinigameResult(result, new Set(['plant-protein', 'b12-supplement'])).ok).toBe(true);
  });
});

describe('Wissenskarten nach negativen Antworten', () => {
  it('Proteinfrage verpatzt: genau plant-protein', () => {
    expect(toResult(playAll([FRIENDLY, LECTURING, FRIENDLY, FRIENDLY, FRIENDLY])).cardIds).toEqual(['plant-protein']);
  });

  it('Beide Wissensrunden verpatzt: plant-protein, dann b12-supplement', () => {
    expect(toResult(playAll([FRIENDLY, LECTURING, FRIENDLY, FRIENDLY, LECTURING])).cardIds).toEqual(['plant-protein', 'b12-supplement']);
  });

  it('Fehlerfrei: keine Karte; negative Antworten ohne Karte lösen keine aus', () => {
    expect(toResult(playAll([EVASIVE, FRIENDLY, EVASIVE, FRIENDLY, EVASIVE])).cardIds).toEqual([]);
    expect(toResult(playAll([LECTURING, EVASIVE, LECTURING, LECTURING, EVASIVE])).cardIds).toEqual([]);
  });

  it('Karte je einmal, auch wenn sie mehrfach ausgelöst würde', () => {
    const doubled: DialogueData = { ...DIALOGUE, rounds: [DIALOGUE.rounds[1], DIALOGUE.rounds[1]].flatMap((entry) => (entry ? [entry] : [])) };
    const state = start(createRound(createConfig(doubled, values()), 7));
    const end = playAll([LECTURING, LECTURING], state);
    expect(toResult(end).cardIds).toEqual(['plant-protein']);
  });
});

describe('Felder', () => {
  it('drei Felder 640 × 150 untereinander mit 20 Lücke, innerhalb des Spielfelds', () => {
    const rects = [0, 1, 2].map(answerRect);
    for (const rect of rects) {
      expect(rect).toMatchObject({ width: 640, height: 150 });
      expect(rect.x).toBeGreaterThanOrEqual(0);
      expect(rect.x + rect.width).toBeLessThanOrEqual(720);
    }
    expect((rects[1]?.y ?? 0) - ((rects[0]?.y ?? 0) + 150)).toBe(ANSWER_GAP);
    expect(ANSWER_GAP).toBe(20);
  });
});

describe('Regeln ohne Laufzeit-Import aus src/content und src/core', () => {
  it('rules.ts importiert aus src/content und src/core nur Typen und nichts aus Phaser', () => {
    const source = readFileSync(fileURLToPath(new URL('../../src/minigames/dialogue/rules.ts', import.meta.url)), 'utf8');
    const imports = source.match(/^import[^;]*;/gm) ?? [];
    expect(imports.length).toBeGreaterThan(0);
    for (const line of imports) {
      if (/(content|core)['"]/.test(line)) expect(line).toMatch(/^import type /);
      expect(line).not.toMatch(/phaser/i);
    }
  });
});
