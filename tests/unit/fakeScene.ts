// Attrappen-Szene für Unit-Tests von Minispiel-Ansichten: zeichnet nichts, zeichnet nur auf.
// Nur in Tests; Phaser selbst wird in den Testdateien per vi.mock ersetzt.
import type { MinigameHookState, MinigameHost } from '../../src/minigames/host';
import type { MinigameResult } from '../../src/minigames/types';

export class FakeObject {
  readonly kind: string;
  readonly args: unknown[];
  readonly children: FakeObject[] = [];
  readonly calls: unknown[][] = [];
  x = 0;
  y = 0;
  alpha = 1;
  scale = 1;
  depth = 0;
  visible = true;
  interactive = false;
  destroyed = false;
  constructor(kind: string, args: unknown[] = []) {
    this.kind = kind;
    this.args = args;
    if (typeof args[0] === 'number') this.x = args[0];
    if (typeof args[1] === 'number') this.y = args[1];
  }
  add(child: FakeObject | FakeObject[]): this {
    this.children.push(...(Array.isArray(child) ? child : [child]));
    return this;
  }
  addAt(child: FakeObject): this {
    this.children.unshift(child);
    return this;
  }
  setVisible(visible: boolean): this {
    this.visible = visible;
    return this;
  }
  setAlpha(alpha: number): this {
    this.alpha = alpha;
    return this;
  }
  setScale(scale: number): this {
    this.scale = scale;
    return this;
  }
  setDepth(depth: number): this {
    this.depth = depth;
    return this;
  }
  /** Wie in Phaser: aktiv, solange nicht zerstört. */
  get active(): boolean {
    return !this.destroyed;
  }
  setPosition(x: number, y: number): this {
    this.x = x;
    this.y = y;
    return this;
  }
  setInteractive(): this {
    this.interactive = true;
    return this;
  }
  disableInteractive(): this {
    this.interactive = false;
    return this;
  }
  destroy(): void {
    this.destroyed = true;
    for (const child of this.children) child.destroy();
  }
  // Graphics
  clear(): this {
    this.calls.length = 0;
    return this;
  }
  private record(name: string, args: unknown[]): this {
    this.calls.push([name, ...args]);
    return this;
  }
  fillStyle(...args: unknown[]): this {
    return this.record('fillStyle', args);
  }
  lineStyle(...args: unknown[]): this {
    return this.record('lineStyle', args);
  }
  fillRoundedRect(...args: unknown[]): this {
    return this.record('fillRoundedRect', args);
  }
  strokeRoundedRect(...args: unknown[]): this {
    return this.record('strokeRoundedRect', args);
  }
  fillCircle(...args: unknown[]): this {
    return this.record('fillCircle', args);
  }
  fillRect(...args: unknown[]): this {
    return this.record('fillRect', args);
  }
  beginPath(): this {
    return this.record('beginPath', []);
  }
  moveTo(...args: unknown[]): this {
    return this.record('moveTo', args);
  }
  lineTo(...args: unknown[]): this {
    return this.record('lineTo', args);
  }
  strokePath(): this {
    return this.record('strokePath', []);
  }
  fillPoints(...args: unknown[]): this {
    return this.record('fillPoints', args);
  }
  strokePoints(...args: unknown[]): this {
    return this.record('strokePoints', args);
  }
}

/** Ungefähre Breite eines Zeichens bei 32 px (für die Umbruch-Logik). */
const CHAR_WIDTH = 17;

export class FakeText extends FakeObject {
  text: string;
  readonly container: string;
  readonly style: Record<string, unknown>;
  color: string;
  constructor(x: number, y: number, text: string, container: string, style: Record<string, unknown>) {
    super('text', [x, y]);
    this.text = text;
    this.container = container;
    this.style = style;
    this.color = typeof style.color === 'string' ? style.color : '';
  }
  get width(): number {
    return Math.max(...this.text.split('\n').map((line) => line.length)) * CHAR_WIDTH;
  }
  get height(): number {
    return this.text.split('\n').length * 40;
  }
  setOrigin(): this {
    return this;
  }
  setText(text: string): this {
    this.text = text;
    return this;
  }
  setColor(color: string): this {
    this.color = color;
    return this;
  }
  setFontStyle(fontStyle: string): this {
    this.style.fontStyle = fontStyle;
    return this;
  }
}

