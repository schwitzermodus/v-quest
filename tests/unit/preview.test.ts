import { describe, expect, it } from 'vitest';
import { getLevel, getPathStationIds, type LevelData } from '../../src/content';
import { bookResult, createInitialState, type Stars } from '../../src/core';
import { isPreviewMode, previewResult } from '../../src/preview';

const JONAS = getPathStationIds('jonas');

function level(id: string): LevelData {
  const data = getLevel(id);
  if (data === undefined) throw new Error(`Level ${id} fehlt`);
  return data;
}

describe('isPreviewMode', () => {
  it.each(['?vorschau', '?vorschau=1', '?x=1&vorschau'])('%s → aktiv', (search) => {
    expect(isPreviewMode(search)).toBe(true);
  });

  it.each(['', '?vorschauX', '?x=vorschau'])('„%s“ → inaktiv', (search) => {
    expect(isPreviewMode(search)).toBe(false);
  });
});

describe('previewResult', () => {
  it.each([
    [0, -5],
    [1, 0],
    [2, 5],
    [3, 10],
  ] as const)('jonas-01 mit %i Sternen ändert Budget und Gelassenheit um %i', (stars, change) => {
    const result = previewResult('jonas', JONAS, level('jonas-01'), stars);
    expect(result).toMatchObject({ characterId: 'jonas', path: JONAS, stationId: 'jonas-01', stars });
    expect(result.lifeValueChanges).toEqual({ budget: change, serenity: change });
    expect(result.lifeValueChanges).not.toHaveProperty('relationships');
  });

  it.each([0, 1, 2, 3] as const)('jonas-05 (Quiz) mit %i Sternen ändert keine Lebenswerte', (stars: Stars) => {
    expect(previewResult('jonas', JONAS, level('jonas-05'), stars).lifeValueChanges).toEqual({});
  });

  it('wird nach den echten Regeln des Spielkerns verbucht', () => {
    const booked = bookResult(createInitialState(), previewResult('jonas', JONAS, level('jonas-01'), 3));
    expect(booked.ok).toBe(true);
    if (!booked.ok) return;
    expect(booked.state.characters.jonas).toEqual({
      lifeValues: { relationships: 50, budget: 60, serenity: 60 },
      stars: { 'jonas-01': 3 },
    });
    // gesperrte Station lehnt der Spielkern ab
    expect(bookResult(createInitialState(), previewResult('jonas', JONAS, level('jonas-03'), 1))).toEqual({
      ok: false,
      reason: 'station-locked',
    });
  });
});
