// Ansicht der Quiz-Station: Lage der Bereiche, Fragekarte und Antwortfelder. Alles wird gezeichnet,
// keine Bilder. Offene Felder sehen bis auf den Text gleich aus; nach der Antwort tragen richtige und
// falsche Felder zusätzlich zur Farbe ein Symbol im Text (nie Farbe allein).
import type Phaser from 'phaser';
import { COLORS } from '../../config';
import type { SceneUi } from '../../ui/sceneUi';
import { makeTappable, type Tappable } from '../../ui/tapTarget';
import type { Rect } from '../host';
import type { FieldMark } from './rules';

/** Lage relativ zur Oberkante der Spielfläche (design.md, Entscheidung 5); unterste Kante 1104 < 1112. */
export const LAYOUT = Object.freeze({
  bar: { top: 10, height: 100 },
  questionPill: { left: 20, width: 340 },
  pauseButton: { left: 510, width: 190, height: 100 },
  card: { left: 20, right: 700, top: 126, bottom: 356 },
  fieldsTop: 372,
  fieldHeight: 100,
  fieldGap: 16,
  /** Multiple Choice: Felder untereinander. */
  option: { left: 40, width: 640 },
  /** Richtig/Falsch: zwei Felder nebeneinander, „Richtig“ links. */
  truth: { left: 40, width: 310, gap: 20, height: 150 },
  /** Zuordnen: zwei Spalten. */
  column: { leftX: 20, rightX: 370, width: 330 },
  feedback: { top: 832, height: 160, wrap: 680 },
  /** „Prüfen“ und „Weiter“ teilen sich den Platz unten. */
  button: { top: 1004, width: 400, height: 100 },
  intro: { top: 150, height: 620, titleY: 190, textY: 310, textWrap: 600, buttonY: 660 },
});

const CENTER_X = 360;
const CARD_RADIUS = 28;
const CARD_BORDER = 4;
const PROMPT_TOP = 24;
const PROMPT_FONT = '34px';
const PROMPT_WRAP = 620;
const FIELD_RADIUS = 24;
const FIELD_BORDER = 4;
const MARK_BORDER = 8;
const FIELD_TEXT_MARGIN = 30;
const DIMMED_ALPHA = 0.45;
/** Zusätzliche Farben nach der Antwort (immer mit Symbol im Text). */
const RIGHT_FILL = 0xe3f4ea;
const WRONG_FILL = 0xfbe3e1;
const WRONG_BORDER = 0xc0392b;

export const CARD_CONTAINER = 'quiz:card';

/** Fläche der Fragekarte (in Spielpixeln). */
export function cardRect(top: number): Rect {
  const { card } = LAYOUT;
  return { x: card.left, y: top + card.top, width: card.right - card.left, height: card.bottom - card.top };
}

/** Fläche der Zeile `row` einer Spalte bzw. des Multiple-Choice-Feldes (relativ zur Oberkante der Spielfläche). */
function rowY(row: number): number {
  return LAYOUT.fieldsTop + row * (LAYOUT.fieldHeight + LAYOUT.fieldGap);
}

export function optionRect(top: number, index: number): Rect {
  return { x: LAYOUT.option.left, y: top + rowY(index), width: LAYOUT.option.width, height: LAYOUT.fieldHeight };
}

export function truthRect(top: number, value: boolean): Rect {
  const { truth } = LAYOUT;
  const x = value ? truth.left : truth.left + truth.width + truth.gap;
  return { x, y: top + LAYOUT.fieldsTop, width: truth.width, height: truth.height };
}

export function columnRect(top: number, side: 'left' | 'right', row: number): Rect {
  const { column } = LAYOUT;
  return { x: side === 'left' ? column.leftX : column.rightX, y: top + rowY(row), width: column.width, height: LAYOUT.fieldHeight };
}

export function feedbackRect(top: number): Rect {
  const { feedback } = LAYOUT;
  return { x: CENTER_X - feedback.wrap / 2, y: top + feedback.top, width: feedback.wrap, height: feedback.height };
}

export function buttonRect(top: number): Rect {
  const { button } = LAYOUT;
  return { x: CENTER_X - button.width / 2, y: top + button.top, width: button.width, height: button.height };
}

// ---------------------------------------------------------------------------------------------
// Fragekarte
// ---------------------------------------------------------------------------------------------

export interface QuestionCard {
  readonly root: Phaser.GameObjects.Container;
  setPrompt(prompt: string): void;
  destroy(): void;
}

