// Zufall aus einem Startwert (mulberry32), frei von Phaser und ohne den Zufall des Browsers.
// Der Zustand ist eine ganze Zahl, damit die Regeln ihn unveränderlich weiterreichen können.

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
