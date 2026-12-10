// Was der Rahmen einem Minispiel zur Verfügung stellt. Phaser kommt nur als Typ vor.
import type Phaser from 'phaser';
import type { SceneUi } from '../ui/sceneUi';
import type { MinigameResult } from './types';

/** Rechteck in Spielpixeln. */
export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface LabelOptions {
  /** Mitte der Textzeile (x) und Oberkante (y) in Spielpixeln. */
  readonly x: number;
  readonly y: number;
  readonly text: string;
  readonly fontSize?: number;
  readonly bold?: boolean;
  readonly color?: 'text' | 'muted' | 'white' | 'accent';
  /** Umbruchbreite; ohne Angabe kein Umbruch. */
  readonly wrapWidth?: number;
  /** Fläche im Test-Hook, in der der Text liegen muss. */
  readonly container: string;
  /** Gefüllte Pille hinter dem Text (Hinweisleisten). */
  readonly pill?: 'accent';
}

export interface ButtonOptions {
  /** Ziel-ID im Test-Hook. */
  readonly id: string;
  /** Mitte der Schaltfläche. */
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly label: string;
  readonly fill?: 'primary' | 'accent';
  readonly container: string;
  readonly onTap: () => void;
}

/** Produkt im Test-Hook des Reaktionsspiels (Fläche in Spielpixeln). */
export interface ReactionHookItem {
  readonly key: string;
  readonly productId: string;
  readonly vegan: boolean;
  readonly price: number;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly state: 'shelf' | 'taken' | 'rejected';
}

/** Zustand des Reaktionsspiels im nur lesenden Test-Hook (`play.minigame`). */
export interface ReactionHookState {
  readonly kind: 'reaction';
  readonly phase: 'intro' | 'running' | 'paused' | 'over';
  readonly seed: number;
  readonly elapsedMs: number;
  readonly durationMs: number;
  readonly moneyLeft: number;
  readonly inCart: number;
  readonly goal: number;
  readonly mistakes: number;
  readonly missed: number;
  readonly failedPurchases: number;
  readonly endReason: 'goal' | 'time' | 'money' | null;
  /** Aktuelles Tempo in Spielpixeln je Sekunde. */
  readonly speed: number;
  /** `performance.now()` beim Erfassen dieses Schnappschusses. */
  readonly publishedAt: number;
  readonly items: readonly ReactionHookItem[];
}

/** Feld einer Zutatenliste im Test-Hook des Kleingedruckten (Fläche in Spielpixeln). */
export interface HiddenObjectHookChip {
  readonly index: number;
  readonly ingredientId: string;
  readonly animal: boolean;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly state: 'open' | 'found' | 'notAnimal' | 'missed';
}

/** Zustand des Kleingedruckten im nur lesenden Test-Hook (`play.minigame`). */
export interface HiddenObjectHookState {
  readonly kind: 'hidden-object';
  readonly phase: 'intro' | 'running' | 'reveal' | 'paused' | 'over';
  readonly seed: number;
  readonly elapsedMs: number;
  readonly durationMs: number;
  /** Nummer der aktuellen Liste, ab 0. */
  readonly listIndex: number;
  readonly listCount: number;
  readonly listId: string;
  readonly found: number;
  readonly mistakes: number;
  readonly missed: number;
  /** Maßstab T: tierische Zutaten aller Listen der Runde. */
  readonly total: number;
  readonly endReason: 'done' | 'time' | null;
  /** Art des stehenden Hinweises. */
  readonly hint: 'found' | 'notAnimal' | 'missed' | null;
  /** `performance.now()` beim Erfassen dieses Schnappschusses. */
  readonly publishedAt: number;
  /** Felder der sichtbaren Liste; leer in Einführung, Pause und nach dem Ende. */
  readonly chips: readonly HiddenObjectHookChip[];
}

/** Auswahlfeld eines Schritts im Test-Hook des Backspiels (Fläche in Spielpixeln). */
export interface PuzzleHookTile {
  readonly index: number;
  readonly optionId: string;
  readonly fit: boolean;
  readonly price: number;
  /** Wählbar nach der Rest-Regel (danach bleibt jeder offene Schritt bezahlbar). */
  readonly affordable: boolean;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly state: 'open' | 'wrong';
}

/** Zustand des Backspiels „Kuchen ohne Ei“ im nur lesenden Test-Hook (`play.minigame`). */
export interface PuzzleHookState {
  readonly kind: 'puzzle';
  readonly phase: 'intro' | 'picking' | 'done';
  readonly seed: number;
  /** Nummer des aktuellen Schritts, ab 0. */
  readonly stepIndex: number;
  readonly stepCount: number;
  readonly slotId: string;
  /** Geld zu Beginn der Runde. */
  readonly money: number;
  /** Rest-Geld. */
  readonly moneyLeft: number;
  readonly mistakes: number;
  readonly endReason: 'done' | null;
  /** Art des stehenden Hinweises. */
  readonly hint: 'fit' | 'notFit' | 'tooExpensive' | null;
  readonly chosen: readonly { readonly slotId: string; readonly optionId: string }[];
  /** Felder bedienbar (nach einem Schrittwechsel kurz gesperrt). */
  readonly ready: boolean;
  /** `performance.now()` beim Erfassen dieses Schnappschusses. */
  readonly publishedAt: number;
  /** Felder des Schritts; leer in Einführung und nach dem Ende. */
  readonly tiles: readonly PuzzleHookTile[];
}

