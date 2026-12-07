import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import { getLevel, getPathStationIds } from '../../src/content';
import { GameSession, InMemorySaveRepository } from '../../src/core';
import { finishMinigame } from '../../src/ui/playFlow';

const PATH = getPathStationIds('jonas');
const KNOWN = new Set(['whey-is-milk', 'vegan-label']);
let warn: MockInstance<typeof console.warn>;
let error: MockInstance<typeof console.error>;

beforeEach(() => {
  warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
});

function setup() {
  const repository = new InMemorySaveRepository();
  const save = vi.spyOn(repository, 'save');
  return { session: new GameSession(repository), repository, save };
}

function run(session: GameSession, raw: unknown, stationId = 'jonas-01') {
  const level = getLevel(stationId);
  if (level === undefined) throw new Error(`${stationId} fehlt`);
  return finishMinigame({
    session,
    characterId: 'jonas',
    path: PATH,
    level,
    raw,
    knownCardIds: KNOWN,
    titleKeyOf: (id) => getLevel(id)?.titleKey,
  });
}

describe('Spielende: Prüfen, Verbuchen, Anzeigemodell', () => {
  it('Verbuchen beim Spielende: Sterne, Budget und Karte stehen sofort im Spielstand und im Speicher', () => {
    const { session, repository, save } = setup();
    const outcome = run(session, { stars: 2, lifeValueChanges: { budget: -5 }, cardIds: ['whey-is-milk'] });
    expect(outcome.ok).toBe(true);
    expect(session.getCharacter('jonas').stars['jonas-01']).toBe(2);
    expect(session.getCharacter('jonas').lifeValues.budget).toBe(45);
    expect(save).toHaveBeenCalledTimes(1);
    expect(repository.load()?.seenCards).toEqual(['whey-is-milk']);
    if (outcome.ok) {
      expect(outcome.view.cards).toEqual([{ id: 'whey-is-milk', isNew: true }]);
      expect(outcome.view.lifeValueRows).toEqual([{ key: 'budget', delta: -5, value: 45 }]);
    }
  });

  it.each([
    ['Unbekannte Karte', { stars: 2, cardIds: ['gibt-es-nicht'] }, 'jonas-01', 'unknown-card'],
    ['Ungültige Sterne', { stars: 4, cardIds: [] }, 'jonas-01', 'invalid-stars'],
    ['Vom Spielkern abgelehnt (gesperrte Station)', { stars: 2, cardIds: ['whey-is-milk'] }, 'jonas-02', 'station-locked'],
  ])('%s: nichts verbucht, nichts gespeichert, nur eine Warnung', (_name, raw, stationId, reason) => {
    const { session, repository, save } = setup();
    const stateBefore = session.state;
    const outcome = run(session, raw, stationId);
    expect(outcome).toEqual({ ok: false, reason });
    expect(session.state).toBe(stateBefore);
    expect(save).not.toHaveBeenCalled();
    expect(repository.load()).toBeNull();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(error).not.toHaveBeenCalled();
  });
});

describe('Echtes Spiel in der Vorschau', () => {
  it('3 Sterne, volle Liste ohne Fehlgriff, 2 € Rest: Budget 50 und Gelassenheit 55 (nicht 60/60)', () => {
    // Vorschau-Sitzung: Spielstand nur im Arbeitsspeicher
    const session = new GameSession(new InMemorySaveRepository());
    const outcome = run(session, { stars: 3, lifeValueChanges: { serenity: 5 }, cardIds: [] });
    expect(outcome.ok).toBe(true);
    expect(session.getCharacter('jonas').lifeValues).toEqual({ relationships: 50, budget: 50, serenity: 55 });
    expect(session.getCharacter('jonas').stars['jonas-01']).toBe(3);
  });
});
