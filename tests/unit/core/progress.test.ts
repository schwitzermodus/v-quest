import { describe, expect, it } from 'vitest';
import { isStars, isUnlocked, totalStars, type StationStars } from '../../../src/core/progress';

const PATH = ['jonas-01', 'jonas-02', 'jonas-03'] as const;

describe('Sterne', () => {
  it.each([0, 1, 2, 3])('%s Sterne sind gültig', (value) => {
    expect(isStars(value)).toBe(true);
  });

  it.each([4, -1, 1.5, NaN, '2', null, undefined])('%s ist keine gültige Sternzahl', (value) => {
    expect(isStars(value)).toBe(false);
  });
});

describe('Freischaltung entlang des Level-Pfads', () => {
  it('neuer Pfad: Station 1 offen, alle weiteren gesperrt', () => {
    expect(PATH.map((id) => isUnlocked({}, PATH, id))).toEqual([true, false, false]);
  });

  it('ab 1 Stern auf Station 1 ist Station 2 offen, Station 3 bleibt gesperrt', () => {
    const stars: StationStars = { 'jonas-01': 1 };
    expect(PATH.map((id) => isUnlocked(stars, PATH, id))).toEqual([true, true, false]);
  });

  it('0 Sterne auf Station 1 lassen Station 2 gesperrt', () => {
    expect(isUnlocked({ 'jonas-01': 0 }, PATH, 'jonas-02')).toBe(false);
  });

  it('Wiederholen: abgeschlossene Stationen bleiben offen', () => {
    const stars: StationStars = { 'jonas-01': 2, 'jonas-02': 1 };
    expect(PATH.map((id) => isUnlocked(stars, PATH, id))).toEqual([true, true, true]);
  });

  it('unbekannte Station ist nie offen', () => {
    expect(isUnlocked({ 'jonas-01': 3 }, PATH, 'mia-01')).toBe(false);
  });

  it('geerbte Objekt-Eigenschaften zählen nicht als Sterne', () => {
    const path = ['constructor', 'jonas-02'];
    expect(isUnlocked({}, path, 'jonas-02')).toBe(false);
  });
});

describe('Sternesumme', () => {
  it('3 + 1 + 0 = 4', () => {
    expect(totalStars({ 'jonas-01': 3, 'jonas-02': 1, 'jonas-03': 0 })).toBe(4);
  });

  it('neue Figur hat 0 Sterne', () => {
    expect(totalStars({})).toBe(0);
  });
});
