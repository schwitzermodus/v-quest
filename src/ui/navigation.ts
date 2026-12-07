// Zurück-Navigation über den Browser-Verlauf, frei von Phaser (testbar mit Vitest).
//
// Regeln (design.md, Entscheidung 6):
// - Eigene Verlaufseinträge tragen ihr Ziel vollständig im State; die Adresse bleibt gleich.
// - `open` ruft `history.pushState` synchron auf und darf nur direkt im `pointerup`-Handler eines
//   Tipps aufgerufen werden, damit der Eintrag innerhalb der Nutzergeste liegt. Nur der sichtbare
//   Wechsel läuft verzögert. Kein `pushState` in Timern, Tweens oder `popstate`.
// - Der `popstate`-Handler leitet das Ziel ausschließlich aus `event.state` ab und ruft nie
//   `pushState`, `back` oder `go` auf.
// - Beim Start räumt `init` eigene Einträge eines Neuladens per `history.go(-depth)` auf.
// - `open(..., { replace: true })` ersetzt den Eintrag eines gezeigten Overlays per
//   `history.replaceState` (ebenfalls nur synchron im Tipp), statt einen weiteren anzulegen.

export const NAV_STATE_VERSION = 1;
/** Höchstwartezeit auf das `popstate` nach `history.back()`, danach wird direkt geschlossen. */
export const BACK_TIMEOUT_MS = 1000;
/** Höchstwartezeit auf das `popstate` der Start-Bereinigung. */
export const STARTUP_TIMEOUT_MS = 500;

export type ViewName = 'start' | 'path' | 'overlay' | 'play' | 'lexicon' | 'card';

export type Route =
  | { readonly view: 'start' }
  | { readonly view: 'path'; readonly characterId: string }
  | { readonly view: 'overlay'; readonly characterId: string; readonly stationId: string }
  | { readonly view: 'play'; readonly characterId: string; readonly stationId: string; readonly placeholder?: true }
  | { readonly view: 'lexicon'; readonly characterId: string }
  | { readonly view: 'card'; readonly characterId: string; readonly cardId: string };

/** Routen, die ein Verlaufseintrag beschreiben kann (alles außer der Stufenwahl). */
export type OpenRoute = Exclude<Route, { view: 'start' }>;

/** Eigener Verlaufseintrag. `depth` = Anzahl eigener Einträge bis zum Eintrag vor dem Spiel. */
export type NavEntry = OpenRoute & { readonly vq: 1; readonly depth: number };

export const START_ROUTE: Route = Object.freeze({ view: 'start' });

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isId(value: unknown): value is string {
  return typeof value === 'string' && value !== '';
}

/** Eigener Eintrag oder `null` für jeden anderen State (`null`, fremd, beschädigt). */
export function parseNavEntry(state: unknown): NavEntry | null {
  if (!isRecord(state) || state.vq !== NAV_STATE_VERSION || !isId(state.characterId)) return null;
  const depth = state.depth;
  if (typeof depth !== 'number' || !Number.isInteger(depth) || depth < 1) return null;
  const characterId = state.characterId;
  if (state.view === 'path') return { vq: 1, view: 'path', characterId, depth };
  if (state.view === 'lexicon') return { vq: 1, view: 'lexicon', characterId, depth };
  if (state.view === 'overlay' && isId(state.stationId)) {
    return { vq: 1, view: 'overlay', characterId, stationId: state.stationId, depth };
  }
  if (state.view === 'play' && isId(state.stationId)) {
    return state.placeholder === true
      ? { vq: 1, view: 'play', characterId, stationId: state.stationId, placeholder: true, depth }
      : { vq: 1, view: 'play', characterId, stationId: state.stationId, depth };
  }
  if (state.view === 'card' && isId(state.cardId)) {
    return { vq: 1, view: 'card', characterId, cardId: state.cardId, depth };
  }
  return null;
}

/** Ziel eines Verlaufseintrags. Jeder fremde State bedeutet Stufenwahl. */
export function routeFromState(state: unknown): Route {
  const entry = parseNavEntry(state);
  if (entry === null) return START_ROUTE;
  switch (entry.view) {
    case 'path':
      return { view: 'path', characterId: entry.characterId };
    case 'lexicon':
      return { view: 'lexicon', characterId: entry.characterId };
    case 'overlay':
      return { view: 'overlay', characterId: entry.characterId, stationId: entry.stationId };
    case 'play':
      return entry.placeholder === true
        ? { view: 'play', characterId: entry.characterId, stationId: entry.stationId, placeholder: true }
        : { view: 'play', characterId: entry.characterId, stationId: entry.stationId };
    case 'card':
      return { view: 'card', characterId: entry.characterId, cardId: entry.cardId };
  }
}

