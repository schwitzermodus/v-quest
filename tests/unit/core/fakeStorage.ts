import type { StorageLike } from '../../../src/core/saveRepository';

/** Kleiner Ersatz für `localStorage` in Unit-Tests, der auf Wunsch Fehler wirft. */
export class FakeStorage implements StorageLike {
  readonly items = new Map<string, string>();
  failGet = false;
  failSet = false;
  setCalls = 0;

  getItem(key: string): string | null {
    if (this.failGet) throw new Error('getItem gesperrt');
    return this.items.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.setCalls += 1;
    if (this.failSet) throw new Error('Speicher voll');
    this.items.set(key, value);
  }
}
