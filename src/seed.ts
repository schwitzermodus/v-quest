// Startwert für den Zufall der Minispiele, frei von Phaser (testbar mit Vitest).
// Mit `seed=<Zahl>` in der Adresse ist er fest (E2E-Tests), sonst je Runde zufällig.
// Einzige Stelle mit Math.random als Rückfall; unter src/minigames ist Math.random verboten.

export const SEED_PARAM = 'seed';
export const MAX_SEED = 4294967295;

/** Startwert aus der Adresse: nur ganze Zahlen von 0 bis 4294967295, sonst `null`. */
export function readSeed(search: string): number | null {
  const raw = new URLSearchParams(search).get(SEED_PARAM);
  if (raw === null || !/^\d+$/.test(raw)) return null;
  const value = Number(raw);
  return Number.isSafeInteger(value) && value <= MAX_SEED ? value : null;
}

/** Zufälliger Startwert, eine ganze Zahl von 0 bis 4294967295. */
export function nextSeed(): number {
  const cryptoApi = typeof globalThis.crypto === 'undefined' ? undefined : globalThis.crypto;
  if (cryptoApi !== undefined && typeof cryptoApi.getRandomValues === 'function') {
    return cryptoApi.getRandomValues(new Uint32Array(1))[0] ?? 0;
  }
  return Math.floor(Math.random() * (MAX_SEED + 1));
}
