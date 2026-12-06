import { describe, expect, it } from 'vitest';
import {
  BACK_TIMEOUT_MS,
  Navigation,
  resolveNavigation,
  routeFromState,
  START_ROUTE,
  STARTUP_TIMEOUT_MS,
  type HistoryLike,
  type NavContext,
  type NavViews,
  type Route,
  type TimerLike,
} from '../../src/ui/navigation';

const context: NavContext = {
  isCharacterAvailable: (id) => id === 'jonas',
  isStationOpen: (_characterId, stationId) => stationId === 'jonas-01' || stationId === 'jonas-02',
};

const START: Route = START_ROUTE;
const PATH: Route = { view: 'path', characterId: 'jonas' };
const OVERLAY_1: Route = { view: 'overlay', characterId: 'jonas', stationId: 'jonas-01' };
const OVERLAY_2: Route = { view: 'overlay', characterId: 'jonas', stationId: 'jonas-02' };

/** History-Attrappe mit Einträgen; `back`/`go` lösen ein popstate über `onPop` asynchron aus (manuell). */
class FakeHistory implements HistoryLike {
  entries: unknown[] = [null];
  index = 0;
  calls: string[] = [];
  queued: unknown[] = [];
  throwOnPush = false;

  get state(): unknown {
    return this.entries[this.index];
  }

  pushState(data: unknown): void {
    this.calls.push('pushState');
    if (this.throwOnPush) throw new Error('SecurityError');
    this.entries = [...this.entries.slice(0, this.index + 1), structuredClone(data)];
    this.index += 1;
  }

  back(): void {
    this.go(-1);
  }

  go(delta: number): void {
    this.calls.push(`go(${delta})`);
    this.index = Math.max(0, Math.min(this.entries.length - 1, this.index + delta));
    this.queued.push(this.state);
  }

  /** Liefert das ausstehende popstate aus. */
  flush(nav: Navigation): void {
    const states = this.queued;
    this.queued = [];
    for (const state of states) nav.handlePopState(state);
  }
}

class FakeTimers implements TimerLike {
  private now = 0;
  private next = 1;
  private timers = new Map<number, { at: number; callback: () => void }>();

  setTimeout(callback: () => void, ms: number): unknown {
    const handle = this.next++;
    this.timers.set(handle, { at: this.now + ms, callback });
    return handle;
  }

  clearTimeout(handle: unknown): void {
    this.timers.delete(handle as number);
  }

  advance(ms: number): void {
    this.now += ms;
    for (const [handle, timer] of [...this.timers].sort((a, b) => a[1].at - b[1].at)) {
      if (timer.at <= this.now && this.timers.has(handle)) {
        this.timers.delete(handle);
        timer.callback();
      }
    }
  }
}

function setup(initialState: unknown = null) {
  const history = new FakeHistory();
  history.entries = [initialState];
  const timers = new FakeTimers();
  const log: string[] = [];
  const views: NavViews = {
    ...context,
    showStart: () => log.push('showStart'),
    showPath: (id, overlay) => log.push(overlay === undefined ? `showPath(${id})` : `showPath(${id},${overlay})`),
    openOverlay: (id) => log.push(`openOverlay(${id})`),
    closeOverlay: () => log.push('closeOverlay'),
  };
  const nav = new Navigation(history, timers);
  nav.connect(views);
  return { history, timers, log, nav };
}

describe('routeFromState', () => {
  it('eigene Einträge beschreiben ihr Ziel vollständig', () => {
    expect(routeFromState({ vq: 1, view: 'path', characterId: 'jonas', depth: 1 })).toEqual(PATH);
    expect(routeFromState({ vq: 1, view: 'overlay', characterId: 'jonas', stationId: 'jonas-01', depth: 2 })).toEqual(
      OVERLAY_1,
    );
  });

  it.each([null, undefined, 'x', 42, {}, { vq: 2, view: 'path', characterId: 'jonas', depth: 1 }, { foo: 'bar' }])(
    'fremder State %j bedeutet Stufenwahl',
    (state) => {
      expect(routeFromState(state)).toEqual(START);
    },
  );

  it('beschädigte eigene Einträge bedeuten Stufenwahl', () => {
    expect(routeFromState({ vq: 1, view: 'overlay', characterId: 'jonas', depth: 2 })).toEqual(START);
    expect(routeFromState({ vq: 1, view: 'path', characterId: '', depth: 1 })).toEqual(START);
    expect(routeFromState({ vq: 1, view: 'path', characterId: 'jonas', depth: 0 })).toEqual(START);
  });
});

