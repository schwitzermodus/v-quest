// Kärtchen eines Produkts im Wocheneinkauf: weiße Karte mit Rand und gezeichneter Packungsform in
// Produktfarbe, Spielpreis und Name. Nur Formen aus Graphics, keine Texturen, keine Emojis, keine Tiere.
// Das Kärtchen wird einmal gezeichnet und danach nur verschoben (Leistung am Handy).
import Phaser from 'phaser';
import { COLORS } from '../../config';
import type { ProductShape } from '../../content';
import type { SceneUi } from '../../ui/sceneUi';
import { breakAtHyphens } from '../shared/text';
import { CARD_HEIGHT, CARD_WIDTH } from './rules';

const RADIUS = 24;
const BORDER = 4;
const PADDING = 12;
/** Größe des Feldes für die Packungsform oben links. */
const SHAPE_SIZE = 44;
/** Umbruchbreite des Namens (Kärtchen 230 − 2 × 12). */
export const NAME_WRAP_WIDTH = 206;
/** Oberkante des Namens relativ zur Kärtchenmitte. */
const NAME_TOP = -CARD_HEIGHT / 2 + PADDING + SHAPE_SIZE + 6;
const OUTLINE = 0x3b3355;

export interface ProductCardOptions {
  readonly key: string;
  readonly shape: ProductShape;
  /** Hex-Farbe #RRGGBB. */
  readonly color: string;
  readonly name: string;
  readonly price: string;
}

export interface ProductCard {
  /** Äußerer Container: wird je Bild verschoben (Mitte des Kärtchens). */
  readonly root: Phaser.GameObjects.Container;
  /** Innerer Container: Wackeln bei Fehlgriff, ohne die Lage zu stören. */
  readonly body: Phaser.GameObjects.Container;
  /** Fläche der Texte im Test-Hook. */
  readonly container: string;
}

/** Umbruch nach Bindestrichen: gemeinsam in ../shared/text.ts, hier für bestehende Importe weitergereicht. */
export { breakAtHyphens };

function hexColor(value: string): number {
  return Number.parseInt(value.replace('#', ''), 16);
}

