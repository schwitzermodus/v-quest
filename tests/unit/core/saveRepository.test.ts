import { describe, expect, it, vi } from 'vitest';
import { bookResult, createInitialState, type GameState } from '../../../src/core/gameState';
import {
  InMemorySaveRepository,
  SAVE_KEY,
  StorageSaveRepository,
} from '../../../src/core/saveRepository';
import { FakeStorage } from './fakeStorage';

function jonasState(): GameState {
  const result = bookResult(createInitialState(), {
    characterId: 'jonas',
    path: ['jonas-01', 'jonas-02'],
    stationId: 'jonas-01',
    stars: 3,
    lifeValueChanges: { budget: -5 },
  });
  if (!result.ok) throw new Error(result.reason);
  return result.state;
}

describe('StorageSaveRepository', () => {
  it('speichert unter vquest.save', () => {
    expect(SAVE_KEY).toBe('vquest.save');
    const storage = new FakeStorage();
    expect(new StorageSaveRepository(storage).save(jonasState())).toBe(true);
    expect(JSON.parse(storage.items.get('vquest.save') ?? 'null')).toEqual({
      version: 1,
      characters: {
        jonas: { lifeValues: { relationships: 50, budget: 45, serenity: 50 }, stars: { 'jonas-01': 3 } },
      },
      seenCards: [],
    });
  });

  it('Neuladen: neue Instanz auf demselben Speicher lädt den Spielstand', () => {
    const storage = new FakeStorage();
    new StorageSaveRepository(storage).save(jonasState());
    expect(new StorageSaveRepository(storage).load()).toEqual(jonasState());
  });

  it('leerer Speicher ergibt null ohne Warnung', () => {
    const warn = vi.fn();
    expect(new StorageSaveRepository(new FakeStorage(), SAVE_KEY, warn).load()).toBeNull();
    expect(warn).not.toHaveBeenCalled();
  });

  it.each(['{kaputt', 'null', '"text"', '{"version":2,"characters":{}}'])(
    'unlesbarer oder ungültiger Inhalt %j ergibt null mit Warnung',
    (raw) => {
      const storage = new FakeStorage();
      storage.items.set(SAVE_KEY, raw);
      const warn = vi.fn();
      expect(new StorageSaveRepository(storage, SAVE_KEY, warn).load()).toBeNull();
      expect(warn).toHaveBeenCalledOnce();
    },
  );

  it('save() liefert false statt zu werfen, wenn setItem wirft', () => {
    const storage = new FakeStorage();
    storage.failSet = true;
    const warn = vi.fn();
    expect(new StorageSaveRepository(storage, SAVE_KEY, warn).save(jonasState())).toBe(false);
    expect(warn).toHaveBeenCalledOnce();
  });

  it('load() liefert null, wenn getItem wirft', () => {
    const storage = new FakeStorage();
    storage.failGet = true;
    expect(new StorageSaveRepository(storage).load()).toBeNull();
  });
});

describe('InMemorySaveRepository', () => {
  it('ist anfangs leer und liefert nach dem Speichern den Spielstand', () => {
    const repository = new InMemorySaveRepository();
    expect(repository.load()).toBeNull();
    expect(repository.save(jonasState())).toBe(true);
    expect(repository.load()).toEqual(jonasState());
  });
});
