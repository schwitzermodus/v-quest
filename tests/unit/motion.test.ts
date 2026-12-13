// Bewegung reduzieren (Spec visual-style) mit Attrappe für matchMedia; Stil im Test-Hook als Kopie.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { initMotion, motionScale, onMotionChange, prefersReducedMotion, resetMotionForTests, type MotionQuery } from '../../src/ui/motion';
import { publishTestState, type HookStyle } from '../../src/testHook';

function fakeQuery(matches: boolean) {
  const listeners: Array<(event: { matches: boolean }) => void> = [];
  const query: MotionQuery & { fire(matches: boolean): void } = {
    matches,
    addEventListener: (_type, listener) => listeners.push(listener),
    fire: (next) => {
      for (const listener of listeners) listener({ matches: next });
    },
  };
  return query;
}

afterEach(() => {
  resetMotionForTests();
  vi.unstubAllGlobals();
});

describe('prefersReducedMotion', () => {
  it('liest die Einstellung und fragt genau die Medienabfrage', () => {
    const asked: string[] = [];
    initMotion((query) => {
      asked.push(query);
      return fakeQuery(true);
    });
    expect(asked).toEqual(['(prefers-reduced-motion: reduce)']);
    expect(prefersReducedMotion()).toBe(true);
    expect(motionScale()).toBe(0);
  });

  it('folgt einer Änderung und meldet sie', () => {
    const query = fakeQuery(false);
    initMotion(() => query);
    const seen: boolean[] = [];
    onMotionChange((reduced) => seen.push(reduced));
    expect(prefersReducedMotion()).toBe(false);
    expect(motionScale()).toBe(1);
    query.fire(true);
    expect(prefersReducedMotion()).toBe(true);
    query.fire(true);
    query.fire(false);
    expect(seen).toEqual([true, false]);
  });

  it('ältere Safari-Fassungen mit addListener', () => {
    const listeners: Array<(event: { matches: boolean }) => void> = [];
    initMotion(() => ({ matches: false, addListener: (listener) => listeners.push(listener) }));
    listeners[0]?.({ matches: true });
    expect(prefersReducedMotion()).toBe(true);
  });

  it('ohne Browser keine Einschränkung', () => {
    expect(prefersReducedMotion()).toBe(false);
  });
});

describe('Stil im Test-Hook', () => {
  it('ist eine eingefrorene Kopie, Änderungen am Original wirken nicht', () => {
    vi.stubGlobal('window', {});
    const panel = { id: 'back', fill: '#FFFFFF', outline: 6, shadow: 8, radius: 24, pressed: false, offsetY: 0, angle: 0 };
    const style: HookStyle & { panels: Array<typeof panel> } = {
      fontsReady: true,
      fonts: [{ family: 'Nunito', weight: 700, status: 'loaded' }],
      reducedMotion: false,
      background: { color: '#FFE97A', grid: true, spacing: 22 },
      panels: [panel],
      pulse: null,
      idle: [],
      stars: [],
      lockedShakes: 0,
      stamped: 0,
      shakes: 0,
      cheers: 0,
      wobbles: 0,
    };
    publishTestState({ style });
    const hook = (globalThis as unknown as { window: Window }).window.__VQUEST__;
    panel.pressed = true;
    expect(hook?.style?.panels[0]?.pressed).toBe(false);
    expect(Object.isFrozen(hook?.style?.panels[0])).toBe(true);
    expect(hook?.style?.background?.color).toBe('#FFE97A');
  });
});