/** Antwortfeld einer Runde im Test-Hook des Dialog-Duells (Fläche in Spielpixeln). */
export interface DialogueHookAnswer {
  readonly index: number;
  /** Stabile ID nach dem Platz in den Daten (`answer-<n>`). */
  readonly answerId: string;
  readonly moodChange: number;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly state: 'open' | 'chosen' | 'locked';
}

/** Zustand des Dialog-Duells „Sonntagsessen bei Mias Eltern“ im nur lesenden Test-Hook (`play.minigame`). */
export interface DialogueHookState {
  readonly kind: 'dialogue';
  readonly phase: 'intro' | 'asking' | 'paused' | 'reacting' | 'done';
  readonly seed: number;
  /** Nummer der aktuellen Runde ab 1, ihre ID (`round-<n>`) und die Anzahl der Runden. */
  readonly roundNumber: number;
  readonly roundId: string;
  readonly roundCount: number;
  /** Textschlüssel des Sprechers der aktuellen Runde. */
  readonly speakerKey: string;
  readonly mood: number;
  readonly startMood: number;
  /** Restliche und volle Bedenkzeit der Runde in Millisekunden. */
  readonly leftMs: number;
  readonly thinkMs: number;
  readonly slips: number;
  readonly endReason: 'done' | null;
  /** Art der stehenden Reaktion. */
  readonly reaction: 'answer' | 'silence' | null;
  readonly chosenId: string | null;
  /** `performance.now()` beim Erfassen dieses Schnappschusses. */
  readonly publishedAt: number;
  /** Felder der Runde; nur in `asking` und `reacting`, sonst leer. */
  readonly answers: readonly DialogueHookAnswer[];
}

/**
 * Feld der Quiz-Station im Test-Hook (Fläche in Spielpixeln). `key` ist der Textschlüssel des Feldes
 * (bei Richtig/Falsch `quiz.true` bzw. `quiz.false`); eine Lösung steht hier erst nach der Antwort
 * (Marker `richtig`/`falsch`).
 */
export interface QuizHookField {
  /** Ziel-ID: `quiz:option:<i>`, `quiz:true`, `quiz:false`, `quiz:left:<i>` oder `quiz:right:<i>`. */
  readonly id: string;
  readonly key: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly mark: 'offen' | 'gewählt' | 'richtig' | 'falsch';
  /** Nur Zuordnen, links: Ziel-ID des gepaarten rechten Feldes oder `null`. */
  readonly pairedWith: string | null;
}

/** Zustand der Quiz-Station „Die erste Woche“ im nur lesenden Test-Hook (`play.minigame`). */
export interface QuizHookState {
  readonly kind: 'quiz';
  readonly phase: 'intro' | 'asking' | 'feedback' | 'over';
  /** Pause-Tafel offen (Frage und Felder verdeckt). */
  readonly paused: boolean;
  readonly seed: number;
  /** Nummer der aktuellen Frage ab 1 und Anzahl der Fragen. */
  readonly questionNumber: number;
  readonly questionCount: number;
  readonly format: 'multiple-choice' | 'true-false' | 'matching' | null;
  readonly promptKey: string | null;
  /** Richtige Antworten bisher. */
  readonly correct: number;
  /** Wertung der aktuellen Frage, erst nach der Antwort. */
  readonly answerCorrect: boolean | null;
  /** „Prüfen“ (`quiz:check`) antippbar, nur Zuordnen; „Weiter“ (`quiz:next`) gibt es nur in `feedback`. */
  readonly canCheck: boolean;
  /** `performance.now()` beim Erfassen dieses Schnappschusses. */
  readonly publishedAt: number;
  /** Felder der Frage; nur in `asking` und `feedback` ohne Pause, sonst leer. */
  readonly fields: readonly QuizHookField[];
}

/** Was ein Minispiel dem Test-Hook meldet; nur serialisierbare Daten, unterschieden über `kind`. */
export type MinigameHookState = ReactionHookState | HiddenObjectHookState | PuzzleHookState | DialogueHookState | QuizHookState;

export interface MinigameHost {
  readonly scene: Phaser.Scene;
  readonly ui: SceneUi;
  /** Freie Fläche unter Vorschau-Streifen und Kopfzeile. */
  readonly area: Rect;
  /** Einfacher Text mit den Standardschriften des Spiels; liefert das belegte Rechteck. */
  addLabel(options: LabelOptions): Rect;
  /** Große Schaltfläche (mindestens 100 × 100) mit Hüpf-Rückmeldung. */
  addButton(options: ButtonOptions): void;
  /** Meldet das Ergebnis genau einmal; weitere Aufrufe werden ignoriert. */
  finish(result: MinigameResult): void;
  /**
   * Meldet einen Schnappschuss an den nur lesenden Test-Hook (`play.minigame`), zusammen mit den
   * Texten und Flächen der Szene im selben Bild. Der Rahmen kopiert; Spielende sehen nichts davon.
   */
  publish(state: MinigameHookState): void;
}
