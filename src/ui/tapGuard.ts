// Phaser-freie Regeln für antippbare Elemente (testbar mit Vitest):
// - Tippfläche mindestens MIN_TAP_SIZE × MIN_TAP_SIZE, zentriert auf das Element;
// - Rückmeldung beim Aufsetzen, Auslösen beim Loslassen auf demselben Element (je Zeiger);
// - Einmal-Sperre für Wechsel- und Schließ-Aktionen: gesperrte Ziele melden Rückmeldung, lösen aber nicht aus.
import { MIN_TAP_SIZE } from '../config';

/** Rechteck relativ zur Mitte des Elements (x, y = linke obere Ecke). */
export interface TapArea {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** Tippfläche: die Größe des Elements, aber in jeder Richtung mindestens `minSize`, zentriert. */
export function tapArea(width: number, height: number, minSize: number = MIN_TAP_SIZE): TapArea {
  const w = Math.max(width, minSize);
  const h = Math.max(height, minSize);
  return { x: -w / 2, y: -h / 2, width: w, height: h };
}

/** Sperre, die eine Wechsel- oder Schließ-Aktion beim Auslösen setzt. */
export interface TapLock {
  readonly locked: boolean;
  lock(): void;
}

/** Einfache Sperre; die Szene hebt sie auf, sobald der Wechsel vollzogen ist. */
export function createTapLock(): TapLock & { unlock(): void } {
  let locked = false;
  return {
    get locked() {
      return locked;
    },
    lock() {
      locked = true;
    },
    unlock() {
      locked = false;
    },
  };
}

export interface TapGuardOptions {
  /** Für Wechsel- und Schließ-Aktionen: ist sie gesetzt, löst nichts aus; beim Auslösen wird sie gesetzt. */
  readonly lock?: TapLock;
  /** `false` nur für den Overlay-Hintergrund: keine Hüpf-Rückmeldung, seine Rückmeldung ist das Schließen. */
  readonly feedback?: boolean;
}

export interface TapGuard {
  /** Finger oder Maustaste setzt auf. `pressId` unterscheidet einzelne Berührungen desselben Zeigers. */
  press(pointerId: number, pressId: number): { readonly feedback: boolean };
  /** Loslassen über dem Element. `true` = Aktion auslösen. */
  release(pointerId: number, pressId: number): boolean;
}

export function createTapGuard(options: TapGuardOptions = {}): TapGuard {
  const feedback = options.feedback !== false;
  const pressed = new Map<number, number>();
  return {
    press(pointerId, pressId) {
      pressed.set(pointerId, pressId);
      return { feedback };
    },
    release(pointerId, pressId) {
      const started = pressed.get(pointerId);
      pressed.delete(pointerId);
      if (started !== pressId) return false;
      const lock = options.lock;
      if (lock === undefined) return true;
      if (lock.locked) return false;
      lock.lock();
      return true;
    },
  };
}
