// Etikett von „Das Kleingedruckte“: Produktname, „Zutaten:“ und die Felder im Raster.
// Ein Feld kennt nur Namen und Zustand, nie, ob die Zutat tierisch ist: Offene Felder sehen bis auf
// den Namen gleich aus (Spec „Gleiche Felder“). Alles wird gezeichnet, keine Bilder.
import type Phaser from 'phaser';
import { COLORS } from '../../config';
import type { SceneUi } from '../../ui/sceneUi';
import { makeTappable, type Tappable } from '../../ui/tapTarget';
import { breakAtHyphens } from '../shared/text';
import { CHIP_HEIGHT, CHIP_WIDTH, CHIP_WRAP, chipRect, LABEL, type ChipMark } from './rules';

/** Fläche der Etikett-Texte (Produktname, „Zutaten:“) im Test-Hook. */
export const LABEL_CONTAINER = 'hidden:label';
/** Ziel-ID und Fläche eines Feldes. */
export function chipId(index: number): string {
  return `hidden:chip:${index}`;
}

const LABEL_RADIUS = 28;
const LABEL_BORDER = 4;
const TITLE_Y = 150;
const TITLE_WRAP = 640;
const TITLE_FONT = '44px';
const INGREDIENTS_Y = 270;
const CHIP_RADIUS = 24;
const CHIP_BORDER = 4;
/** Hell-orange Füllung übersehener Felder. */
const MISSED_FILL = 0xffe2c8;
const NOT_ANIMAL_FILL = 0xe6e3ec;
const NOT_ANIMAL_ALPHA = 0.5;
/** Haken oben rechts in gefundenen Feldern (relativ zur Feldmitte). */
const CHECK = { x: CHIP_WIDTH / 2 - 40, y: -CHIP_HEIGHT / 2 + 16, size: 22, width: 6 } as const;
/** Wackeln nach einem Fehlgriff. */
export const WOBBLE_MS = 240;
const WOBBLE_PX = 8;

/** Zeichenparameter eines Feldes; hängt nur vom Zustand ab. */
export interface ChipStyle {
  readonly fill: number;
  readonly border: number;
  readonly textColor: string;
  readonly alpha: number;
  readonly check: boolean;
}

export function chipStyle(mark: ChipMark): ChipStyle {
  switch (mark) {
    case 'found':
      return { fill: COLORS.primary, border: COLORS.primary, textColor: COLORS.whiteText, alpha: 1, check: true };
    case 'notAnimal':
      return { fill: NOT_ANIMAL_FILL, border: COLORS.cardMutedBorder, textColor: COLORS.textMuted, alpha: NOT_ANIMAL_ALPHA, check: false };
    case 'missed':
      return { fill: MISSED_FILL, border: COLORS.accentValue, textColor: COLORS.text, alpha: 1, check: false };
    case 'open':
      return { fill: COLORS.card, border: COLORS.cardMutedBorder, textColor: COLORS.text, alpha: 1, check: false };
  }
}

export interface LabelChipInput {
  readonly name: string;
  readonly mark: ChipMark;
}

export interface LabelViewOptions {
  /** Oberkante der Spielfläche (alle Lagen relativ dazu). */
  readonly top: number;
  readonly title: string;
  readonly ingredientsLabel: string;
  readonly chips: readonly LabelChipInput[];
  readonly onTap: (index: number) => void;
}

interface ChipView {
  readonly root: Phaser.GameObjects.Container;
  readonly body: Phaser.GameObjects.Container;
  readonly bg: Phaser.GameObjects.Graphics;
  readonly text: Phaser.GameObjects.Text;
  readonly tappable: Tappable;
  readonly container: string;
  mark: ChipMark;
}

export interface LabelView {
  readonly root: Phaser.GameObjects.Container;
  /** Containernamen der Feldtexte (zum Melden bzw. Ausnehmen im Test-Hook). */
  readonly chipContainers: readonly string[];
  setMark(index: number, mark: ChipMark): void;
  wobble(index: number): void;
  /** Felder bedienbar oder nicht (Pause, Aufdecken, Ende). */
  setEnabled(enabled: boolean): void;
  /** Meldet Etikett- und Feldtexte samt Flächen an den Test-Hook bzw. nimmt sie heraus. */
  report(shown: boolean): void;
  destroy(): void;
}

function drawChip(graphics: Phaser.GameObjects.Graphics, style: ChipStyle): void {
  graphics.clear();
  graphics.fillStyle(style.fill, 1);
  graphics.fillRoundedRect(-CHIP_WIDTH / 2, -CHIP_HEIGHT / 2, CHIP_WIDTH, CHIP_HEIGHT, CHIP_RADIUS);
  graphics.lineStyle(CHIP_BORDER, style.border, 1);
  graphics.strokeRoundedRect(-CHIP_WIDTH / 2, -CHIP_HEIGHT / 2, CHIP_WIDTH, CHIP_HEIGHT, CHIP_RADIUS);
  if (style.check) {
    graphics.lineStyle(CHECK.width, COLORS.white, 1);
    graphics.beginPath();
    graphics.moveTo(CHECK.x, CHECK.y + CHECK.size / 2);
    graphics.lineTo(CHECK.x + CHECK.size / 3, CHECK.y + CHECK.size);
    graphics.lineTo(CHECK.x + CHECK.size, CHECK.y);
    graphics.strokePath();
  }
}