export interface FakeTarget {
  readonly id: string;
  readonly object: FakeObject;
  enabled: boolean;
  readonly onTap: () => void;
}

/** Ersatz für `makeTappable` (in Tests per vi.mock eingesetzt); merkt sich Ziele je ID. */
export const targets = new Map<string, FakeTarget>();
export const tapTargetMock = {
  makeTappable: (_ui: unknown, object: FakeObject, options: { id: string; onTap: () => void }) => {
    const entry: FakeTarget = { id: options.id, object, enabled: true, onTap: options.onTap };
    targets.set(options.id, entry);
    return {
      area: { x: 0, y: 0, width: 0, height: 0 },
      setEnabled(enabled: boolean) {
        entry.enabled = enabled;
      },
    };
  },
};

/** Tippt ein Ziel an, sofern es existiert, bedienbar ist und nicht zerstört wurde. */
export function tapTarget(id: string): boolean {
  const entry = targets.get(id);
  if (entry === undefined || !entry.enabled || entry.object.destroyed) return false;
  entry.onTap();
  return true;
}

type Listener = (...args: unknown[]) => void;

class FakeEmitter {
  private readonly listeners = new Map<string, Set<Listener>>();
  on(name: string, fn: Listener): void {
    const set = this.listeners.get(name) ?? new Set<Listener>();
    set.add(fn);
    this.listeners.set(name, set);
  }
  off(name: string, fn: Listener): void {
    this.listeners.get(name)?.delete(fn);
  }
  emit(name: string, ...args: unknown[]): void {
    for (const fn of [...(this.listeners.get(name) ?? [])]) fn(...args);
  }
  count(name: string): number {
    return this.listeners.get(name)?.size ?? 0;
  }
}

export interface FakeTimer {
  readonly delay: number;
  readonly callback: () => void;
  removed: boolean;
}

export function createFakeHost() {
  targets.clear();
  const created: FakeObject[] = [];
  const texts: FakeText[] = [];
  const timers: FakeTimer[] = [];
  const tweens: Record<string, unknown>[] = [];
  const containers = new Map<string, unknown>();
  const unreported = new Set<string>();
  const published: MinigameHookState[] = [];
  const outcomes: string[] = [];
  const results: MinigameResult[] = [];
  const make = (kind: string, args: unknown[]): FakeObject => {
    const object = new FakeObject(kind, args);
    created.push(object);
    return object;
  };
  const scene = {
    add: {
      container: (...args: unknown[]) => make('container', args),
      graphics: () => make('graphics', []),
      rectangle: (...args: unknown[]) => make('rectangle', args),
    },
    textures: { exists: () => false },
    time: {
      delayedCall: (delay: number, callback: () => void) => {
        const timer: FakeTimer = { delay, callback, removed: false };
        timers.push(timer);
        return {
          remove: () => {
            timer.removed = true;
          },
        };
      },
    },
    tweens: {
      add: (config: Record<string, unknown>) => {
        tweens.push(config);
        return config;
      },
      killTweensOf: () => undefined,
    },
    events: new FakeEmitter(),
    game: { events: new FakeEmitter() },
  };
  const ui = {
    scene,
    outcome: (kind: string) => {
      outcomes.push(kind);
    },
    addText: (parent: FakeObject | null, x: number, y: number, text: string, container: string, style: Record<string, unknown> = {}) => {
      const object = new FakeText(x, y, text, container, style);
      texts.push(object);
      parent?.add(object);
      return object;
    },
    setContainer: (id: string, rect: unknown) => {
      if (rect === null) containers.delete(id);
      else containers.set(id, rect);
    },
    setTextsReported: (id: string, reported: boolean) => {
      if (reported) unreported.delete(id);
      else unreported.add(id);
    },
  };
  const host = {
    scene,
    ui,
    area: { x: 0, y: 120, width: 720, height: 1160 },
    addLabel: () => ({ x: 0, y: 0, width: 0, height: 0 }),
    addButton: () => undefined,
    finish: (result: MinigameResult) => {
      results.push(result);
    },
    publish: (state: MinigameHookState) => {
      published.push(structuredClone(state));
    },
  } as unknown as MinigameHost;

  /** Läuft `ms` Spielzeit in Bildern zu 1000/60 ms (Ereignis `update`). */
  const frames = (ms: number, frame = 1000 / 60): void => {
    for (let t = 0; t < ms - 1e-9; t += frame) scene.events.emit('update', 0, Math.min(frame, ms - t));
  };
  /** Feuert alle fälligen, nicht entfernten Zeitglieder einmal. */
  const fireTimers = (): void => {
    for (const timer of [...timers]) {
      if (timer.removed) continue;
      timer.removed = true;
      timer.callback();
    }
  };
  const last = (): MinigameHookState | undefined => published.at(-1);
  const visibleTexts = (): string[] =>
    texts.filter((text) => !text.destroyed && text.text !== '' && !unreported.has(text.container)).map((text) => text.text);
  return { host, scene, ui, created, texts, timers, tweens, containers, unreported, published, results, outcomes, frames, fireTimers, last, visibleTexts };
}

