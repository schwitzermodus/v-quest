import { describe, expect, it } from 'vitest';
import { bookResult, createInitialState, type GameState } from '../../../src/core/gameState';
import { parseSaveData, SAVE_VERSION, toSaveData } from '../../../src/core/saveFormat';

const PATH = ['jonas-01', 'jonas-02'];

function playedState(): GameState {
  let state = createInitialState();
  for (const step of [
    { characterId: 'jonas', stationId: 'jonas-01', stars: 3, lifeValueChanges: { budget: -5 } },
    { characterId: 'jonas', stationId: 'jonas-02', stars: 0, lifeValueChanges: { serenity: 10 } },
    { characterId: 'mia', stationId: 'mia-01', stars: 1 },
  ]) {
    const path = step.characterId === 'mia' ? ['mia-01'] : PATH;
    const result = bookResult(state, { ...step, path });
    if (!result.ok) throw new Error(result.reason);
    state = result.state;
  }
  return state;
}

function validSave(): Record<string, unknown> {
  return {
    version: 1,
    characters: {
      jonas: {
        lifeValues: { relationships: 50, budget: 45, serenity: 60 },
        stars: { 'jonas-01': 3, 'jonas-02': 0 },
      },
    },
  };
}

describe('Spielstandformat', () => {
  it('Version ist 1', () => {
    expect(SAVE_VERSION).toBe(1);
    expect(toSaveData(createInitialState())).toEqual({ version: 1, characters: {}, seenCards: [] });
  });

  it('Hin- und Rückweg über JSON ohne Verlust', () => {
    const state = playedState();
    const restored = parseSaveData(JSON.parse(JSON.stringify(toSaveData(state))));
    expect(restored).toEqual(state);
  });

  it('gültiges Format Version 1 wird gelesen', () => {
    expect(parseSaveData(validSave())).toEqual({
      characters: {
        jonas: {
          lifeValues: { relationships: 50, budget: 45, serenity: 60 },
          stars: { 'jonas-01': 3, 'jonas-02': 0 },
        },
      },
      seenCards: [],
    });
  });

  it('unbekannte zusätzliche Felder werden ignoriert', () => {
    const data = validSave();
    data.extra = true;
    expect(parseSaveData(data)).toEqual(parseSaveData(validSave()));
  });

  it.each([null, undefined, 'text', 42, [], true])('kein JSON-Objekt (%j) ergibt null', (data) => {
    expect(parseSaveData(data)).toBeNull();
  });

  it.each([0, 2, '1', undefined])('Version %j ergibt null', (version) => {
    expect(parseSaveData({ ...validSave(), version })).toBeNull();
  });

  const invalidJonas: [string, Record<string, unknown>][] = [
    ['Lebenswert 150', { lifeValues: { relationships: 150, budget: 45, serenity: 60 } }],
    ['Lebenswert −1', { lifeValues: { relationships: -1, budget: 45, serenity: 60 } }],
    ['Lebenswert 45,5', { lifeValues: { relationships: 50, budget: 45.5, serenity: 60 } }],
    ['fehlender Lebenswert', { lifeValues: { relationships: 50, budget: 45 } }],
    ['Lebenswert als Text', { lifeValues: { relationships: '50', budget: 45, serenity: 60 } }],
    ['Sternzahl 7', { stars: { 'jonas-01': 7 } }],
    ['Sternzahl 1,5', { stars: { 'jonas-01': 1.5 } }],
    ['Sterne als Text', { stars: { 'jonas-01': '3' } }],
    ['Sterne als Liste', { stars: [3] }],
    ['fehlende Sterne', { stars: undefined }],
  ];

  it.each(invalidJonas)('%s ergibt null', (_name, patch) => {
    const data = validSave();
    const characters = data.characters as Record<string, Record<string, unknown>>;
    data.characters = { jonas: { ...characters.jonas, ...patch } };
    expect(parseSaveData(data)).toBeNull();
  });

  it('Figur als Zahl ergibt null', () => {
    expect(parseSaveData({ version: 1, characters: { jonas: 1 } })).toBeNull();
  });

  it('Figuren als Liste ergibt null', () => {
    expect(parseSaveData({ version: 1, characters: [] })).toBeNull();
  });
});

describe('Gesehene Karten im Spielstand', () => {
  it('fehlendes Feld: Spielstand lädt ohne gesehene Karten', () => {
    expect(parseSaveData(validSave())?.seenCards).toEqual([]);
  });

  it('gültige Karten werden gelesen', () => {
    expect(parseSaveData({ ...validSave(), seenCards: ['b', 'a'] })?.seenCards).toEqual(['b', 'a']);
  });

  it.each([
    ['Zahl', 5],
    ['Zeichenkette statt Liste', 'a'],
    ['Zahl in der Liste', [1]],
    ['leere Zeichenkette', ['']],
    ['Wiederholung', ['a', 'a']],
    ['null', null],
  ])('ungültige Karten (%s) ergeben null', (_name, seenCards) => {
    expect(parseSaveData({ ...validSave(), seenCards })).toBeNull();
  });

  it('Rundlauf: Ergebnis mit a, a, b verbuchen, speichern, lesen ergibt a, b statt null', () => {
    const result = bookResult(createInitialState(), {
      characterId: 'jonas',
      path: PATH,
      stationId: 'jonas-01',
      stars: 2,
      cardIds: ['a', 'a', 'b'],
    });
    if (!result.ok) throw new Error(result.reason);
    const restored = parseSaveData(JSON.parse(JSON.stringify(toSaveData(result.state))));
    expect(restored).toEqual(result.state);
    expect(restored?.seenCards).toEqual(['a', 'b']);
  });
});
