import { describe, expect, it } from 'vitest';
import {
  applyLifeValueChanges,
  DEFAULT_LIFE_VALUES,
  type LifeValueChanges,
  type LifeValues,
} from '../../../src/core/lifeValues';

function apply(values: Partial<LifeValues>, changes: LifeValueChanges): LifeValues {
  const result = applyLifeValueChanges({ ...DEFAULT_LIFE_VALUES, ...values }, changes);
  if (!result.ok) throw new Error('Änderung unerwartet abgelehnt');
  return result.values;
}

describe('Lebenswerte', () => {
  it('Startwerte sind 50/50/50', () => {
    expect(DEFAULT_LIFE_VALUES).toEqual({ relationships: 50, budget: 50, serenity: 50 });
  });

  it('normale Änderung: Gelassenheit 50 + 10 = 60, Rest unverändert', () => {
    expect(apply({}, { serenity: 10 })).toEqual({ relationships: 50, budget: 50, serenity: 60 });
  });

  it('Obergrenze: Budget 95 + 20 = 100', () => {
    expect(apply({ budget: 95 }, { budget: 20 }).budget).toBe(100);
  });

  it('Untergrenze: Beziehungen 5 − 20 = 0', () => {
    expect(apply({ relationships: 5 }, { relationships: -20 }).relationships).toBe(0);
  });

  it('gebrochene Änderung: Budget 50 + 2,4 = 52', () => {
    expect(apply({}, { budget: 2.4 }).budget).toBe(52);
  });

  it('halber Wert bei negativer Änderung: Budget 50 − 2,5 = 48', () => {
    expect(apply({}, { budget: -2.5 }).budget).toBe(48);
  });

  it('halber Wert bei positiver Änderung: Budget 50 + 2,5 = 53', () => {
    expect(apply({}, { budget: 2.5 }).budget).toBe(53);
  });

  it('kein Game Over: Gelassenheit 0 − 10 bleibt 0', () => {
    expect(apply({ serenity: 0 }, { serenity: -10 }).serenity).toBe(0);
  });

  it('Erholung von 0: Gelassenheit 0 + 15 = 15', () => {
    expect(apply({ serenity: 0 }, { serenity: 15 }).serenity).toBe(15);
  });

  it('ohne Änderungen bleiben alle Werte gleich', () => {
    const result = applyLifeValueChanges(DEFAULT_LIFE_VALUES);
    expect(result).toEqual({ ok: true, values: DEFAULT_LIFE_VALUES });
  });

  it('unbekannter Lebenswert wird abgelehnt', () => {
    expect(applyLifeValueChanges(DEFAULT_LIFE_VALUES, { serenity: 5, luck: 5 })).toEqual({ ok: false });
  });

  it.each([Infinity, -Infinity, NaN])('Budget %s wird abgelehnt', (change) => {
    expect(applyLifeValueChanges(DEFAULT_LIFE_VALUES, { budget: change })).toEqual({ ok: false });
  });

  it('übergebene Werte bleiben unverändert', () => {
    const values = Object.freeze({ relationships: 10, budget: 20, serenity: 30 });
    apply(values, { budget: 5 });
    expect(values).toEqual({ relationships: 10, budget: 20, serenity: 30 });
  });
});
