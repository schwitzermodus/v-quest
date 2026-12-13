// Lebenswerte-Leiste: Beziehungen, Budget, Gelassenheit mit Zahl (0–100) und Füllstand.
// Wiederverwendbar für minigame-framework; `update(values)` nach jedem verbuchten Ergebnis.
import Phaser from 'phaser';
import { COLORS, PALETTE, STYLE } from '../config';
import { LIFE_VALUE_KEYS, MAX_LIFE_VALUE, type LifeValueKey, type LifeValues } from '../core';
import { t } from '../i18n';
import type { HookRect } from '../testHook';
import type { SceneUi } from './sceneUi';
import { drawStickerPanel } from './stickerPanel';

export const LIFE_VALUES_CONTAINER = 'lifeValues';

const ROW_HEIGHT = 50;
const PADDING_Y = 2;
const LABEL_X = 24;
const BAR_X = 250;
const BAR_WIDTH = 300;
const BAR_HEIGHT = 28;
const NUMBER_RIGHT = 24;
/** Kontur der Füllstandsleisten. */
const BAR_OUTLINE = 4;

export interface LifeValueReport {
  readonly key: LifeValueKey;
  readonly value: number;
  /** Füllstand 0..1 = Wert / 100. */
  readonly fill: number;
}

export class LifeValuesBar {
  readonly container: Phaser.GameObjects.Container;
  readonly rect: HookRect;
  private readonly rows = new Map<LifeValueKey, { fill: Phaser.GameObjects.Graphics; number: Phaser.GameObjects.Text; shown: { value: number } }>();
  private values: LifeValues;

  constructor(ui: SceneUi, x: number, y: number, width: number, values: LifeValues) {
    const scene = ui.scene;
    this.values = values;
    const height = LIFE_VALUE_KEYS.length * ROW_HEIGHT + 2 * PADDING_Y + 6;
    this.rect = { x, y, width, height };
    this.container = scene.add.container(x, y);

    // Weiße Sticker-Fläche: Kontur und harter Schatten (der Schatten ragt nach rechts unten heraus)
    const panel = drawStickerPanel(scene, this.container, {
      width,
      height,
      fill: PALETTE.white,
      radius: STYLE.radius,
      x: width / 2,
      y: height / 2,
    });
    ui.trackPanel(LIFE_VALUES_CONTAINER, panel);

    LIFE_VALUE_KEYS.forEach((key, index) => {
      const rowY = PADDING_Y + 3 + index * ROW_HEIGHT + ROW_HEIGHT / 2;
      ui.addText(this.container, LABEL_X, rowY, t(`lifeValues.${key}`), LIFE_VALUES_CONTAINER).setOrigin(0, 0.5);
      const track = scene.add.graphics();
      track.fillStyle(COLORS.barTrack, 1);
      track.fillRoundedRect(BAR_X, rowY - BAR_HEIGHT / 2, BAR_WIDTH, BAR_HEIGHT, BAR_HEIGHT / 2);
      const fill = scene.add.graphics();
      fill.setPosition(BAR_X, rowY - BAR_HEIGHT / 2);
      // Kontur über dem Füllstand, damit die Leiste wie ein Sticker wirkt
      const frame = scene.add.graphics();
      frame.lineStyle(BAR_OUTLINE, PALETTE.ink, 1);
      frame.strokeRoundedRect(BAR_X, rowY - BAR_HEIGHT / 2, BAR_WIDTH, BAR_HEIGHT, BAR_HEIGHT / 2);
      const number = ui
        .addText(this.container, width - NUMBER_RIGHT, rowY, String(values[key]), LIFE_VALUES_CONTAINER, {
          fontStyle: '900',
        })
        .setOrigin(1, 0.5);
      this.container.add([track, fill, frame]);
      const shown = { value: values[key] };
      this.rows.set(key, { fill, number, shown });
      drawFill(fill, key, shown.value);
    });
  }

  /** Zeigt neue Werte; der Füllstand gleitet sichtbar zum neuen Wert. */
  update(values: LifeValues): void {
    const scene = this.container.scene;
    this.values = values;
    for (const key of LIFE_VALUE_KEYS) {
      const row = this.rows.get(key);
      if (row === undefined) continue;
      row.number.setText(String(values[key]));
      scene.tweens.killTweensOf(row.shown);
      scene.tweens.add({
        targets: row.shown,
        value: values[key],
        duration: 350,
        ease: 'Cubic.easeOut',
        onUpdate: () => drawFill(row.fill, key, row.shown.value),
      });
    }
  }

  report(): LifeValueReport[] {
    return LIFE_VALUE_KEYS.map((key) => ({ key, value: this.values[key], fill: this.values[key] / MAX_LIFE_VALUE }));
  }
}

function drawFill(graphics: Phaser.GameObjects.Graphics, key: LifeValueKey, value: number): void {
  graphics.clear();
  const width = (BAR_WIDTH * Math.max(0, Math.min(MAX_LIFE_VALUE, value))) / MAX_LIFE_VALUE;
  if (width <= 0.5) return;
  graphics.fillStyle(COLORS.lifeValues[key], 1);
  graphics.fillRoundedRect(0, 0, width, BAR_HEIGHT, Math.min(BAR_HEIGHT / 2, width / 2));
}