/** Zeichnet die Packungsform in ein Feld von SHAPE_SIZE × SHAPE_SIZE mit linker oberer Ecke (x, y). */
export function drawPackage(graphics: Phaser.GameObjects.Graphics, shape: ProductShape, color: number, x: number, y: number): void {
  const s = SHAPE_SIZE;
  graphics.fillStyle(color, 1);
  graphics.lineStyle(3, OUTLINE, 0.6);
  const both = (draw: () => void, stroke: () => void): void => {
    draw();
    stroke();
  };
  switch (shape) {
    case 'bottle':
      both(
        () => {
          graphics.fillRect(x + s * 0.38, y, s * 0.24, s * 0.22);
          graphics.fillRoundedRect(x + s * 0.2, y + s * 0.2, s * 0.6, s * 0.8, 8);
        },
        () => {
          graphics.strokeRect(x + s * 0.38, y, s * 0.24, s * 0.22);
          graphics.strokeRoundedRect(x + s * 0.2, y + s * 0.2, s * 0.6, s * 0.8, 8);
        },
      );
      break;
    case 'block':
      both(
        () => graphics.fillRoundedRect(x, y + s * 0.25, s, s * 0.55, 6),
        () => graphics.strokeRoundedRect(x, y + s * 0.25, s, s * 0.55, 6),
      );
      break;
    case 'box':
      both(
        () => graphics.fillRect(x + s * 0.1, y + s * 0.1, s * 0.8, s * 0.85),
        () => {
          graphics.strokeRect(x + s * 0.1, y + s * 0.1, s * 0.8, s * 0.85);
          graphics.lineBetween(x + s * 0.1, y + s * 0.3, x + s * 0.9, y + s * 0.3);
        },
      );
      break;
    case 'can':
      both(
        () => graphics.fillRect(x + s * 0.18, y + s * 0.1, s * 0.64, s * 0.8),
        () => {
          graphics.strokeRect(x + s * 0.18, y + s * 0.1, s * 0.64, s * 0.8);
          graphics.lineBetween(x + s * 0.18, y + s * 0.25, x + s * 0.82, y + s * 0.25);
          graphics.lineBetween(x + s * 0.18, y + s * 0.75, x + s * 0.82, y + s * 0.75);
        },
      );
      break;
    case 'tub': {
      const points = [
        new Phaser.Math.Vector2(x + s * 0.08, y + s * 0.25),
        new Phaser.Math.Vector2(x + s * 0.92, y + s * 0.25),
        new Phaser.Math.Vector2(x + s * 0.8, y + s),
        new Phaser.Math.Vector2(x + s * 0.2, y + s),
      ];
      both(
        () => {
          graphics.fillPoints(points, true);
          graphics.fillRect(x, y + s * 0.1, s, s * 0.16);
        },
        () => {
          graphics.strokePoints(points, true);
          graphics.strokeRect(x, y + s * 0.1, s, s * 0.16);
        },
      );
      break;
    }
    case 'wedge': {
      const points = [
        new Phaser.Math.Vector2(x, y + s * 0.9),
        new Phaser.Math.Vector2(x + s, y + s * 0.9),
        new Phaser.Math.Vector2(x + s, y + s * 0.2),
      ];
      both(
        () => graphics.fillPoints(points, true),
        () => graphics.strokePoints(points, true),
      );
      break;
    }
    case 'bag': {
      const tie = [
        new Phaser.Math.Vector2(x + s * 0.3, y),
        new Phaser.Math.Vector2(x + s * 0.7, y),
        new Phaser.Math.Vector2(x + s * 0.5, y + s * 0.2),
      ];
      both(
        () => {
          graphics.fillRoundedRect(x + s * 0.1, y + s * 0.18, s * 0.8, s * 0.82, 12);
          graphics.fillPoints(tie, true);
        },
        () => {
          graphics.strokeRoundedRect(x + s * 0.1, y + s * 0.18, s * 0.8, s * 0.82, 12);
          graphics.strokePoints(tie, true);
        },
      );
      break;
    }
    case 'round':
      both(
        () => graphics.fillCircle(x + s / 2, y + s * 0.58, s * 0.4),
        () => {
          graphics.strokeCircle(x + s / 2, y + s * 0.58, s * 0.4);
          graphics.lineBetween(x + s / 2, y + s * 0.18, x + s * 0.6, y);
        },
      );
      break;
    case 'pack':
      both(
        () => {
          graphics.fillRoundedRect(x, y + s * 0.2, s, s * 0.65, 6);
          graphics.fillStyle(COLORS.white, 0.7);
          graphics.fillRect(x + s * 0.2, y + s * 0.35, s * 0.6, s * 0.3);
        },
        () => graphics.strokeRoundedRect(x, y + s * 0.2, s, s * 0.65, 6),
      );
      break;
  }
}

/**
 * Baut ein Kärtchen (Mitte im Ursprung des Containers). Texte laufen über `ui` in der Fläche
 * `product:<key>`; ob sie gemeldet werden, entscheidet index.ts je Meldung.
 */
export function createProductCard(scene: Phaser.Scene, ui: SceneUi, options: ProductCardOptions): ProductCard {
  const container = `product:${options.key}`;
  const color = hexColor(options.color);
  const root = scene.add.container(0, 0);
  const body = scene.add.container(0, 0);
  root.add(body);

  const bg = scene.add.graphics();
  bg.fillStyle(COLORS.card, 1);
  bg.fillRoundedRect(-CARD_WIDTH / 2, -CARD_HEIGHT / 2, CARD_WIDTH, CARD_HEIGHT, RADIUS);
  bg.lineStyle(BORDER, color, 1);
  bg.strokeRoundedRect(-CARD_WIDTH / 2, -CARD_HEIGHT / 2, CARD_WIDTH, CARD_HEIGHT, RADIUS);
  drawPackage(bg, options.shape, color, -CARD_WIDTH / 2 + PADDING + 4, -CARD_HEIGHT / 2 + PADDING);
  body.add(bg);

  ui.addText(body, CARD_WIDTH / 2 - PADDING - 4, -CARD_HEIGHT / 2 + PADDING, options.price, container, {
    fontStyle: 'bold',
  }).setOrigin(1, 0);
  // Umbruch nur an Leerzeichen (ohne useAdvancedWrap, der mitten im Wort bricht)
  const name = ui
    .addText(body, 0, NAME_TOP, options.name, container, {
      align: 'center',
      wordWrap: { width: NAME_WRAP_WIDTH, useAdvancedWrap: false },
    })
    .setOrigin(0.5, 0);
  // Ein einzelnes Wort breiter als die Umbruchbreite darf nur am Bindestrich umbrechen
  if (name.width > NAME_WRAP_WIDTH) name.setText(breakAtHyphens(options.name));

  ui.setTextsReported(container, false);
  return { root, body, container };
}