describe('resolveNavigation', () => {
  it.each<[string, Route, Route, string[]]>([
    ['Stufenwahl → Pfad', START, PATH, ['showPath']],
    ['Pfad → Stufenwahl', PATH, START, ['showStart']],
    ['Pfad → Overlay', PATH, OVERLAY_1, ['openOverlay']],
    ['Overlay → Pfad', OVERLAY_1, PATH, ['closeOverlay']],
    ['Overlay → Stufenwahl', OVERLAY_1, START, ['showStart']],
    ['Stufenwahl → Overlay', START, OVERLAY_1, ['showPath', 'openOverlay']],
    ['Overlay → anderes Overlay', OVERLAY_1, OVERLAY_2, ['closeOverlay', 'openOverlay']],
    ['gleiche Ansicht', PATH, PATH, []],
    ['gleiches Overlay', OVERLAY_1, OVERLAY_1, []],
    ['Stufenwahl → Stufenwahl', START, START, []],
  ])('%s', (_name, current, target, steps) => {
    expect(resolveNavigation(current, target, context).map((step) => step.type)).toEqual(steps);
  });

  it('Overlay einer gesperrten Station zeigt nur den Pfad', () => {
    const locked: Route = { view: 'overlay', characterId: 'jonas', stationId: 'jonas-04' };
    expect(resolveNavigation(START, locked, context)).toEqual([{ type: 'showPath', characterId: 'jonas' }]);
    expect(resolveNavigation(OVERLAY_1, locked, context)).toEqual([{ type: 'closeOverlay' }]);
    expect(resolveNavigation(PATH, locked, context)).toEqual([]);
  });

  it('unbekannte oder nicht verfügbare Figur zeigt die Stufenwahl', () => {
    expect(resolveNavigation(PATH, { view: 'path', characterId: 'tom' }, context)).toEqual([{ type: 'showStart' }]);
    expect(resolveNavigation(START, { view: 'path', characterId: 'gibt-es-nicht' }, context)).toEqual([]);
    expect(resolveNavigation(OVERLAY_1, { view: 'overlay', characterId: 'tom', stationId: 'tom-01' }, context)).toEqual([
      { type: 'showStart' },
    ]);
  });
});

