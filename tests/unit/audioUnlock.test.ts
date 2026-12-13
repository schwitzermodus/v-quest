import { describe, expect, it, vi } from 'vitest';
import { AudioUnlocker, UNLOCK_EVENTS, type UnlockableContext } from '../../src/audio/unlock';

/** Audio-Kontext wie unter iOS: `resume()` klappt nur, wenn der Test es erlaubt. */
class FakeContext implements UnlockableContext {
  state = 'suspended';
  readonly sampleRate = 44_100;
  readonly destination = {} as AudioDestinationNode;
  /** Ergebnis der nächsten resume()-Aufrufe der Reihe nach; danach immer Erfolg. */
  outcomes: Array<'fail' | 'stay' | 'ok'> = [];
  resumeCalls = 0;
  silentStarts = 0;
  private statechange: Array<() => void> = [];

  resume(): Promise<void> {
    this.resumeCalls += 1;
    const outcome = this.outcomes.shift() ?? 'ok';
    if (outcome === 'fail') return Promise.reject(new Error('NotAllowedError'));
    if (outcome === 'ok') this.setState('running');
    return Promise.resolve();
  }

  createBuffer(): AudioBuffer {
    return {} as AudioBuffer;
  }

  createBufferSource(): AudioBufferSourceNode {
    const source = { buffer: null, connect: vi.fn(), start: () => (this.silentStarts += 1) };
    return source as unknown as AudioBufferSourceNode;
  }

  addEventListener(_type: 'statechange', listener: () => void): void {
    this.statechange.push(listener);
  }

  /** Zustandswechsel durch Browser oder Betriebssystem (Anruf, App-Wechsel). */
  setState(state: string): void {
    this.state = state;
    for (const listener of this.statechange) listener();
  }
}

class FakeTarget {
  readonly handlers = new Map<string, Array<() => void>>();
  addEventListener(type: string, listener: () => void): void {
    this.handlers.set(type, [...(this.handlers.get(type) ?? []), listener]);
  }
  removeEventListener(type: string, listener: () => void): void {
    this.handlers.set(type, (this.handlers.get(type) ?? []).filter((entry) => entry !== listener));
  }
  dispatch(type: string): void {
    for (const listener of this.handlers.get(type) ?? []) listener();
  }
}

class FakeDocument extends FakeTarget {
  visibilityState = 'visible';
}

const flush = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

function setup() {
  const context = new FakeContext();
  const target = new FakeTarget();
  const doc = new FakeDocument();
  const warn = vi.fn();
  const unlocker = new AudioUnlocker(context, { target, document: doc, warn });
  const changes = vi.fn();
  unlocker.onChange(changes);
  return { context, target, doc, warn, unlocker, changes };
}

describe('Ton entsperren', () => {
  it('hört auf touchend, pointerup, click und keydown', () => {
    const { target } = setup();
    expect(UNLOCK_EVENTS).toEqual(['touchend', 'pointerup', 'click', 'keydown']);
    for (const type of UNLOCK_EVENTS) expect(target.handlers.get(type)).toHaveLength(1);
  });

  it('versucht es beim zweiten Tipp erneut, wenn der erste scheitert, und meldet dann running', async () => {
    const { context, target, unlocker, changes, warn } = setup();
    context.outcomes = ['fail', 'ok'];
    target.dispatch('touchend');
    await flush();
    expect(unlocker.running).toBe(false);
    expect(unlocker.state).toBe('suspended');
    expect(warn).toHaveBeenCalledTimes(1);
    expect(changes).not.toHaveBeenCalled();

    target.dispatch('touchend');
    await flush();
    expect(context.resumeCalls).toBe(2);
    expect(context.silentStarts).toBe(2);
    expect(unlocker.running).toBe(true);
    expect(changes).toHaveBeenCalledTimes(1);
  });

  it('versucht es erneut, wenn resume() zwar klappt, der Kontext aber nicht läuft', async () => {
    const { context, target, unlocker } = setup();
    context.outcomes = ['stay', 'ok'];
    target.dispatch('pointerup');
    await flush();
    expect(unlocker.running).toBe(false);
    target.dispatch('click');
    await flush();
    expect(unlocker.running).toBe(true);
  });

  it('lässt einen laufenden Kontext in Ruhe', async () => {
    const { context, target } = setup();
    target.dispatch('touchend');
    await flush();
    target.dispatch('touchend');
    target.dispatch('keydown');
    await flush();
    expect(context.resumeCalls).toBe(1);
    expect(context.silentStarts).toBe(1);
  });

  it('nach Anruf oder App-Wechsel (interrupted) startet der nächste Tipp den Kontext neu', async () => {
    const { context, target, doc, unlocker, changes } = setup();
    target.dispatch('touchend');
    await flush();
    expect(unlocker.running).toBe(true);

    doc.visibilityState = 'hidden';
    doc.dispatch('visibilitychange');
    context.setState('interrupted');
    expect(unlocker.state).toBe('interrupted');
    // Rückkehr: ein Versuch ohne Geste scheitert unter iOS
    context.outcomes = ['fail'];
    doc.visibilityState = 'visible';
    doc.dispatch('visibilitychange');
    await flush();
    expect(unlocker.state).toBe('interrupted');

    target.dispatch('touchend');
    await flush();
    expect(unlocker.running).toBe(true);
    expect(changes.mock.calls.length).toBe(3);
  });

  it('meldet einen Zustandswechsel des Systems (suspended) ohne Eingabe', () => {
    const { context, unlocker, changes } = setup();
    context.setState('running');
    context.setState('suspended');
    expect(unlocker.running).toBe(false);
    expect(changes).toHaveBeenCalledTimes(2);
  });

  it('entfernt mit dispose alle Eingabe-Handler', () => {
    const { target, doc, unlocker } = setup();
    unlocker.dispose();
    for (const type of UNLOCK_EVENTS) expect(target.handlers.get(type)).toEqual([]);
    expect(doc.handlers.get('visibilitychange')).toEqual([]);
  });

  it('wirft nicht, wenn resume() oder der stille Puffer synchron scheitern', () => {
    const { context, target, warn } = setup();
    context.resume = () => {
      throw new Error('kaputt');
    };
    context.createBufferSource = () => {
      throw new Error('kaputt');
    };
    expect(() => target.dispatch('touchend')).not.toThrow();
    expect(warn).toHaveBeenCalledTimes(2);
  });
});
