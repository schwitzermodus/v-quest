import { describe, expect, it } from 'vitest';
import {
  bookResult,
  createInitialState,
  getCharacter,
  type BookRejectionReason,
  type GameState,
  type ResultInput,
} from '../../../src/core/gameState';
import { getStationStars, isUnlocked, totalStars } from '../../../src/core/progress';

const PATH = ['jonas-01', 'jonas-02', 'jonas-03'];

function deepFreeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null) {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
}

function input(overrides: Partial<ResultInput> = {}): ResultInput {
  return { characterId: 'jonas', path: PATH, stationId: 'jonas-01', stars: 2, ...overrides };
}

/** Verbucht nacheinander und prüft dabei, dass kein übergebener Zustand verändert wird. */
function book(state: GameState, ...inputs: ResultInput[]): GameState {
  return inputs.reduce((current, next) => {
    const snapshot = structuredClone(current);
    const result = bookResult(deepFreeze(current), next);
    expect(current).toEqual(snapshot);
    if (!result.ok) throw new Error(`Unerwartet abgelehnt: ${result.reason}`);
    return result.state;
  }, state);
}

function expectRejected(state: GameState, result: ResultInput, reason: BookRejectionReason): void {
  const snapshot = structuredClone(state);
  expect(bookResult(deepFreeze(state), result)).toEqual({ ok: false, reason });
  expect(state).toEqual(snapshot);
}

describe('Figuren und Startwerte', () => {
  it('neue Figur hat 50/50/50 und keine Sterne, ohne einen Eintrag anzulegen', () => {
    const state = deepFreeze(createInitialState());
    expect(getCharacter(state, 'jonas')).toEqual({
      lifeValues: { relationships: 50, budget: 50, serenity: 50 },
      stars: {},
    });
    expect(state.characters).toEqual({});
  });

  it('Figuren sind getrennt: Jonas Budget −20 → 30, Mia bleibt 50', () => {
    const state = book(createInitialState(), input({ lifeValueChanges: { budget: -20 } }));
    expect(getCharacter(state, 'jonas').lifeValues.budget).toBe(30);
    expect(getCharacter(state, 'mia').lifeValues.budget).toBe(50);
  });
});

describe('Sterne und bestes Ergebnis', () => {
  it('gültige Sterne: 2 Sterne an Station 1', () => {
    const state = book(createInitialState(), input({ stars: 2 }));
    expect(getCharacter(state, 'jonas').stars['jonas-01']).toBe(2);
  });

  it('Verbesserung: 1 → 3 Sterne', () => {
    const state = book(createInitialState(), input({ stars: 1 }), input({ stars: 3 }));
    expect(getCharacter(state, 'jonas').stars['jonas-01']).toBe(3);
  });

  it('schlechterer Versuch: 2 Sterne bleiben nach 1 Stern', () => {
    const state = book(createInitialState(), input({ stars: 2 }), input({ stars: 1 }));
    expect(getCharacter(state, 'jonas').stars['jonas-01']).toBe(2);
  });

  it('nicht gespielt ist von 0 Sternen unterscheidbar', () => {
    let state = book(createInitialState(), input({ stars: 1 }));
    expect(getStationStars(getCharacter(state, 'jonas').stars, 'jonas-02')).toBeUndefined();
    state = book(state, input({ stationId: 'jonas-02', stars: 0 }));
    expect(getStationStars(getCharacter(state, 'jonas').stars, 'jonas-02')).toBe(0);
  });

  it('Wiederholen: Station 1 erneut, Station 2 bleibt offen', () => {
    const state = book(
      createInitialState(),
      input({ stars: 2 }),
      input({ stationId: 'jonas-02', stars: 1 }),
      input({ stars: 1 }),
    );
    const { stars } = getCharacter(state, 'jonas');
    expect(stars).toEqual({ 'jonas-01': 2, 'jonas-02': 1 });
    expect(isUnlocked(stars, PATH, 'jonas-02')).toBe(true);
  });

  it('Sternesumme 3 + 1 + 0 = 4, neue Figur 0', () => {
    const state = book(
      createInitialState(),
      input({ stars: 3 }),
      input({ stationId: 'jonas-02', stars: 1 }),
      input({ stationId: 'jonas-03', stars: 0 }),
    );
    expect(totalStars(getCharacter(state, 'jonas').stars)).toBe(4);
    expect(totalStars(getCharacter(state, 'mia').stars)).toBe(0);
  });
});

