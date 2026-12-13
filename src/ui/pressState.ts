/**
 * Zustand eines gedrückten Knopfs, ohne Abhängigkeit von Phaser (testbar mit Vitest).
 *
 * Aufsetzen drückt die Fläche und verschiebt den übrigen Inhalt um `offset` nach unten; Loslassen,
 * Wegziehen oder Abbrechen setzen genau einmal zurück. Wiederholtes Aufsetzen verschiebt nicht doppelt.
 */
export interface PressStateOptions {
  readonly offset: number;
  setPanelPressed(pressed: boolean): void;
  /** Verschiebt den Inhalt (ohne die Fläche) um `dy`. */
  shiftContent(dy: number): void;
  /** Nach jeder Änderung, etwa für den Test-Hook. */
  changed?(): void;
}

export interface PressState {
  readonly pressed: boolean;
  press(): void;
  release(): void;
}

export function createPressState(options: PressStateOptions): PressState {
  let pressed = false;
  const set = (next: boolean): void => {
    if (pressed === next) return;
    pressed = next;
    options.setPanelPressed(next);
    options.shiftContent(next ? options.offset : -options.offset);
    options.changed?.();
  };
  return {
    get pressed() {
      return pressed;
    },
    press: () => set(true),
    release: () => set(false),
  };
}
