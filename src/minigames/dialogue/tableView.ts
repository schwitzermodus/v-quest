// Tisch des Dialog-Duells: Stimmungsbalken mit Zahl, Sprecher-Schild mit Farbpunkt und Spruch-Karte.
// Alles wird gezeichnet, keine Bilder. Die Zahl steht als Text neben dem Balken (ohne Farbe lesbar).
import type Phaser from 'phaser';
import { COLORS } from '../../config';
import { drawCharacter } from '../../ui/characterArt';
import type { SceneUi } from '../../ui/sceneUi';
import { MOOD_MAX } from './rules';

/** Flächen der Texte im Test-Hook. */
export const MOOD_CONTAINER = 'dialogue:mood';
export const CARD_CONTAINER = 'dialogue:card';

/** Lage relativ zur Oberkante der Spielfläche (design.md, Entscheidung 4). */
export const MOOD = Object.freeze({ top: 130, height: 56, textX: 20, barLeft: 280, barRight: 700, barHeight: 32 });
export const CARD = Object.freeze({ left: 20, right: 700, top: 192, bottom: 396 });

const CARD_RADIUS = 28;
const CARD_BORDER = 4;
const BAR_RADIUS = 16;
const BAR_BORDER = 3;
/** Sprecher-Schild: Farbpunkt und Name in der ersten Zeile der Karte. */
const SPEAKER_Y = 32;
const DOT_X = 56;
const DOT_RADIUS = 12;
const SPEAKER_X = 80;
/** Spruch unter dem Schild. */
const PROMPT_Y = 66;
const PROMPT_FONT = '34px';
const PROMPT_WRAP = 620;
/** Farbpunkte der Sprecher der Reihe nach (nur Schmuck, keine Bedeutung). */
/** Größe und Abstand der Figuren in der Kartenecke. */
const FIGURE_SIZE = 56;
const FIGURE_GAP = 8;
const FIGURE_MARGIN = 16;
const SPEAKER_DOTS: readonly number[] = [0xe05d8a, 0x4a90d9, 0x3a9d5d, 0xff8c42, 0x8a6bc9];

/** Figur am Tisch (Id und Farbe aus den Leveldaten). */
export interface TableFigure {
  readonly characterId: string;
  readonly color: string;
}

export interface TableViewOptions {
  /** Oberkante der Spielfläche (alle Lagen relativ dazu). */
  readonly top: number;
  /** Figuren in der rechten oberen Ecke der Karte, von rechts nach links; Schmuck ohne Tippfläche. */
  readonly figures?: readonly TableFigure[];
}

export interface TableView {
  readonly root: Phaser.GameObjects.Container;
  /** Sprecher (Name, Platz der Runde für den Farbpunkt) und Spruch der Runde. */
  setRound(speaker: string, roundIndex: number, prompt: string): void;
  /** Stimmung 0–100: Text und Füllung des Balkens. */
  setMood(mood: number, label: string): void;
  /** Meldet Karte und Balken samt Flächen an den Test-Hook bzw. nimmt die Texte heraus. */
  report(cardShown: boolean): void;
  destroy(): void;
}

/** Fläche der Spruch-Karte (in Spielpixeln). */
export function cardRect(top: number): { x: number; y: number; width: number; height: number } {
  return { x: CARD.left, y: top + CARD.top, width: CARD.right - CARD.left, height: CARD.bottom - CARD.top };
}

/** Fläche der Stimmungszeile (in Spielpixeln). */
export function moodRect(top: number): { x: number; y: number; width: number; height: number } {
  return { x: 0, y: top + MOOD.top, width: 720, height: MOOD.height };
}

/** Baut Stimmungsbalken, Sprecher-Schild und Spruch-Karte. */
export function createTableView(scene: Phaser.Scene, ui: SceneUi, options: TableViewOptions): TableView {
  const { top } = options;
  const root = scene.add.container(0, 0);

  // Stimmungszeile
  const moodY = top + MOOD.top + MOOD.height / 2;
  const moodText = ui.addText(root, MOOD.textX, moodY, '', MOOD_CONTAINER, { fontStyle: 'bold' }).setOrigin(0, 0.5);
  const bar = scene.add.graphics();
  root.add(bar);
  const barWidth = MOOD.barRight - MOOD.barLeft;
  const barTop = moodY - MOOD.barHeight / 2;
  const drawBar = (mood: number): void => {
    bar.clear();
    bar.fillStyle(COLORS.barTrack, 1);
    bar.fillRoundedRect(MOOD.barLeft, barTop, barWidth, MOOD.barHeight, BAR_RADIUS);
    const fill = Math.round((barWidth * Math.max(0, Math.min(MOOD_MAX, mood))) / MOOD_MAX);
    if (fill > 0) {
      bar.fillStyle(COLORS.primary, 1);
      bar.fillRoundedRect(MOOD.barLeft, barTop, fill, MOOD.barHeight, Math.min(BAR_RADIUS, fill / 2));
    }
    bar.lineStyle(BAR_BORDER, COLORS.cardMutedBorder, 1);
    bar.strokeRoundedRect(MOOD.barLeft, barTop, barWidth, MOOD.barHeight, BAR_RADIUS);
  };

  // Spruch-Karte mit Sprecher-Schild
  const rect = cardRect(top);
  const card = scene.add.graphics();
  card.fillStyle(COLORS.card, 1);
  card.fillRoundedRect(rect.x, rect.y, rect.width, rect.height, CARD_RADIUS);
  card.lineStyle(CARD_BORDER, COLORS.cardMutedBorder, 1);
  card.strokeRoundedRect(rect.x, rect.y, rect.width, rect.height, CARD_RADIUS);
  root.add(card);
  const dot = scene.add.graphics();
  root.add(dot);
  (options.figures ?? []).forEach((figure, index) => {
    const x = CARD.right - FIGURE_MARGIN - FIGURE_SIZE / 2 - index * (FIGURE_SIZE + FIGURE_GAP);
    drawCharacter(scene, root, figure.characterId, figure.color, x, rect.y + SPEAKER_Y, FIGURE_SIZE);
  });
  const speakerText = ui
    .addText(root, CARD.left + SPEAKER_X, rect.y + SPEAKER_Y, '', CARD_CONTAINER, { fontStyle: 'bold', color: COLORS.primaryText })
    .setOrigin(0, 0.5);
  const promptText = ui
    .addText(root, (CARD.left + CARD.right) / 2, rect.y + PROMPT_Y, '', CARD_CONTAINER, {
      fontSize: PROMPT_FONT,
      align: 'center',
      wordWrap: { width: PROMPT_WRAP, useAdvancedWrap: false },
    })
    .setOrigin(0.5, 0);

  return {
    root,
    setRound(speaker, roundIndex, prompt) {
      speakerText.setText(speaker);
      promptText.setText(prompt);
      dot.clear();
      dot.fillStyle(SPEAKER_DOTS[roundIndex % SPEAKER_DOTS.length] ?? COLORS.primary, 1);
      dot.fillCircle(CARD.left + DOT_X, rect.y + SPEAKER_Y, DOT_RADIUS);
    },
    setMood(mood, label) {
      moodText.setText(label);
      drawBar(mood);
    },
    report(cardShown) {
      ui.setTextsReported(CARD_CONTAINER, cardShown);
      ui.setContainer(CARD_CONTAINER, rect);
      ui.setContainer(MOOD_CONTAINER, moodRect(top));
    },
    destroy() {
      ui.setContainer(CARD_CONTAINER, null);
      ui.setContainer(MOOD_CONTAINER, null);
      ui.setTextsReported(CARD_CONTAINER, true);
      root.destroy();
    },
  };
}
