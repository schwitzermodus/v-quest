/** Schlüssel der drei Lebenswerte: Beziehungen, Budget, Gelassenheit. */
export const LIFE_VALUE_KEYS = ['relationships', 'budget', 'serenity'] as const;

export type LifeValueKey = (typeof LIFE_VALUE_KEYS)[number];

/** Lebenswerte einer Figur, jeweils ganze Zahl von 0 bis 100. */
export type LifeValues = Readonly<Record<LifeValueKey, number>>;

/** Änderungen aus einem Ergebnis. Schlüssel werden erst beim Verbuchen geprüft. */
export type LifeValueChanges = Partial<Record<string, number>>;

export const MIN_LIFE_VALUE = 0;
export const MAX_LIFE_VALUE = 100;

/** Startwerte jeder Figur ohne bisherige Ergebnisse. */
export const DEFAULT_LIFE_VALUES: LifeValues = Object.freeze({
  relationships: 50,
  budget: 50,
  serenity: 50,
});

export type ApplyLifeValueChangesResult =
  | { readonly ok: true; readonly values: LifeValues }
  | { readonly ok: false };

export function isLifeValueKey(key: string): key is LifeValueKey {
  return (LIFE_VALUE_KEYS as readonly string[]).includes(key);
}

/** Rechenregel: Summe runden (halbe Werte Richtung +∞), dann auf 0–100 begrenzen. */
function applyChange(current: number, change: number): number {
  return Math.min(MAX_LIFE_VALUE, Math.max(MIN_LIFE_VALUE, Math.round(current + change)));
}

/**
 * Verbucht Lebenswert-Änderungen auf einer Kopie der Werte.
 * Unbekannte Schlüssel oder nicht endliche Zahlen machen die ganze Änderung ungültig.
 */
export function applyLifeValueChanges(
  values: LifeValues,
  changes: LifeValueChanges = {},
): ApplyLifeValueChangesResult {
  if (typeof changes !== 'object' || changes === null || Array.isArray(changes)) {
    return { ok: false };
  }
  const next: Record<LifeValueKey, number> = { ...values };
  for (const [key, change] of Object.entries(changes)) {
    if (!isLifeValueKey(key) || typeof change !== 'number' || !Number.isFinite(change)) {
      return { ok: false };
    }
    next[key] = applyChange(next[key], change);
  }
  return { ok: true, values: next };
}