export function createQuestionCard(scene: Phaser.Scene, ui: SceneUi, top: number): QuestionCard {
  const rect = cardRect(top);
  const root = scene.add.container(0, 0);
  const card = scene.add.graphics();
  card.fillStyle(COLORS.card, 1);
  card.fillRoundedRect(rect.x, rect.y, rect.width, rect.height, CARD_RADIUS);
  card.lineStyle(CARD_BORDER, COLORS.cardMutedBorder, 1);
  card.strokeRoundedRect(rect.x, rect.y, rect.width, rect.height, CARD_RADIUS);
  root.add(card);
  const prompt = ui
    .addText(root, CENTER_X, rect.y + PROMPT_TOP, '', CARD_CONTAINER, {
      fontSize: PROMPT_FONT,
      fontStyle: 'bold',
      align: 'center',
      lineSpacing: 4,
      wordWrap: { width: PROMPT_WRAP, useAdvancedWrap: false },
    })
    .setOrigin(0.5, 0);
  ui.setContainer(CARD_CONTAINER, rect);
  return {
    root,
    setPrompt(text) {
      prompt.setText(text);
    },
    destroy() {
      ui.setContainer(CARD_CONTAINER, null);
      ui.setTextsReported(CARD_CONTAINER, true);
      root.destroy();
    },
  };
}

// ---------------------------------------------------------------------------------------------
// Antwortfeld
// ---------------------------------------------------------------------------------------------

export interface FieldView {
  /** Ziel-ID und Fläche im Test-Hook. */
  readonly id: string;
  readonly key: string;
  rect: Rect;
  readonly root: Phaser.GameObjects.Container;
  readonly tappable: Tappable;
  /** Zeigt Marker und Text; `dimmed` blendet unbeteiligte Felder nach der Antwort ab. */
  show(mark: FieldMark, text: string, options?: { readonly dimmed?: boolean; readonly selected?: boolean }): void;
  /** Verschiebt das Feld (Zuordnen nach dem Prüfen: richtige Paare nebeneinander). */
  moveTo(rect: Rect): void;
  destroy(): void;
}

export interface FieldOptions {
  readonly id: string;
  /** Textschlüssel des Feldes (für den Test-Hook). */
  readonly key: string;
  readonly rect: Rect;
  readonly text: string;
  readonly onTap: () => void;
}

/** Zeichnet den Hintergrund eines Feldes nach Marker; offene Felder sehen alle gleich aus. */
function drawField(graphics: Phaser.GameObjects.Graphics, width: number, height: number, mark: FieldMark, selected: boolean): void {
  graphics.clear();
  const fill = mark === 'richtig' ? RIGHT_FILL : mark === 'falsch' ? WRONG_FILL : COLORS.card;
  graphics.fillStyle(fill, 1);
  graphics.fillRoundedRect(-width / 2, -height / 2, width, height, FIELD_RADIUS);
  if (mark === 'richtig') graphics.lineStyle(MARK_BORDER, COLORS.primary, 1);
  else if (mark === 'falsch') graphics.lineStyle(MARK_BORDER, WRONG_BORDER, 1);
  else if (selected) graphics.lineStyle(MARK_BORDER, COLORS.accentValue, 1);
  else if (mark === 'gewählt') graphics.lineStyle(MARK_BORDER, COLORS.primary, 1);
  else graphics.lineStyle(FIELD_BORDER, COLORS.cardMutedBorder, 1);
  graphics.strokeRoundedRect(-width / 2, -height / 2, width, height, FIELD_RADIUS);
}

export function createField(scene: Phaser.Scene, ui: SceneUi, parent: Phaser.GameObjects.Container, options: FieldOptions): FieldView {
  const { rect } = options;
  const root = scene.add.container(rect.x + rect.width / 2, rect.y + rect.height / 2);
  const bg = scene.add.graphics();
  drawField(bg, rect.width, rect.height, 'offen', false);
  root.add(bg);
  const label = ui
    .addText(root, 0, 0, options.text, options.id, {
      align: 'center',
      wordWrap: { width: rect.width - FIELD_TEXT_MARGIN, useAdvancedWrap: false },
    })
    .setOrigin(0.5);
  parent.add(root);
  ui.setContainer(options.id, rect);
  const tappable = makeTappable(ui, root, { id: options.id, width: rect.width, height: rect.height, onTap: options.onTap });
  const view: FieldView = {
    id: options.id,
    key: options.key,
    rect,
    root,
    tappable,
    show(mark, text, extra = {}) {
      drawField(bg, view.rect.width, view.rect.height, mark, extra.selected === true);
      label.setText(text);
      root.setAlpha(extra.dimmed === true ? DIMMED_ALPHA : 1);
    },
    moveTo(next) {
      view.rect = next;
      root.setPosition(next.x + next.width / 2, next.y + next.height / 2);
      ui.setContainer(options.id, next);
    },
    destroy() {
      ui.setContainer(options.id, null);
      ui.setTextsReported(options.id, true);
      root.destroy();
    },
  };
  return view;
}