describe('Ergebnis als Ganzes verbuchen', () => {
  it('erfolgreicher Versuch: 3 Sterne, Budget −5, Gelassenheit +10', () => {
    const state = book(
      createInitialState(),
      input({ stars: 3, lifeValueChanges: { budget: -5, serenity: 10 } }),
    );
    expect(getCharacter(state, 'jonas')).toEqual({
      lifeValues: { relationships: 50, budget: 45, serenity: 60 },
      stars: { 'jonas-01': 3 },
    });
  });

  it('nicht bestandener Versuch: Lebenswerte wirken, Station 2 bleibt gesperrt', () => {
    const state = book(createInitialState(), input({ stars: 0, lifeValueChanges: { serenity: -10 } }));
    const jonas = getCharacter(state, 'jonas');
    expect(jonas.lifeValues.serenity).toBe(40);
    expect(isUnlocked(jonas.stars, PATH, 'jonas-02')).toBe(false);
  });

  it('Lebenswerte wirken auch bei Wiederholungen', () => {
    const state = book(
      createInitialState(),
      input({ stars: 3, lifeValueChanges: { budget: -5 } }),
      input({ stars: 1, lifeValueChanges: { budget: -5 } }),
    );
    expect(getCharacter(state, 'jonas').lifeValues.budget).toBe(40);
  });

  it('kein Game Over: Gelassenheit 0, −10 und 2 Sterne werden verbucht', () => {
    const atZero = book(createInitialState(), input({ stars: 1, lifeValueChanges: { serenity: -50 } }));
    const state = book(atZero, input({ stars: 2, lifeValueChanges: { serenity: -10 } }));
    const jonas = getCharacter(state, 'jonas');
    expect(jonas.lifeValues.serenity).toBe(0);
    expect(jonas.stars['jonas-01']).toBe(2);
  });
});

describe('Ablehnungen', () => {
  const played = book(createInitialState(), input({ stars: 2, lifeValueChanges: { budget: -10 } }));

  it.each([4, -1, 1.5])('ungültige Sternzahl %s', (stars) => {
    expectRejected(played, input({ stars }), 'invalid-stars');
  });

  it('gesperrte Station', () => {
    expectRejected(played, input({ stationId: 'jonas-03' }), 'station-locked');
  });

  it('Station nicht im Pfad', () => {
    expectRejected(played, input({ stationId: 'mia-01' }), 'unknown-station');
  });

  it('unbekannter Lebenswert', () => {
    expectRejected(played, input({ lifeValueChanges: { luck: 5 } }), 'invalid-life-value-change');
  });

  it.each([Infinity, NaN])('Budget %s', (budget) => {
    expectRejected(played, input({ lifeValueChanges: { budget } }), 'invalid-life-value-change');
  });

  it.each(['', '   '])('leere Figuren-ID %j', (characterId) => {
    expectRejected(played, input({ characterId }), 'invalid-character');
  });

  it('fehlende Figuren-ID', () => {
    const withoutCharacter = { path: PATH, stationId: 'jonas-01', stars: 2 };
    expectRejected(played, withoutCharacter as unknown as ResultInput, 'invalid-character');
  });

  it('mehrere Fehler: 4 Sterne an gesperrter Station → invalid-stars', () => {
    expectRejected(played, input({ stationId: 'jonas-03', stars: 4 }), 'invalid-stars');
  });

  it('mehrere Fehler: leere Figur plus ungültige Sterne → invalid-character', () => {
    expectRejected(played, input({ characterId: '', stars: 4 }), 'invalid-character');
  });

  it('mehrere Fehler: ungültige Änderung an unbekannter Station → invalid-life-value-change', () => {
    expectRejected(
      played,
      input({ stationId: 'mia-01', lifeValueChanges: { luck: 1 } }),
      'invalid-life-value-change',
    );
  });
});

describe('Gesehene Wissenskarten', () => {
  it('neue Karte: whey-is-milk gilt als gesehen', () => {
    const state = book(createInitialState(), input({ cardIds: ['whey-is-milk'] }));
    expect(state.seenCards).toEqual(['whey-is-milk']);
  });

  it('wiederholte Karte: je einmal, in der Reihenfolge des ersten Sehens', () => {
    const state = book(
      createInitialState(),
      input({ cardIds: ['whey-is-milk'] }),
      input({ cardIds: ['whey-is-milk', 'vegan-label'] }),
    );
    expect(state.seenCards).toEqual(['whey-is-milk', 'vegan-label']);
  });

  it('doppelte Karte im selben Ergebnis: genau einmal', () => {
    const state = book(createInitialState(), input({ cardIds: ['a', 'a', 'b', 'a'] }));
    expect(state.seenCards).toEqual(['a', 'b']);
  });

  it('ohne Karten bleiben die gesehenen Karten unverändert', () => {
    const state = book(createInitialState(), input({ cardIds: ['a'] }), input());
    expect(state.seenCards).toEqual(['a']);
  });

  it('gesehene Karten gelten für alle Figuren', () => {
    const state = book(
      createInitialState(),
      input({ cardIds: ['a'] }),
      input({ characterId: 'mia', path: ['mia-01'], stationId: 'mia-01', cardIds: ['b'] }),
    );
    expect(state.seenCards).toEqual(['a', 'b']);
  });

  it('abgelehntes Ergebnis nimmt keine Karten auf', () => {
    expectRejected(
      createInitialState(),
      input({ stationId: 'jonas-02', cardIds: ['whey-is-milk'] }),
      'station-locked',
    );
  });

  it.each([[['']], [[5]], ['a'], [[null]]])('ungültige Karten %j', (cardIds) => {
    const played = book(createInitialState(), input({ cardIds: ['x'] }));
    expectRejected(played, input({ cardIds: cardIds as unknown as string[] }), 'invalid-cards');
  });

  it('Reihenfolge der Gründe: ungültige Karten vor unbekannter Station, nach ungültiger Änderung', () => {
    const state = createInitialState();
    expectRejected(state, input({ stationId: 'mia-01', cardIds: [''] }), 'invalid-cards');
    expectRejected(state, input({ lifeValueChanges: { luck: 1 }, cardIds: [''] }), 'invalid-life-value-change');
  });
});
