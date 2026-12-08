import { describe, expect, it, vi } from 'vitest';

// Phaser braucht einen Browser; roundUi nutzt zur Laufzeit nur die Namen der Spiel-Ereignisse.
vi.mock('phaser', () => ({ default: { Core: { Events: { HIDDEN: 'hidden', BLUR: 'blur' } } } }));
const tappables: { id: string; onTap: () => void }[] = [];
vi.mock('../../src/ui/tapTarget', () => ({
  makeTappable: (_ui: unknown, _object: unknown, options: { id: string; onTap: () => void }) => {
    tappables.push(options);
    return { setEnabled: () => undefined };
  },
}));
import type { MinigameHost, Rect } from '../../src/minigames/host';
import { bindAutoPause, drawPill, showEndBanner, showPausePanel } from '../../src/minigames/shared/roundUi';

interface Recorded {
  kind: string;
  args: unknown[];
  interactive?: boolean;
  children: Recorded[];
}

/** Attrappen-Szene: zeichnet nichts, zeichnet nur auf. */
function fakeScene() {
  const created: Recorded[] = [];
  const timers: { delay: number; callback: () => void }[] = [];
  const listeners = new Map<string, Set<() => void>>();
  const make = (kind: string, args: unknown[]): Recorded & Record<string, unknown> => {
    const calls: unknown[][] = [];
    const node: Recorded & Record<string, unknown> = {
      kind,
      args,
      children: [],
      add(child: Recorded | Recorded[]) {
        node.children.push(...(Array.isArray(child) ? child : [child]));
        return node;
      },
      addAt(child: Recorded) {
        node.children.unshift(child);
        return node;
      },
      setInteractive() {
        node.interactive = true;
        return node;
      },
      fillStyle: (...a: unknown[]) => calls.push(['fillStyle', ...a]),
      fillRoundedRect: (...a: unknown[]) => calls.push(['fillRoundedRect', ...a]),
      lineStyle: (...a: unknown[]) => calls.push(['lineStyle', ...a]),
      strokeRoundedRect: (...a: unknown[]) => calls.push(['strokeRoundedRect', ...a]),
      calls,
    };
    created.push(node);
    return node;
  };
  const scene = {
    add: {
      container: (...args: unknown[]) => make('container', args),
      graphics: () => make('graphics', []),
      rectangle: (...args: unknown[]) => make('rectangle', args),
    },
    time: {
      delayedCall: (delay: number, callback: () => void) => {
        timers.push({ delay, callback });
        return { remove: () => undefined };
      },
    },
    game: {
      events: {
        on: (name: string, fn: () => void) => {
          const set = listeners.get(name) ?? new Set();
          set.add(fn);
          listeners.set(name, set);
        },
        off: (name: string, fn: () => void) => listeners.get(name)?.delete(fn),
        emit: (name: string) => [...(listeners.get(name) ?? [])].forEach((fn) => fn()),
      },
    },
  };
  const texts: { text: string; container: string }[] = [];
  const ui = {
    addText: (_parent: unknown, _x: number, y: number, text: string, container: string) => {
      texts.push({ text, container });
      const obj = { y, width: 200, height: 60, setOrigin: () => obj };
      return obj;
    },
  };
  const host = { scene, ui } as unknown as MinigameHost;
  return { host, scene, created, timers, texts, emit: scene.game.events.emit };
}

function panelOptions(dimAlpha: number, containers: Map<string, Rect | null>) {
  return {
    rect: { x: 0, y: 200, width: 720, height: 700 },
    dimColor: 0x123456,
    dimAlpha,
    panelWidth: 560,
    panelHeight: 380,
    panelColor: 0xffffff,
    panelRadius: 32,
    title: 'Titel',
    text: 'Text',
    resumeId: 'test:resume',
    resumeLabel: 'Weiter',
    resumeWidth: 320,
    resumeHeight: 100,
    resumeFill: 0x00ff00,
    container: 'test:pause',
    setContainer: (id: string, rect: Rect | null) => containers.set(id, rect),
    onResume: vi.fn(),
  };
}

describe('roundUi: showPausePanel', () => {
  it.each([0.45, 1])('Abdeckung mit Deckkraft %s fängt Tipps ab und liegt über der ganzen Fläche', (alpha) => {
    const fake = fakeScene();
    const containers = new Map<string, Rect | null>();
    const parent = fake.scene.add.container(0, 0);
    const options = panelOptions(alpha, containers);
    showPausePanel(fake.host, parent as never, options);
    const dim = fake.created.find((node) => node.kind === 'rectangle');
    expect(dim?.args).toEqual([360, 550, 720, 700, 0x123456, alpha]);
    expect(dim?.interactive).toBe(true);
    expect(containers.get('test:pause')).toEqual({ x: 80, y: 550 - 190, width: 560, height: 380 });
    expect(fake.texts.map((entry) => entry.text)).toEqual(['Titel', 'Text', 'Weiter']);
    const resume = [...tappables].reverse().find((entry) => entry.id === 'test:resume');
    resume?.onTap();
    expect(options.onResume).toHaveBeenCalledTimes(1);
  });
});

describe('roundUi: showEndBanner', () => {
  it('meldet die Fläche und ruft nach der Stehzeit einmal onDone', () => {
    const fake = fakeScene();
    const containers = new Map<string, Rect | null>();
    const onDone = vi.fn();
    showEndBanner(fake.host, fake.scene.add.container(0, 0) as never, {
      x: 360,
      y: 500,
      text: 'Fertig',
      fill: 1,
      container: 'test:banner',
      setContainer: (id, rect) => containers.set(id, rect),
      durationMs: 1000,
      onDone,
    });
    expect(containers.get('test:banner')).toEqual({ x: 360 - 140, y: 500 - 50, width: 280, height: 100 });
    expect(fake.timers.map((timer) => timer.delay)).toEqual([1000]);
    fake.timers[0]?.callback();
    expect(onDone).toHaveBeenCalledTimes(1);
  });
});

describe('roundUi: drawPill', () => {
  it('zeichnet eine ganz gerundete Pille', () => {
    const fake = fakeScene();
    const g = drawPill(fake.scene as never, fake.scene.add.container(0, 0) as never, 20, 10, 230, 100) as unknown as { calls: unknown[][] };
    expect(g.calls).toContainEqual(['fillRoundedRect', 20, 10, 230, 100, 50]);
  });
});

describe('roundUi: bindAutoPause', () => {
  it('meldet HIDDEN und BLUR, nach der Abmeldung kommt keiner mehr an', () => {
    const fake = fakeScene();
    const onAutoPause = vi.fn();
    const unbind = bindAutoPause(fake.scene as never, onAutoPause);
    fake.emit('hidden');
    fake.emit('blur');
    expect(onAutoPause).toHaveBeenCalledTimes(2);
    unbind();
    fake.emit('hidden');
    fake.emit('blur');
    expect(onAutoPause).toHaveBeenCalledTimes(2);
  });
});