export function sameRoute(a: Route, b: Route): boolean {
  if (a.view !== b.view) return false;
  if (a.view === 'start' || b.view === 'start') return true;
  if (a.characterId !== b.characterId) return false;
  if (a.view === 'overlay' && b.view === 'overlay') return a.stationId === b.stationId;
  if (a.view === 'play' && b.view === 'play') {
    return a.stationId === b.stationId && (a.placeholder === true) === (b.placeholder === true);
  }
  if (a.view === 'card' && b.view === 'card') return a.cardId === b.cardId;
  return true;
}

/** Ansicht, zu der „Zurück“ von `route` aus führt. */
export function parentRoute(route: Route): Route {
  if (route.view === 'card') return { view: 'lexicon', characterId: route.characterId };
  if (route.view === 'path') return START_ROUTE;
  if (route.view === 'start') return START_ROUTE;
  return { view: 'path', characterId: route.characterId };
}

export type NavStep =
  | { readonly type: 'showStart' }
  | { readonly type: 'showPath'; readonly characterId: string }
  | { readonly type: 'openOverlay'; readonly stationId: string }
  | { readonly type: 'closeOverlay' }
  | { readonly type: 'showPlay'; readonly characterId: string; readonly stationId: string; readonly placeholder: boolean }
  | { readonly type: 'showLexicon'; readonly characterId: string; readonly cardId?: string }
  | { readonly type: 'openCard'; readonly cardId: string }
  | { readonly type: 'closeCard' };

export interface NavContext {
  isCharacterAvailable(characterId: string): boolean;
  isStationOpen(characterId: string, stationId: string): boolean;
  /** Vorschau-Modus (`?vorschau`): nur dann ist der Platzhalter ein gültiges Ziel. */
  isPreview(): boolean;
  /** Es gibt einen Datensatz zur Karte. */
  isCardKnown(cardId: string): boolean;
  /** Für die Mechanik der Station ist ein Minispiel registriert. */
  hasMinigame(stationId: string): boolean;
}

/**
 * Ziel nach den Regeln: unbekannte/nicht verfügbare Figur → Stufenwahl; gesperrte Station, Platzhalter
 * ohne Vorschau, Spiel ohne registriertes Minispiel und Overlay einer Station mit Minispiel ohne Vorschau
 * → Pfad; unbekannte Karte → Lexikon.
 */
export function effectiveRoute(target: Route, context: NavContext): Route {
  if (target.view === 'start') return START_ROUTE;
  if (!context.isCharacterAvailable(target.characterId)) return START_ROUTE;
  if (target.view === 'overlay' && !context.isStationOpen(target.characterId, target.stationId)) {
    return { view: 'path', characterId: target.characterId };
  }
  // Veralteter Eintrag: Eine Station mit Minispiel hat ohne Vorschau kein Overlay mehr
  if (target.view === 'overlay' && !context.isPreview() && context.hasMinigame(target.stationId)) {
    return { view: 'path', characterId: target.characterId };
  }
  if (target.view === 'play') {
    const path: Route = { view: 'path', characterId: target.characterId };
    if (!context.isStationOpen(target.characterId, target.stationId)) return path;
    if (target.placeholder === true) return context.isPreview() ? target : path;
    return context.hasMinigame(target.stationId) ? target : path;
  }
  if (target.view === 'card' && !context.isCardKnown(target.cardId)) {
    return { view: 'lexicon', characterId: target.characterId };
  }
  return target;
}

/** Schritte, die von der angezeigten Ansicht `current` zur Ansicht des Ziels führen. */
export function resolveNavigation(current: Route, target: Route, context: NavContext): NavStep[] {
  const goal = effectiveRoute(target, context);
  if (sameRoute(current, goal)) return [];
  if (goal.view === 'start') return [{ type: 'showStart' }];

  const samePath = current.view !== 'start' && current.characterId === goal.characterId;
  if (goal.view === 'play') {
    return [{ type: 'showPlay', characterId: goal.characterId, stationId: goal.stationId, placeholder: goal.placeholder === true }];
  }
  if (goal.view === 'lexicon') {
    return current.view === 'card' && samePath
      ? [{ type: 'closeCard' }]
      : [{ type: 'showLexicon', characterId: goal.characterId }];
  }
  if (goal.view === 'card') {
    return current.view === 'lexicon' && samePath
      ? [{ type: 'openCard', cardId: goal.cardId }]
      : [{ type: 'showLexicon', characterId: goal.characterId, cardId: goal.cardId }];
  }
  if (goal.view === 'path') {
    return samePath && current.view === 'overlay'
      ? [{ type: 'closeOverlay' }]
      : [{ type: 'showPath', characterId: goal.characterId }];
  }
  if (!samePath || (current.view !== 'path' && current.view !== 'overlay')) {
    return [
      { type: 'showPath', characterId: goal.characterId },
      { type: 'openOverlay', stationId: goal.stationId },
    ];
  }
  return current.view === 'overlay'
    ? [{ type: 'closeOverlay' }, { type: 'openOverlay', stationId: goal.stationId }]
    : [{ type: 'openOverlay', stationId: goal.stationId }];
}

