import { describe, expect, it } from 'vitest';
import { getLevel } from '../../src/content';
import { toResultInput, validateMinigameResult } from '../../src/minigames/result';

const KNOWN = new Set(['whey-is-milk', 'vegan-label']);

describe('validateMinigameResult', () => {
  it('Ergebnis ohne Fehler: 3 Sterne, Budget −5, keine Karten', () => {
    expect(validateMinigameResult({ stars: 3, lifeValueChanges: { budget: -5 }, cardIds: [] }, KNOWN)).toEqual({
      ok: true,
      result: { stars: 3, lifeValueChanges: { budget: -5 }, cardIds: [] },
    });
  });

  it('Karten und Änderungen sind optional', () => {
    expect(validateMinigameResult({ stars: 1 }, KNOWN)).toEqual({
      ok: true,
      result: { stars: 1, lifeValueChanges: {}, cardIds: [] },
    });
  });

  it('unbekannte Karte wird abgelehnt', () => {
    expect(validateMinigameResult({ stars: 2, cardIds: ['gibt-es-nicht'] }, KNOWN)).toEqual({
      ok: false,
      reason: 'unknown-card',
    });
  });

  it.each([4, -1, 1.5, '2', NaN, undefined])('ungültige Sterne %s', (stars) => {
    expect(validateMinigameResult({ stars, cardIds: [] }, KNOWN)).toEqual({ ok: false, reason: 'invalid-stars' });
  });

  it.each([
    ['unbekannter Lebenswert Glück', { glück: 5 }],
    ['NaN', { budget: Number.NaN }],
    ['Unendlich', { budget: Number.POSITIVE_INFINITY }],
    ['Text statt Zahl', { budget: '5' }],
    ['Liste', [1]],
  ])('Lebenswert-Änderung %s wird abgelehnt', (_name, lifeValueChanges) => {
    expect(validateMinigameResult({ stars: 1, lifeValueChanges }, KNOWN)).toEqual({
      ok: false,
      reason: 'invalid-life-value-change',
    });
  });

  it.each([[''], [5], [null]])('ungültige Karten-ID %j', (id) => {
    expect(validateMinigameResult({ stars: 1, cardIds: [id] }, KNOWN)).toEqual({ ok: false, reason: 'invalid-cards' });
    expect(validateMinigameResult({ stars: 1, cardIds: 'whey-is-milk' }, KNOWN)).toEqual({
      ok: false,
      reason: 'invalid-cards',
    });
  });

  it('doppelte Karten-IDs erscheinen einmal in gemeldeter Reihenfolge', () => {
    const checked = validateMinigameResult({ stars: 1, cardIds: ['vegan-label', 'whey-is-milk', 'vegan-label'] }, KNOWN);
    expect(checked).toMatchObject({ ok: true, result: { cardIds: ['vegan-label', 'whey-is-milk'] } });
  });

  it.each([null, undefined, 'text', 3, []])('Form %j wird abgelehnt', (raw) => {
    expect(validateMinigameResult(raw, KNOWN)).toEqual({ ok: false, reason: 'invalid-shape' });
  });
});

describe('toResultInput', () => {
  it('übernimmt Figur, Pfad, Station, Sterne, Änderungen und Karten unverändert', () => {
    const level = getLevel('jonas-01');
    if (level === undefined) throw new Error('Level fehlt');
    const result = { stars: 2, lifeValueChanges: { budget: -5 }, cardIds: ['whey-is-milk'] };
    expect(toResultInput('jonas', ['jonas-01', 'jonas-02'], level, result)).toEqual({
      characterId: 'jonas',
      path: ['jonas-01', 'jonas-02'],
      stationId: 'jonas-01',
      stars: 2,
      lifeValueChanges: { budget: -5 },
      cardIds: ['whey-is-milk'],
    });
  });
});