interface TimedTween {
  readonly config: Record<string, unknown>;
  readonly target: Record<string, unknown>;
  readonly start: number;
  readonly from: Record<string, number>;
  readonly to: Record<string, number>;
  done: boolean;
}

const TWEEN_KEYS = new Set(['targets', 'duration', 'delay', 'ease', 'yoyo', 'repeat', 'onComplete', 'onUpdate', 'onYoyo']);

/**
 * Attrappen-Szene mit gesteuerter Zeit: `advance(ms)` lässt Zeitglieder fällig werden und rechnet
 * Tweens linear (ohne Easing, ohne yoyo/repeat) bis zu ihrem Ziel. Für Bausteine wie die Sticker,
 * deren Ablauf über die Zeit geprüft wird.
 */
export function createTimedScene() {
  let now = 0;
  const created: FakeObject[] = [];
  const texts: FakeText[] = [];
  const tweens: TimedTween[] = [];
  const timers: Array<{ at: number; callback: () => void; removed: boolean }> = [];
  const make = (kind: string, args: unknown[]): FakeObject => {
    const object = new FakeObject(kind, args);
    created.push(object);
    return object;
  };
  const scene = {
    add: {
      container: (...args: unknown[]) => make('container', args),
      graphics: () => make('graphics', []),
      text: (x: number, y: number, text: string, style: Record<string, unknown> = {}) => {
        const object = new FakeText(x, y, text, '', style);
        texts.push(object);
        created.push(object);
        return object;
      },
    },
    time: {
      delayedCall: (delay: number, callback: () => void) => {
        const timer = { at: now + delay, callback, removed: false };
        timers.push(timer);
        return {
          remove: () => {
            timer.removed = true;
          },
        };
      },
    },
    tweens: {
      add: (config: Record<string, unknown>) => {
        const target = config.targets as Record<string, unknown>;
        const to: Record<string, number> = {};
        const from: Record<string, number> = {};
        for (const [key, value] of Object.entries(config)) {
          if (TWEEN_KEYS.has(key) || typeof value !== 'number') continue;
          to[key] = value;
          from[key] = Number(target[key]);
        }
        const tween: TimedTween = { config, target, start: now + Number(config.delay ?? 0), from, to, done: false };
        tweens.push(tween);
        if (Number(config.duration ?? 0) === 0) step(0);
        return tween;
      },
      killTweensOf: (target: unknown) => {
        for (const tween of tweens) if (tween.target === target) tween.done = true;
      },
    },
  };
  function step(ms: number): void {
    now += ms;
    for (const timer of timers) {
      if (timer.removed || timer.at > now + 1e-9) continue;
      timer.removed = true;
      timer.callback();
    }
    for (const tween of [...tweens]) {
      if (tween.done || now < tween.start) continue;
      const duration = Number(tween.config.duration ?? 0);
      const progress = duration === 0 ? 1 : Math.min(1, (now - tween.start) / duration);
      for (const [key, value] of Object.entries(tween.to)) {
        const start = tween.from[key] ?? value;
        tween.target[key] = start + (value - start) * progress;
      }
      if (progress >= 1) {
        tween.done = true;
        (tween.config.onComplete as (() => void) | undefined)?.();
      }
    }
  }
  /** Läuft `ms` Spielzeit in Schritten zu `frame` ms. */
  const advance = (ms: number, frame = 10): void => {
    for (let t = 0; t < ms - 1e-9; t += frame) step(Math.min(frame, ms - t));
  };
  return { scene, created, texts, tweens, timers, advance, now: () => now };
}