describe('Navigation', () => {
  it('open: Eintrag synchron, sichtbarer Wechsel erst nach der Verzögerung', () => {
    const { history, timers, log, nav } = setup();
    nav.open(PATH, 120);
    expect(history.state).toEqual({ vq: 1, view: 'path', characterId: 'jonas', depth: 1 });
    expect(log).toEqual([]);
    expect(nav.busy).toBe(true);
    timers.advance(120);
    expect(log).toEqual(['showPath(jonas)']);
    expect(nav.busy).toBe(false);
    expect(nav.route).toEqual(PATH);

    nav.open(OVERLAY_1, 120);
    expect(history.state).toEqual({ vq: 1, view: 'overlay', characterId: 'jonas', stationId: 'jonas-01', depth: 2 });
    timers.advance(120);
    expect(log).toEqual(['showPath(jonas)', 'openOverlay(jonas-01)']);
  });

  it('open öffnet die Ansicht auch, wenn pushState wirft', () => {
    const { history, timers, log, nav } = setup();
    history.throwOnPush = true;
    nav.open(PATH, 120);
    timers.advance(120);
    expect(log).toEqual(['showPath(jonas)']);
    expect(history.entries).toEqual([null]);
  });

  it('requestBack mit eigenem Eintrag ruft genau ein back auf; ein zweiter Aufruf während der Sperre ruft nichts auf', () => {
    const { history, timers, log, nav } = setup();
    nav.open(PATH, 0);
    timers.advance(0);
    nav.open(OVERLAY_1, 0);
    timers.advance(0);
    history.calls = [];
    log.length = 0;

    nav.requestBack('overlay');
    nav.requestBack('overlay');
    expect(history.calls).toEqual(['go(-1)']);
    expect(nav.pending).toBe(true);
    expect(nav.busy).toBe(true);
    expect(log).toEqual([]);

    history.flush(nav);
    expect(log).toEqual(['closeOverlay']);
    expect(nav.pending).toBe(false);
    expect(nav.route).toEqual(PATH);
  });

  it('requestBack bei fremdem State schließt direkt, ohne back', () => {
    const { history, timers, log, nav } = setup();
    history.throwOnPush = true;
    nav.open(PATH, 0);
    timers.advance(0);
    history.calls = [];
    log.length = 0;

    nav.requestBack('path');
    expect(history.calls).toEqual([]);
    expect(log).toEqual(['showStart']);
    expect(nav.route).toEqual(START);
  });

  it('nach 1 s ohne popstate wird direkt geschlossen und die Sperre aufgehoben', () => {
    const { history, timers, log, nav } = setup();
    nav.open(PATH, 0);
    timers.advance(0);
    log.length = 0;
    history.back = () => {
      history.calls.push('back (ohne popstate)');
    };

    nav.requestBack('path');
    timers.advance(BACK_TIMEOUT_MS - 1);
    expect(log).toEqual([]);
    expect(nav.pending).toBe(true);
    timers.advance(1);
    expect(log).toEqual(['showStart']);
    expect(nav.pending).toBe(false);
  });

  it('popstate ruft nie pushState, back oder go auf und zeigt die Ansicht seines Eintrags', () => {
    const { history, timers, log, nav } = setup();
    nav.open(PATH, 0);
    timers.advance(0);
    nav.open(OVERLAY_1, 0);
    timers.advance(0);
    history.calls = [];
    log.length = 0;

    nav.handlePopState({ vq: 1, view: 'path', characterId: 'jonas', depth: 1 });
    nav.handlePopState(null);
    nav.handlePopState({ vq: 1, view: 'path', characterId: 'jonas', depth: 1 });
    nav.handlePopState({ vq: 1, view: 'overlay', characterId: 'jonas', stationId: 'jonas-01', depth: 2 });
    nav.handlePopState({ vq: 1, view: 'overlay', characterId: 'jonas', stationId: 'jonas-04', depth: 2 });
    expect(history.calls).toEqual([]);
    expect(log).toEqual(['closeOverlay', 'showStart', 'showPath(jonas)', 'openOverlay(jonas-01)', 'closeOverlay']);
  });

  it('Vorwärts zum Overlay von der Stufenwahl öffnet Pfad und Overlay zusammen', () => {
    const { log, nav } = setup();
    nav.handlePopState({ vq: 1, view: 'overlay', characterId: 'jonas', stationId: 'jonas-01', depth: 2 });
    expect(log).toEqual(['showPath(jonas,jonas-01)']);
    expect(nav.route).toEqual(OVERLAY_1);
  });

  it('popstate während eines geplanten Wechsels bricht ihn ab', () => {
    const { timers, log, nav } = setup();
    nav.open(PATH, 120);
    nav.handlePopState(null);
    timers.advance(500);
    expect(log).toEqual([]);
    expect(nav.route).toEqual(START);
    expect(nav.busy).toBe(false);
  });

  it('Start-Bereinigung: depth 2 ergibt go(-2) und sperrt bis zum popstate', () => {
    const { history, log, nav } = setup({ vq: 1, view: 'overlay', characterId: 'jonas', stationId: 'jonas-01', depth: 2 });
    history.entries = [null, { vq: 1, view: 'path', characterId: 'jonas', depth: 1 }, history.entries[0]];
    history.index = 2;
    nav.init();
    expect(history.calls).toEqual(['go(-2)']);
    expect(nav.ready).toBe(false);
    expect(nav.busy).toBe(true);
    history.flush(nav);
    expect(nav.ready).toBe(true);
    expect(nav.busy).toBe(false);
    expect(history.state).toBeNull();
    expect(log).toEqual([]);
  });

  it('Start-Bereinigung: ohne eigenen State kein Aufruf', () => {
    const { history, nav } = setup({ fremd: true });
    nav.init();
    expect(history.calls).toEqual([]);
    expect(nav.ready).toBe(true);
  });

  it('Start-Bereinigung: ohne popstate nach 500 ms trotzdem bereit', () => {
    const { history, timers, nav } = setup({ vq: 1, view: 'path', characterId: 'jonas', depth: 1 });
    history.go = (delta) => {
      history.calls.push(`go(${delta})`);
    };
    nav.init();
    expect(history.calls).toEqual(['go(-1)']);
    timers.advance(STARTUP_TIMEOUT_MS - 1);
    expect(nav.ready).toBe(false);
    timers.advance(1);
    expect(nav.ready).toBe(true);
  });

  it('meldet Statusänderungen', () => {
    const { timers, nav } = setup();
    const seen: string[] = [];
    nav.onChange((status) => seen.push(`${status.view}:${status.pending}`));
    nav.open(PATH, 10);
    timers.advance(10);
    nav.requestBack('path');
    expect(seen).toEqual(['start:false', 'path:false', 'path:true']);
  });
});
