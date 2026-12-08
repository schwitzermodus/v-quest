import { describe, expect, it } from 'vitest';
import {
  BACK_TIMEOUT_MS,
  effectiveRoute,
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

/** Zustand der Attrappe: Vorschau an oder aus, Minispiel registriert für jonas-01. */
const flags = { preview: true };
const context: NavContext = {
  isCharacterAvailable: (id) => id === 'jonas',
  isStationOpen: (_characterId, stationId) => stationId === 'jonas-01' || stationId === 'jonas-02',
  isPreview: () => flags.preview,
  isCardKnown: (cardId) => cardId === 'whey-is-milk' || cardId === 'vegan-label',
  hasMinigame: (stationId) => stationId === 'jonas-01',
};

const START: Route = START_ROUTE;
const PATH: Route = { view: 'path', characterId: 'jonas' };
const OVERLAY_1: Route = { view: 'overlay', characterId: 'jonas', stationId: 'jonas-01' };
const OVERLAY_2: Route = { view: 'overlay', characterId: 'jonas', stationId: 'jonas-02' };
const PLAY_1: Route = { view: 'play', characterId: 'jonas', stationId: 'jonas-01' };
const PLAY_2: Route = { view: 'play', characterId: 'jonas', stationId: 'jonas-02' };
const PLACEHOLDER_1: Route = { view: 'play', characterId: 'jonas', stationId: 'jonas-01', placeholder: true };
const PLACEHOLDER_2: Route = { view: 'play', characterId: 'jonas', stationId: 'jonas-02', placeholder: true };
const LEXICON: Route = { view: 'lexicon', characterId: 'jonas' };
const CARD: Route = { view: 'card', characterId: 'jonas', cardId: 'whey-is-milk' };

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

  replaceState(data: unknown): void {
    this.calls.push('replaceState');
    this.entries = this.entries.map((entry, index) => (index === this.index ? structuredClone(data) : entry));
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
    showPlay: (id, station, placeholder) => log.push(`showPlay(${id},${station}${placeholder ? ',Platzhalter' : ''})`),
    showLexicon: (id, card) => log.push(card === undefined ? `showLexicon(${id})` : `showLexicon(${id},${card})`),
    openCard: (card) => log.push(`openCard(${card})`),
    closeCard: () => log.push('closeCard'),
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

  it('Einträge für Spiel, Lexikon und Karte beschreiben ihr Ziel vollständig', () => {
    expect(routeFromState({ vq: 1, view: 'play', characterId: 'jonas', stationId: 'jonas-01', depth: 2 })).toEqual(PLAY_1);
    expect(
      routeFromState({ vq: 1, view: 'play', characterId: 'jonas', stationId: 'jonas-01', placeholder: true, depth: 2 }),
    ).toEqual(PLACEHOLDER_1);
    expect(routeFromState({ vq: 1, view: 'lexicon', characterId: 'jonas', depth: 2 })).toEqual(LEXICON);
    expect(routeFromState({ vq: 1, view: 'card', characterId: 'jonas', cardId: 'whey-is-milk', depth: 3 })).toEqual(CARD);
    expect(routeFromState({ vq: 1, view: 'card', characterId: 'jonas', depth: 3 })).toEqual(START);
    expect(routeFromState({ vq: 1, view: 'play', characterId: 'jonas', depth: 2 })).toEqual(START);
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
    ['Pfad → Spiel', PATH, PLAY_1, ['showPlay']],
    ['Spiel → Pfad', PLAY_1, PATH, ['showPath']],
    ['Spiel → Stufenwahl', PLAY_1, START, ['showStart']],
    ['Stufenwahl → Spiel (Vorwärts nach Neuladen)', START, PLAY_1, ['showPlay']],
    ['Spiel → gleiches Spiel', PLAY_1, PLAY_1, []],
    ['Overlay → Platzhalter', OVERLAY_1, PLACEHOLDER_1, ['showPlay']],
    ['Platzhalter → Pfad', PLACEHOLDER_1, PATH, ['showPath']],
    ['Spiel → Platzhalter derselben Station', PLAY_1, PLACEHOLDER_1, ['showPlay']],
    ['Pfad → Lexikon', PATH, LEXICON, ['showLexicon']],
    ['Lexikon → Pfad', LEXICON, PATH, ['showPath']],
    ['Lexikon → Karte', LEXICON, CARD, ['openCard']],
    ['Karte → Lexikon', CARD, LEXICON, ['closeCard']],
    ['Karte → Pfad', CARD, PATH, ['showPath']],
    ['Stufenwahl → Karte', START, CARD, ['showLexicon']],
    ['Pfad → Karte', PATH, CARD, ['showLexicon']],
    ['Spiel → Lexikon', PLAY_1, LEXICON, ['showLexicon']],
    ['Lexikon → Stufenwahl', LEXICON, START, ['showStart']],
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

describe('Rückfälle von effectiveRoute', () => {
  it('Spiel einer gesperrten oder unbekannten Station führt zum Pfad', () => {
    const locked: Route = { view: 'play', characterId: 'jonas', stationId: 'jonas-04' };
    expect(effectiveRoute(locked, context)).toEqual(PATH);
    expect(effectiveRoute({ ...locked, stationId: 'gibt-es-nicht' }, context)).toEqual(PATH);
    expect(resolveNavigation(START, locked, context)).toEqual([{ type: 'showPath', characterId: 'jonas' }]);
  });

  it('Platzhalter ohne Vorschau führt zum Pfad, in der Vorschau bleibt er ein Spiel', () => {
    flags.preview = false;
    try {
      expect(effectiveRoute(PLACEHOLDER_1, context)).toEqual(PATH);
      expect(resolveNavigation(START, PLACEHOLDER_1, context)).toEqual([{ type: 'showPath', characterId: 'jonas' }]);
    } finally {
      flags.preview = true;
    }
    expect(effectiveRoute(PLACEHOLDER_1, context)).toEqual(PLACEHOLDER_1);
  });

  it('Spiel ohne Platzhalter und ohne registriertes Minispiel führt zum Pfad', () => {
    expect(effectiveRoute(PLAY_2, context)).toEqual(PATH);
    expect(effectiveRoute(PLAY_1, context)).toEqual(PLAY_1);
    expect(effectiveRoute(PLACEHOLDER_2, context)).toEqual(PLACEHOLDER_2);
  });

  it('unbekannte Karte führt zum Lexikon, unbekannte Figur zur Stufenwahl', () => {
    expect(effectiveRoute({ view: 'card', characterId: 'jonas', cardId: 'gibt-es-nicht' }, context)).toEqual(LEXICON);
    expect(effectiveRoute({ view: 'lexicon', characterId: 'tom' }, context)).toEqual(START);
    expect(effectiveRoute({ view: 'play', characterId: 'tom', stationId: 'tom-01' }, context)).toEqual(START);
  });
});

describe('Navigation: Spiel, Lexikon, Karte', () => {
  it('open legt Spiel-, Lexikon- und Karten-Einträge mit wachsender Tiefe an', () => {
    const { history, timers, log, nav } = setup();
    nav.open(PATH, 0);
    timers.advance(0);
    nav.open(PLAY_1, 120);
    expect(history.state).toEqual({ vq: 1, view: 'play', characterId: 'jonas', stationId: 'jonas-01', depth: 2 });
    timers.advance(120);
    expect(log).toEqual(['showPath(jonas)', 'showPlay(jonas,jonas-01)']);

    nav.requestBack('play');
    history.flush(nav);
    nav.open(LEXICON, 0);
    timers.advance(0);
    expect(history.state).toMatchObject({ view: 'lexicon', depth: 2 });
    nav.open(CARD, 0);
    timers.advance(0);
    expect(history.state).toMatchObject({ view: 'card', cardId: 'whey-is-milk', depth: 3 });
    expect(log.slice(-3)).toEqual(['showPath(jonas)', 'showLexicon(jonas)', 'openCard(whey-is-milk)']);
  });

  it('open mit replace ersetzt den Overlay-Eintrag: Tiefe bleibt 2, kein zusätzlicher Eintrag', () => {
    const { history, timers, log, nav } = setup();
    nav.open(PATH, 0);
    timers.advance(0);
    nav.open(OVERLAY_1, 0);
    timers.advance(0);
    const entriesBefore = history.entries.length;
    history.calls = [];

    nav.open(PLACEHOLDER_1, 120, { replace: true });
    expect(history.calls).toEqual(['replaceState']);
    expect(history.entries).toHaveLength(entriesBefore);
    expect(history.state).toEqual({
      vq: 1,
      view: 'play',
      characterId: 'jonas',
      stationId: 'jonas-01',
      placeholder: true,
      depth: 2,
    });
    timers.advance(120);
    expect(log.at(-1)).toBe('showPlay(jonas,jonas-01,Platzhalter)');
    expect(nav.route).toEqual(PLACEHOLDER_1);
  });

  it('open mit replace ohne Overlay fällt auf pushState zurück', () => {
    const { history, timers, nav } = setup();
    nav.open(PATH, 0);
    timers.advance(0);
    history.calls = [];
    nav.open(PLACEHOLDER_1, 0, { replace: true });
    expect(history.calls).toEqual(['pushState']);
    expect(history.state).toMatchObject({ view: 'play', depth: 2 });
    timers.advance(0);
    expect(nav.route).toEqual(PLACEHOLDER_1);
  });

  it('Zurück aus dem Platzhalter führt mit genau einem back zum Pfad, nicht zum Overlay', () => {
    const { history, timers, log, nav } = setup();
    nav.open(PATH, 0);
    timers.advance(0);
    nav.open(OVERLAY_1, 0);
    timers.advance(0);
    nav.open(PLACEHOLDER_1, 0, { replace: true });
    timers.advance(0);
    history.calls = [];
    log.length = 0;

    nav.requestBack('play');
    nav.requestBack('play');
    expect(history.calls).toEqual(['go(-1)']);
    history.flush(nav);
    expect(log).toEqual(['showPath(jonas)']);
    expect(nav.route).toEqual(PATH);
    expect(history.state).toMatchObject({ view: 'path', depth: 1 });
  });

  it.each([
    ['Spiel', PLAY_1],
    ['Platzhalter', PLACEHOLDER_1],
  ])('requestBack(play) bei %s: ohne eigenen Eintrag wird direkt zum Pfad geschlossen', (_name, route) => {
    const { history, timers, log, nav } = setup();
    history.throwOnPush = true;
    nav.open(route, 0);
    timers.advance(0);
    history.calls = [];
    log.length = 0;
    nav.requestBack('play');
    expect(history.calls).toEqual([]);
    expect(log).toEqual(['showPath(jonas)']);
  });

  it('requestBack(play) ohne popstate nach 1 s schließt direkt', () => {
    const { history, timers, log, nav } = setup();
    nav.open(PATH, 0);
    timers.advance(0);
    nav.open(PLAY_1, 0);
    timers.advance(0);
    log.length = 0;
    history.back = () => {
      history.calls.push('back (ohne popstate)');
    };
    nav.requestBack('play');
    timers.advance(BACK_TIMEOUT_MS);
    expect(log).toEqual(['showPath(jonas)']);
    expect(nav.pending).toBe(false);
  });

  it('requestBack(card) führt zum Lexikon, requestBack(lexicon) zum Pfad', () => {
    const { history, timers, log, nav } = setup();
    nav.open(PATH, 0);
    timers.advance(0);
    nav.open(LEXICON, 0);
    timers.advance(0);
    nav.open(CARD, 0);
    timers.advance(0);
    log.length = 0;
    nav.requestBack('card');
    history.flush(nav);
    expect(log).toEqual(['closeCard']);
    nav.requestBack('lexicon');
    history.flush(nav);
    expect(log).toEqual(['closeCard', 'showPath(jonas)']);
  });

  it('requestBack mit falscher Ansicht tut nichts', () => {
    const { history, timers, nav } = setup();
    nav.open(PATH, 0);
    timers.advance(0);
    nav.open(PLAY_1, 0);
    timers.advance(0);
    history.calls = [];
    nav.requestBack('lexicon');
    nav.requestBack('overlay');
    expect(history.calls).toEqual([]);
  });

  it('Vorwärts zu einem Spiel startet frisch; Platzhalter ohne Vorschau und Spiel ohne Minispiel führen zum Pfad', () => {
    const { log, nav } = setup();
    nav.handlePopState({ vq: 1, view: 'play', characterId: 'jonas', stationId: 'jonas-01', depth: 2 });
    nav.handlePopState({ vq: 1, view: 'path', characterId: 'jonas', depth: 1 });
    nav.handlePopState({ vq: 1, view: 'play', characterId: 'jonas', stationId: 'jonas-01', placeholder: true, depth: 2 });
    nav.handlePopState({ vq: 1, view: 'path', characterId: 'jonas', depth: 1 });
    nav.handlePopState({ vq: 1, view: 'play', characterId: 'jonas', stationId: 'jonas-02', depth: 2 });
    expect(log).toEqual([
      'showPlay(jonas,jonas-01)',
      'showPath(jonas)',
      'showPlay(jonas,jonas-01,Platzhalter)',
      'showPath(jonas)',
    ]);
    expect(nav.route).toEqual(PATH);

    flags.preview = false;
    try {
      log.length = 0;
      nav.handlePopState({ vq: 1, view: 'play', characterId: 'jonas', stationId: 'jonas-01', placeholder: true, depth: 2 });
      expect(log).toEqual([]);
      expect(nav.route).toEqual(PATH);
    } finally {
      flags.preview = true;
    }
  });

  it.each([
    [2, { vq: 1, view: 'play', characterId: 'jonas', stationId: 'jonas-01', depth: 2 }],
    [3, { vq: 1, view: 'card', characterId: 'jonas', cardId: 'whey-is-milk', depth: 3 }],
  ])('Start-Bereinigung bei depth %i ergibt go(-%i)', (depth, state) => {
    const { history, nav } = setup(state);
    nav.init();
    expect(history.calls).toEqual([`go(-${depth})`]);
    expect(nav.ready).toBe(false);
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

describe('Station mit Minispiel: Overlay nur in der Vorschau', () => {
  it('Veralteter Overlay-Eintrag einer Station mit Minispiel führt ohne Vorschau zum Pfad, startet kein Spiel', () => {
    flags.preview = false;
    try {
      expect(effectiveRoute(OVERLAY_1, context)).toEqual(PATH);
      expect(resolveNavigation(PATH, OVERLAY_1, context)).toEqual([]);
      expect(resolveNavigation(START, OVERLAY_1, context)).toEqual([{ type: 'showPath', characterId: 'jonas' }]);
      // Station ohne Minispiel behält ihr Overlay
      expect(effectiveRoute(OVERLAY_2, context)).toEqual(OVERLAY_2);
    } finally {
      flags.preview = true;
    }
  });

  it('in der Vorschau bleibt das Overlay einer Station mit Minispiel', () => {
    expect(effectiveRoute(OVERLAY_1, context)).toEqual(OVERLAY_1);
    expect(resolveNavigation(PATH, OVERLAY_1, context)).toEqual([{ type: 'openOverlay', stationId: 'jonas-01' }]);
  });

  it('Vorwärts zu einem veralteten Overlay-Eintrag ohne Vorschau zeigt den Pfad ohne Overlay', () => {
    flags.preview = false;
    try {
      const { log, nav } = setup();
      nav.handlePopState({ vq: 1, view: 'overlay', characterId: 'jonas', stationId: 'jonas-01', depth: 2 });
      expect(log).toEqual(['showPath(jonas)']);
      expect(nav.route).toEqual(PATH);
    } finally {
      flags.preview = true;
    }
  });

  it('„Spiel starten“ ersetzt den Overlay-Eintrag durch das echte Spiel: Tiefe bleibt 2, kein zusätzlicher Eintrag', () => {
    const { history, timers, log, nav } = setup();
    nav.open(PATH, 0);
    timers.advance(0);
    nav.open(OVERLAY_1, 0);
    timers.advance(0);
    const entriesBefore = history.entries.length;
    history.calls = [];

    nav.open(PLAY_1, 120, { replace: true });
    expect(history.calls).toEqual(['replaceState']);
    expect(history.entries).toHaveLength(entriesBefore);
    expect(history.state).toEqual({ vq: 1, view: 'play', characterId: 'jonas', stationId: 'jonas-01', depth: 2 });
    timers.advance(120);
    expect(log.at(-1)).toBe('showPlay(jonas,jonas-01)');
    expect(nav.route).toEqual(PLAY_1);

    // Ein Zurück führt zum Pfad, nicht zum Overlay
    history.calls = [];
    nav.requestBack('play');
    expect(history.calls).toEqual(['go(-1)']);
    history.flush(nav);
    expect(nav.route).toEqual(PATH);
  });
});

describe('Station 2 mit Minispiel (Kleingedrucktes)', () => {
  /** Eigene Attrappe: Minispiele für jonas-01 und jonas-02 registriert. */
  const withHiddenObject: NavContext = {
    ...context,
    isPreview: () => false,
    hasMinigame: (stationId) => stationId === 'jonas-01' || stationId === 'jonas-02',
  };

  it('Veralteter Overlay-Eintrag von Station 2 führt ohne Vorschau zum Pfad, ohne Overlay und ohne Spielstart', () => {
    expect(effectiveRoute(OVERLAY_2, withHiddenObject)).toEqual(PATH);
    expect(resolveNavigation(PATH, OVERLAY_2, withHiddenObject)).toEqual([]);
    expect(resolveNavigation(START, OVERLAY_2, withHiddenObject)).toEqual([{ type: 'showPath', characterId: 'jonas' }]);
  });

  it('Spiel von Station 2 bleibt ein Spiel, wenn die Station offen ist', () => {
    expect(effectiveRoute(PLAY_2, withHiddenObject)).toEqual(PLAY_2);
  });

  it('in der Vorschau bleibt das Overlay von Station 2', () => {
    const preview: NavContext = { ...withHiddenObject, isPreview: () => true };
    expect(effectiveRoute(OVERLAY_2, preview)).toEqual(OVERLAY_2);
  });
});
