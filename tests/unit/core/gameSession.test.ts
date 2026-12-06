import { describe, expect, it } from 'vitest';
import { createInitialState, type ResultInput } from '../../../src/core/gameState';
import { GameSession } from '../../../src/core/gameSession';
import { isUnlocked } from '../../../src/core/progress';
import { InMemorySaveRepository, SAVE_KEY, StorageSaveRepository } from '../../../src/core/saveRepository';
import { FakeStorage } from './fakeStorage';

const PATH = ['jonas-01', 'jonas-02'];

function input(overrides: Partial<ResultInput> = {}): ResultInput {
  return { characterId: 'jonas', path: PATH, stationId: 'jonas-01', stars: 2, ...overrides };
}

function sessionOn(storage: FakeStorage): GameSession {
  return new GameSession(new StorageSaveRepository(storage));
}

function savedData(storage: FakeStorage): unknown {
  const raw = storage.items.get(SAVE_KEY);
  return raw === undefined ? undefined : JSON.parse(raw);
}

describe('GameSession', () => {
  it('erster Aufruf: neuer Spielstand ohne Sterne, Lebenswerte 50', () => {
    const session = sessionOn(new FakeStorage());
    expect(session.state).toEqual(createInitialState());
    expect(session.getCharacter('jonas')).toEqual({
      lifeValues: { relationships: 50, budget: 50, serenity: 50 },
      stars: {},
    });
  });

  it('speichert unmittelbar nach einem verbuchten Ergebnis', () => {
    const storage = new FakeStorage();
    const session = sessionOn(storage);
    const result = session.bookResult(input({ stars: 2, lifeValueChanges: { serenity: 10 } }));
    expect(result).toMatchObject({ ok: true, saved: true });
    expect(savedData(storage)).toEqual({
      version: 1,
      characters: {
        jonas: { lifeValues: { relationships: 50, budget: 50, serenity: 60 }, stars: { 'jonas-01': 2 } },
      },
      seenCards: [],
    });
  });

  it('kein Speichern und keine Änderung bei Ablehnung', () => {
    const storage = new FakeStorage();
    const session = sessionOn(storage);
    session.bookResult(input());
    const before = storage.items.get(SAVE_KEY);
    const stateBefore = session.state;
    const setCallsBefore = storage.setCalls;

    expect(session.bookResult(input({ stars: 4 }))).toEqual({ ok: false, reason: 'invalid-stars' });
    expect(session.bookResult(input({ stationId: 'jonas-03' }))).toEqual({
      ok: false,
      reason: 'unknown-station',
    });
    expect(storage.setCalls).toBe(setCallsBefore);
    expect(storage.items.get(SAVE_KEY)).toBe(before);
    expect(session.state).toBe(stateBefore);
  });

  it('Neuladen: zweite Session auf demselben Speicher hat Sterne, Budget und offene Station', () => {
    const storage = new FakeStorage();
    sessionOn(storage).bookResult(input({ stars: 3, lifeValueChanges: { budget: -5 } }));

    const reloaded = sessionOn(storage);
    const jonas = reloaded.getCharacter('jonas');
    expect(jonas.stars['jonas-01']).toBe(3);
    expect(jonas.lifeValues.budget).toBe(45);
    expect(isUnlocked(jonas.stars, PATH, 'jonas-02')).toBe(true);
  });

  it.each([
    ['unlesbar', '{kaputt'],
    ['Lebenswert 150', '{"version":1,"characters":{"jonas":{"lifeValues":{"relationships":150,"budget":50,"serenity":50},"stars":{}}}}'],
    ['Sternzahl 7', '{"version":1,"characters":{"jonas":{"lifeValues":{"relationships":50,"budget":50,"serenity":50},"stars":{"jonas-01":7}}}}'],
    ['unbekannte Version', '{"version":99,"characters":{}}'],
  ])('beschädigter Spielstand (%s): neuer Spielstand, beim nächsten Ergebnis ersetzt', (_name, raw) => {
    const storage = new FakeStorage();
    storage.items.set(SAVE_KEY, raw);
    const session = sessionOn(storage);
    expect(session.state).toEqual(createInitialState());

    session.bookResult(input({ stars: 1 }));
    expect(savedData(storage)).toMatchObject({ version: 1, characters: { jonas: { stars: { 'jonas-01': 1 } } } });
  });

  it('Speichern schlägt fehl: Ergebnis bleibt in der Sitzung verbucht', () => {
    const storage = new FakeStorage();
    storage.failSet = true;
    const session = sessionOn(storage);

    const result = session.bookResult(input({ stars: 1 }));
    expect(result).toMatchObject({ ok: true, saved: false });
    expect(session.getCharacter('jonas').stars['jonas-01']).toBe(1);

    expect(session.bookResult(input({ stationId: 'jonas-02', stars: 2 }))).toMatchObject({ ok: true });
    expect(session.getCharacter('jonas').stars).toEqual({ 'jonas-01': 1, 'jonas-02': 2 });
  });
});

describe('GameSession mit Karten', () => {
  it('Karten überleben das Neuladen', () => {
    const repository = new InMemorySaveRepository();
    new GameSession(repository).bookResult(input({ cardIds: ['whey-is-milk'] }));
    expect(new GameSession(repository).state.seenCards).toEqual(['whey-is-milk']);
  });

  it('alter Spielstand ohne Feld lädt mit Sternen und ohne Karten', () => {
    const storage = new FakeStorage();
    storage.items.set(
      SAVE_KEY,
      '{"version":1,"characters":{"jonas":{"lifeValues":{"relationships":50,"budget":45,"serenity":50},"stars":{"jonas-01":3}}}}',
    );
    const session = sessionOn(storage);
    expect(session.getCharacter('jonas').stars['jonas-01']).toBe(3);
    expect(session.state.seenCards).toEqual([]);
  });

  it('ungültige Karten im Spielstand: neuer Spielstand', () => {
    const storage = new FakeStorage();
    storage.items.set(SAVE_KEY, '{"version":1,"characters":{},"seenCards":["a","a"]}');
    expect(sessionOn(storage).state).toEqual(createInitialState());
  });

  it('abgelehntes Ergebnis mit Karten speichert nichts', () => {
    const storage = new FakeStorage();
    const session = sessionOn(storage);
    expect(session.bookResult(input({ stationId: 'jonas-02', cardIds: ['a'] }))).toEqual({
      ok: false,
      reason: 'station-locked',
    });
    expect(storage.setCalls).toBe(0);
    expect(session.state.seenCards).toEqual([]);
  });
});
