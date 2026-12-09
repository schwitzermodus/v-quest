// Rezeptkarte von „Kuchen ohne Ei“: Titel und ein Platz je Schritt (z. B. Ei, Butter, Milch).
// Gefüllte Plätze zeigen den Namen der gewählten Zutat, offene einen gedämpften Platzhalter.
// Alles wird gezeichnet, keine Bilder.
import type Phaser from 'phaser';
import { COLORS } from '../../config';
import type { SceneUi } from '../../ui/sceneUi';

/** Fläche der Rezepttexte im Test-Hook. */
export const RECIPE_CONTAINER = 'puzzle:recipe';
/** Rezeptkarte (Spielpixel relativ zur Oberkante der Spielfläche). */
export const RECIPE = Object.freeze({ left: 20, right: 700, top: 130, bottom: 480 });

const RADIUS = 28;
const BORDER = 4;
const TITLE_Y = 150;
const TITLE_FONT = '44px';
const TITLE_WRAP = 640;
/** Mitte der ersten Zeile und Abstand der Zeilen. */
const ROW_FIRST_Y = 255;
const ROW_STEP = 80;
const LABEL_X = 60;
const VALUE_X = 260;
const VALUE_WRAP = 420;
/** Trennlinie zwischen den Zeilen. */
const LINE_INSET = 40;

export interface RecipeRowInput {
  readonly label: string;
  readonly value: string | null;
}

export interface RecipeViewOptions {
  /** Oberkante der Spielfläche (alle Lagen relativ dazu). */
  readonly top: number;
  readonly title: string;
  /** Platzhalter offener Plätze. */
  readonly emptyText: string;
  readonly rows: readonly RecipeRowInput[];
}

export interface RecipeView {
  readonly root: Phaser.GameObjects.Container;
  /** Füllt den Platz `index` mit dem Namen der Zutat. */
  setValue(index: number, value: string): void;
  /** Meldet die Rezepttexte samt Fläche an den Test-Hook bzw. nimmt sie heraus. */
  report(shown: boolean): void;
  destroy(): void;
}

/** Baut die Rezeptkarte mit einem Platz je Zeile. */
export function createRecipeView(scene: Phaser.Scene, ui: SceneUi, options: RecipeViewOptions): RecipeView {
  const { top } = options;
  const root = scene.add.container(0, 0);
  const card = scene.add.graphics();
  const width = RECIPE.right - RECIPE.left;
  const height = RECIPE.bottom - RECIPE.top;
  card.fillStyle(COLORS.card, 1);
  card.fillRoundedRect(RECIPE.left, top + RECIPE.top, width, height, RADIUS);
  card.lineStyle(BORDER, COLORS.cardMutedBorder, 1);
  card.strokeRoundedRect(RECIPE.left, top + RECIPE.top, width, height, RADIUS);
  options.rows.forEach((_, index) => {
    if (index === 0) return;
    const y = top + ROW_FIRST_Y + (index - 0.5) * ROW_STEP;
    card.lineStyle(2, COLORS.cardMutedBorder, 1);
    card.beginPath();
    card.moveTo(RECIPE.left + LINE_INSET, y);
    card.lineTo(RECIPE.right - LINE_INSET, y);
    card.strokePath();
  });
  root.add(card);
  const rect = { x: RECIPE.left, y: top + RECIPE.top, width, height };

  ui.addText(root, (RECIPE.left + RECIPE.right) / 2, top + TITLE_Y, options.title, RECIPE_CONTAINER, {
    fontSize: TITLE_FONT,
    fontStyle: 'bold',
    align: 'center',
    color: COLORS.primaryText,
    wordWrap: { width: TITLE_WRAP, useAdvancedWrap: false },
  }).setOrigin(0.5, 0);

  const values = options.rows.map((row, index) => {
    const y = top + ROW_FIRST_Y + index * ROW_STEP;
    ui.addText(root, LABEL_X, y, row.label, RECIPE_CONTAINER, { fontStyle: 'bold' }).setOrigin(0, 0.5);
    return ui
      .addText(root, VALUE_X, y, row.value ?? options.emptyText, RECIPE_CONTAINER, {
        color: row.value === null ? COLORS.textMuted : COLORS.primaryText,
        fontStyle: row.value === null ? 'normal' : 'bold',
        wordWrap: { width: VALUE_WRAP, useAdvancedWrap: false },
      })
      .setOrigin(0, 0.5);
  });

  return {
    root,
    setValue(index, value) {
      const text = values[index];
      if (text === undefined) return;
      text.setText(value);
      text.setColor(COLORS.primaryText);
      text.setFontStyle('bold');
    },
    report(shown) {
      ui.setTextsReported(RECIPE_CONTAINER, shown);
      ui.setContainer(RECIPE_CONTAINER, shown ? rect : null);
    },
    destroy() {
      ui.setContainer(RECIPE_CONTAINER, null);
      ui.setTextsReported(RECIPE_CONTAINER, true);
      root.destroy();
    },
  };
}
