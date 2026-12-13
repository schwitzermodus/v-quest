// Nur lesender Test-Hook `window.__VQUEST__` für Browser-Tests (Canvas-Inhalte sind sonst nicht prüfbar).
// Veröffentlicht ausschließlich eingefrorene Kopien serialisierbarer Daten: nie den Spielstand der
// Sitzung, ein Ansichtsmodell oder ein Phaser-Objekt selbst. Eine Änderung am Hook von außen wirkt
// daher nie auf Spiel oder Speicher. Es gibt keine schreibende Testfunktion.
import type { GameState, LifeValueKey, LifeValues, Stars } from './core';
import type { AudioPlaybackStatus, AudioSnapshot } from './audio/audioService';
import type { MinigameHookState } from './minigames/host';
import type { ViewName } from './ui/navigation';
import type { PathStationView } from './ui/pathView';

export interface HookRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface HookTextInfo {
  readonly text: string;
  readonly fontSize: number;
  readonly bounds: HookRect;
  /** Karte oder Fläche, zu der der Text gehört (Schlüssel in `containers`). */
  readonly container: string;
}

export interface HookTarget extends HookRect {
  readonly id: string;
}

export interface HookFeedback {
  readonly count: number;
  readonly scale: number;
  readonly baseScale: number;
}

export interface VQuestTestState {
  readonly scene?: 'start' | 'path' | 'play' | 'lexicon';
  readonly preview?: boolean;
  /** Alle sichtbaren Texte der Szene inklusive Overlay und Hinweis. */
  readonly texts?: readonly string[];
  readonly textInfo?: readonly HookTextInfo[];
  /** Karten und Flächen, zu denen Texte gehören, in Spielpixeln. */
  readonly containers?: Readonly<Record<string, HookRect>>;
  /** Nur aktuell bedienbare Tippflächen, in Spielpixeln. */
  readonly targets?: readonly HookTarget[];
  readonly nav?: { readonly ready: boolean; readonly pending: boolean; readonly view: ViewName };
  readonly feedback?: Readonly<Record<string, HookFeedback>>;
  readonly characters?: ReadonlyArray<{ readonly id: string; readonly available: boolean; readonly badge: string }>;
  readonly stations?: readonly PathStationView[];
  readonly totalStars?: { readonly count: number; readonly max: number };
  readonly lifeValues?: ReadonlyArray<{ readonly key: LifeValueKey; readonly value: number; readonly fill: number }>;
  readonly overlay?: { readonly stationId: string; readonly previewButtons: readonly number[] } | null;
  readonly hint?: string | null;
  /**
   * Ton: Stummschaltung, Beschriftung des Schalters, gewünschter Loop und Zahl der ausgelösten Effekte;
   * dazu der echte Zustand am Gerät (Audio-Kontext, spielender Loop, Format, geladene Sounds).
   */
  readonly audio?: AudioSnapshot & AudioPlaybackStatus & { readonly label: string };
  /** Aktueller Spielstand der Sitzung, nach jeder Verbuchung neu. */
  readonly save?: GameState;
  /** Spielszene: Phase, Station und Eingabe des Minispiels. */
  readonly play?: {
    readonly phase: 'playing' | 'card' | 'result' | 'error';
    readonly stationId: string;
    readonly placeholder: boolean;
    readonly input?: { readonly levelId: string; readonly lifeValues: LifeValues };
    readonly cardIndex?: number;
    /** Schnappschuss des laufenden Minispiels (etwa Reaktionsspiel), nur wenn es einen meldet. */
    readonly minigame?: MinigameHookState;
  };
  /** Gezeigte Wissenskarte (Spiel oder Lexikon). */
  readonly card?: {
    readonly id: string;
    readonly isNew: boolean;
    readonly of: number;
    readonly index: number;
    readonly title: string;
    readonly source: string;
  } | null;
  /** Ergebnis-Screen. */
  readonly result?: {
    readonly stars: Stars;
    readonly titleKey: string;
    readonly lifeValueRows: ReadonlyArray<{ readonly key: LifeValueKey; readonly delta: number; readonly value: number }>;
    readonly unlockedStationId: string | null;
    readonly bestKept: boolean;
  } | null;
  readonly lexicon?: {
    readonly total: number;
    readonly page: number;
    readonly pages: number;
    readonly entries: readonly string[];
  };
  /** Zahl auf der Lexikon-Schaltfläche des Pfads, identisch zu `lexicon.total`. */
  readonly pathLexiconCount?: number;
}

/**
 * Nur serialisierbare Daten: Funktionen (und damit Methoden von Klasseninstanzen) machen den Typ
 * `never`, sodass `publishTestState` sie beim Kompilieren ablehnt.
 */
export type HookData<T> = T extends (...args: never[]) => unknown
  ? never
  : T extends string | number | boolean | null | undefined
    ? T
    : T extends ReadonlyArray<infer U>
      ? ReadonlyArray<HookData<U>>
      : T extends object
        ? { readonly [K in keyof T]: HookData<T[K]> }
        : never;

/** Kompilierzeit-Prüfung: Der Zustand enthält nur serialisierbare Daten. */
type AssertTrue<T extends true> = T;
export type HookDataCheck = AssertTrue<VQuestTestState extends HookData<VQuestTestState> ? true : false>;

/** Felder, die zu einer Szene gehören und beim Szenenwechsel zurückgesetzt werden. */
const SCENE_FIELDS = [
  'texts',
  'textInfo',
  'containers',
  'targets',
  'feedback',
  'characters',
  'stations',
  'totalStars',
  'lifeValues',
  'overlay',
  'hint',
  'play',
  'card',
  'result',
  'lexicon',
  'pathLexiconCount',
] as const satisfies ReadonlyArray<keyof VQuestTestState>;

declare global {
  interface Window {
    __VQUEST__?: VQuestTestState;
  }
}

function deepFreeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value)) deepFreeze(child);
  }
  return value;
}

function hookWindow(): Window | null {
  return typeof window === 'undefined' ? null : window;
}

/** Führt die übergebenen Felder mit dem vorhandenen Testzustand zusammen (als Kopie). */
export function publishTestState(state: VQuestTestState): void {
  const target = hookWindow();
  if (target === null) return;
  target.__VQUEST__ = deepFreeze(structuredClone({ ...target.__VQUEST__, ...state }));
}

/** Setzt beim Szenenwechsel alle szenenbezogenen Felder zurück und meldet die neue Szene. */
export function resetSceneTestState(state: VQuestTestState): void {
  const target = hookWindow();
  if (target === null) return;
  const kept: Record<string, unknown> = { ...target.__VQUEST__ };
  for (const field of SCENE_FIELDS) delete kept[field];
  target.__VQUEST__ = deepFreeze(structuredClone({ ...kept, ...state }));
}
