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
}