/** Baut Etikett und Felder einer Liste; jedes Feld ist über `makeTappable` antippbar. */
export function createLabelView(scene: Phaser.Scene, ui: SceneUi, options: LabelViewOptions): LabelView {
  const { top } = options;
  const root = scene.add.container(0, 0);
  const label = scene.add.graphics();
  label.fillStyle(COLORS.card, 1);
  label.fillRoundedRect(LABEL.left, top + LABEL.top, LABEL.right - LABEL.left, LABEL.bottom - LABEL.top, LABEL_RADIUS);
  label.lineStyle(LABEL_BORDER, COLORS.cardMutedBorder, 1);
  label.strokeRoundedRect(LABEL.left, top + LABEL.top, LABEL.right - LABEL.left, LABEL.bottom - LABEL.top, LABEL_RADIUS);
  root.add(label);
  const labelRect = { x: LABEL.left, y: top + LABEL.top, width: LABEL.right - LABEL.left, height: LABEL.bottom - LABEL.top };

  const centerX = (LABEL.left + LABEL.right) / 2;
  ui.addText(root, centerX, top + TITLE_Y, options.title, LABEL_CONTAINER, {
    fontSize: TITLE_FONT,
    fontStyle: 'bold',
    align: 'center',
    color: COLORS.primaryText,
    wordWrap: { width: TITLE_WRAP, useAdvancedWrap: false },
  }).setOrigin(0.5, 0);
  ui.addText(root, centerX, top + INGREDIENTS_Y, options.ingredientsLabel, LABEL_CONTAINER, {
    color: COLORS.textMuted,
  }).setOrigin(0.5, 0);

  const chips: ChipView[] = options.chips.map((chip, index) => {
    const rect = chipRect(index);
    const container = chipId(index);
    const chipRoot = scene.add.container(rect.x + rect.width / 2, top + rect.y + rect.height / 2);
    const body = scene.add.container(0, 0);
    chipRoot.add(body);
    const bg = scene.add.graphics();
    const style = chipStyle(chip.mark);
    drawChip(bg, style);
    body.add(bg);
    // Umbruch nur an Leerzeichen (ohne useAdvancedWrap, der mitten im Wort bricht)
    const text = ui.addText(body, 0, 0, chip.name, container, {
      align: 'center',
      color: style.textColor,
      wordWrap: { width: CHIP_WRAP, useAdvancedWrap: false },
    });
    text.setOrigin(0.5);
    // Ein einzelnes Wort breiter als die Umbruchbreite darf nur am Bindestrich umbrechen
    if (text.width > CHIP_WRAP) text.setText(breakAtHyphens(chip.name));
    body.setAlpha(style.alpha);
    root.add(chipRoot);
    const tappable = makeTappable(ui, chipRoot, {
      id: container,
      width: CHIP_WIDTH,
      height: CHIP_HEIGHT,
      onTap: () => options.onTap(index),
    });
    return { root: chipRoot, body, bg, text, tappable, container, mark: chip.mark };
  });

  const chipRects = options.chips.map((_, index) => {
    const rect = chipRect(index);
    return { x: rect.x, y: top + rect.y, width: rect.width, height: rect.height };
  });

  return {
    root,
    chipContainers: chips.map((chip) => chip.container),
    setMark(index, mark) {
      const chip = chips[index];
      if (chip === undefined || chip.mark === mark) return;
      chip.mark = mark;
      const style = chipStyle(mark);
      drawChip(chip.bg, style);
      chip.text.setColor(style.textColor);
      chip.body.setAlpha(style.alpha);
    },
    wobble(index) {
      const chip = chips[index];
      if (chip === undefined) return;
      scene.tweens.killTweensOf(chip.body);
      chip.body.x = 0;
      scene.tweens.add({ targets: chip.body, x: WOBBLE_PX, duration: WOBBLE_MS / 4, yoyo: true, repeat: 1, ease: 'Sine.easeInOut' });
    },
    setEnabled(enabled) {
      for (const chip of chips) chip.tappable.setEnabled(enabled);
    },
    report(shown) {
      ui.setTextsReported(LABEL_CONTAINER, shown);
      ui.setContainer(LABEL_CONTAINER, shown ? labelRect : null);
      chips.forEach((chip, index) => {
        ui.setTextsReported(chip.container, shown);
        ui.setContainer(chip.container, shown ? (chipRects[index] ?? null) : null);
      });
    },
    destroy() {
      for (const chip of chips) {
        scene.tweens.killTweensOf(chip.body);
        ui.setContainer(chip.container, null);
        ui.setTextsReported(chip.container, true);
      }
      ui.setContainer(LABEL_CONTAINER, null);
      ui.setTextsReported(LABEL_CONTAINER, true);
      root.destroy();
    },
  };
}