/** Teilmenge von `window.history`, damit Tests eine Attrappe einspritzen können. */
export interface HistoryLike {
  readonly state: unknown;
  pushState(data: unknown, unused: string, url?: string | null): void;
  replaceState(data: unknown, unused: string, url?: string | null): void;
  back(): void;
  go(delta: number): void;
}

export interface TimerLike {
  setTimeout(callback: () => void, ms: number): unknown;
  clearTimeout(handle: unknown): void;
}

/** Rückrufe der Szenen. `showPath` erhält optional die Station, deren Overlay gleich mit öffnet. */
export interface NavViews extends NavContext {
  showStart(): void;
  showPath(characterId: string, overlayStationId?: string): void;
  openOverlay(stationId: string): void;
  closeOverlay(): void;
  showPlay(characterId: string, stationId: string, placeholder: boolean): void;
  /** Mit `cardId` öffnet das Lexikon gleich diese Karte. */
  showLexicon(characterId: string, cardId?: string): void;
  openCard(cardId: string): void;
  closeCard(): void;
}

export interface NavStatus {
  readonly ready: boolean;
  readonly pending: boolean;
  readonly view: ViewName;
}

export class Navigation {
  private readonly history: HistoryLike;
  private readonly timers: TimerLike;
  private views: NavViews | null = null;
  private shown: Route = START_ROUTE;
  private readyFlag = true;
  private startupTimer: unknown = null;
  private backTimer: unknown = null;
  private scheduled: { handle: unknown; route: Route } | null = null;
  private listeners: Array<(status: NavStatus) => void> = [];

  constructor(history: HistoryLike, timers: TimerLike) {
    this.history = history;
    this.timers = timers;
  }

  /** Verbindet die Szenen-Rückrufe (einmal in main.ts). */
  connect(views: NavViews): void {
    this.views = views;
  }

