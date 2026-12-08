// Zufall aus einem Startwert (mulberry32), frei von Phaser und ohne den Zufall des Browsers.
// Gemeinsam für alle Minispiele. Der Zustand ist eine ganze Zahl, damit die Regeln ihn
// unveränderlich weiterreichen können.

/** Ein Schritt: liefert eine Zahl in [0, 1) und den nächsten Zustand. */
export function nextRandom(state: number): { readonly value: number; readonly state: number } {
  const next = (state + 0x6d2b79f5) | 0;
  let t = Math.imul(next ^ (next >>> 15), 1 | next);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return { value: ((t ^ (t >>> 14)) >>> 0) / 4294967296, state: next >>> 0 };
}

/** Zufallsfolge zum Startwert: gleicher Startwert, gleiche Folge. */
export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    const step = nextRandom(state);
    state = step.state;
    return step.value;
  };
}

/**
 * Mischt eine Kopie von `items` (Fisher-Yates) mit dem Zufall ab dem Zustand `state`.
 * Gleicher Zustand, gleiche Reihenfolge; jede Eingabe kommt genau einmal vor.
 */
export function shuffle<T>(state: number, items: readonly T[]): { readonly items: T[]; readonly state: number } {
  const result = [...items];
  let current = state >>> 0;
  for (let index = result.length - 1; index > 0; index -= 1) {
    const step = nextRandom(current);
    current = step.state;
    const other = Math.floor(step.value * (index + 1));
    const swap = result[index] as T;
    result[index] = result[other] as T;
    result[other] = swap;
  }
  return { items: result, state: current };
}