  /** Meldet jede Änderung von `ready`, `pending` oder der angezeigten Ansicht. */
  onChange(listener: (status: NavStatus) => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  get ready(): boolean {
    return this.readyFlag;
  }

  /** Eine Schließ-Aktion wartet auf ihr `popstate`. */
  get pending(): boolean {
    return this.backTimer !== null;
  }

  /** Solange `true`, dürfen Wechsel- und Schließ-Aktionen nichts auslösen (sie hüpfen nur). */
  get busy(): boolean {
    return !this.readyFlag || this.pending || this.scheduled !== null;
  }

  /** Aktuell angezeigte Ansicht. */
  get route(): Route {
    return this.shown;
  }

  get status(): NavStatus {
    return { ready: this.readyFlag, pending: this.pending, view: this.shown.view };
  }

  /**
   * Start-Bereinigung vor dem Aufbau der Szenen: Steht der Verlauf nach einem Neuladen auf einem
   * eigenen Eintrag, springt sie zum Eintrag vor dem Spiel zurück. Das erste Zurück verlässt dann
   * das Spiel wie bei einem frischen Aufruf.
   */
  init(): void {
    const entry = parseNavEntry(this.history.state);
    if (entry === null) return;
    this.readyFlag = false;
    this.startupTimer = this.timers.setTimeout(() => this.finishStartup(), STARTUP_TIMEOUT_MS);
    try {
      this.history.go(-entry.depth);
    } catch {
      this.finishStartup();
    }
  }

  /**
   * Öffnet Pfad oder Overlay. NUR synchron im `pointerup`-Handler aufrufen: Der Verlaufseintrag
   * entsteht sofort, der sichtbare Wechsel nach `delayMs`.
   */
  open(route: OpenRoute, delayMs: number, options: { readonly replace?: boolean } = {}): void {
    const current = parseNavEntry(this.history.state);
    // Ersetzen nur, wenn gerade ein Overlay gezeigt wird und sein Eintrag der aktuelle ist
    const replace = options.replace === true && this.shown.view === 'overlay' && current?.view === 'overlay';
    const depth = replace ? current.depth : (current?.depth ?? 0) + 1;
    const entry = { ...route, vq: 1, depth } as NavEntry;
    try {
      if (replace) this.history.replaceState(entry, '');
      else this.history.pushState(entry, '');
    } catch {
      // Etwa am WebKit-Limit von 100 Aufrufen in 30 s: Ansicht öffnet trotzdem, nur ohne Eintrag.
    }
    this.cancelScheduled();
    const handle = this.timers.setTimeout(() => {
      this.scheduled = null;
      this.apply(route);
    }, delayMs);
    this.scheduled = { handle, route };
    this.emit();
  }

  /**
   * Schließt Overlay bzw. Pfad. Ist der aktuelle Eintrag der eigene dieser Ansicht, geht es per
   * `history.back()` zurück und `popstate` erledigt das Schließen; sonst wird direkt geschlossen.
   */
  requestBack(view: 'path' | 'overlay' | 'play' | 'lexicon' | 'card'): void {
    if (this.pending || this.shown.view !== view) return;
    const entryRoute = routeFromState(this.history.state);
    if (parseNavEntry(this.history.state) !== null && sameRoute(entryRoute, this.shown)) {
      this.backTimer = this.timers.setTimeout(() => {
        this.backTimer = null;
        this.apply(parentRoute(this.shown));
      }, BACK_TIMEOUT_MS);
      this.emit();
      try {
        this.history.back();
      } catch {
        this.clearBackTimer();
        this.apply(parentRoute(this.shown));
      }
      return;
    }
    this.apply(parentRoute(this.shown));
  }

  /** `popstate`-Handler: zeigt die Ansicht, die der Eintrag beschreibt. Ruft nie pushState/back/go. */
  handlePopState(state: unknown): void {
    if (!this.readyFlag) {
      this.finishStartup();
      // Ziel der Bereinigung ist der Eintrag vor dem Spiel; die Stufenwahl steht schon.
    }
    this.clearBackTimer();
    this.cancelScheduled();
    this.apply(routeFromState(state));
  }

  private finishStartup(): void {
    if (this.startupTimer !== null) this.timers.clearTimeout(this.startupTimer);
    this.startupTimer = null;
    if (!this.readyFlag) {
      this.readyFlag = true;
      this.emit();
    }
  }

  private clearBackTimer(): void {
    if (this.backTimer !== null) this.timers.clearTimeout(this.backTimer);
    this.backTimer = null;
  }

  private cancelScheduled(): void {
    if (this.scheduled !== null) this.timers.clearTimeout(this.scheduled.handle);
    this.scheduled = null;
  }

  private apply(target: Route): void {
    const views = this.views;
    if (views === null) return;
    const steps = resolveNavigation(this.shown, target, views);
    // Erst die neue Ansicht merken, dann die Szenen umschalten: Rückrufe lesen schon den neuen Stand.
    this.shown = effectiveRoute(target, views);
    const pathStep = steps.find((step) => step.type === 'showPath');
    if (pathStep !== undefined && pathStep.type === 'showPath') {
      const overlay = steps.find((step) => step.type === 'openOverlay');
      views.showPath(pathStep.characterId, overlay?.type === 'openOverlay' ? overlay.stationId : undefined);
    } else {
      for (const step of steps) {
        if (step.type === 'showStart') views.showStart();
        else if (step.type === 'closeOverlay') views.closeOverlay();
        else if (step.type === 'openOverlay') views.openOverlay(step.stationId);
        else if (step.type === 'showPlay') views.showPlay(step.characterId, step.stationId, step.placeholder);
        else if (step.type === 'showLexicon') views.showLexicon(step.characterId, step.cardId);
        else if (step.type === 'openCard') views.openCard(step.cardId);
        else if (step.type === 'closeCard') views.closeCard();
      }
    }
    this.emit();
  }

  private emit(): void {
    const status = this.status;
    for (const listener of this.listeners) listener(status);
  }
}

/**
 * Einmal-Sperre der Wechsel- und Schließ-Aktionen: gesperrt, solange die Navigation beschäftigt ist.
 * Jede dieser Aktionen macht die Navigation synchron beschäftigt (`open` plant den Wechsel,
 * `requestBack` wartet auf `popstate`) oder entfernt ihr Element sofort (direktes Schließen).
 */
export function navigationLock(navigation: Navigation): { readonly locked: boolean; lock(): void } {
  return {
    get locked() {
      return navigation.busy;
    },
    lock() {
      // Die Aktion selbst setzt die Navigation auf „beschäftigt“.
    },
  };
}
