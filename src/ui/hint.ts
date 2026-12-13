// Kurzer Hinweis als Comic-Sprechblase (Sticker-Fläche mit Schwanz) in Bildmitte. Fängt keine Tipps
// ab, ersetzt einen sichtbaren Hinweis, poppt ein, blendet nach HINT_VISIBLE_MS aus und verschwindet
// beim nächsten Tipp.
import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, PALETTE, STYLE } from '../config';
import { prefersReducedMotion } from './motion';
import type { SceneUi } from './sceneUi';
import { drawStickerPanel } from './stickerPanel';

const HINT_MAX_WIDTH = 640;
const HINT_PADDING_X = 32;
const HINT_PADDING_Y = 22;
/** Sichtbar bis zum Ausblenden; zusammen mit dem Ausblenden deutlich unter 3 s. */
const HINT_VISIBLE_MS = 2200;
const HINT_FADE_MS = 300;
/** Schwanz der Sprechblase: Breite an der Blase und Länge nach unten. */
const TAIL_WIDTH = 44;
const TAIL_LENGTH = 30;
const TAIL_X = -120;

export class Hint {
  private readonly ui: SceneUi;
  private readonly onChange: (text: string | null) => void;
  private current: { container: Phaser.GameObjects.Container; timer: Phaser.Time.TimerEvent } | null = null;

  /** `onChange` meldet den sichtbaren Text (oder `null`) an den Test-Hook. */
  constructor(ui: SceneUi, onChange: (text: string | null) => void) {
    this.ui = ui;
    this.onChange = onChange;
  }

  get text(): string | null {
    return this.current === null ? null : (this.current.container.getData('text') as string);
  }

  show(content: string, centerY: number = GAME_HEIGHT / 2): void {
    this.remove();
    const scene = this.ui.scene;
    const container = scene.add.container(GAME_WIDTH / 2, centerY).setDepth(950);
    const label = this.ui
      .addText(container, 0, 0, content, 'hint', {
        color: PALETTE.text,
        align: 'center',
        fontStyle: '900',
        wordWrap: { width: HINT_MAX_WIDTH - 2 * HINT_PADDING_X, useAdvancedWrap: true },
      })
      .setOrigin(0.5);
    const width = Math.min(HINT_MAX_WIDTH, label.width + 2 * HINT_PADDING_X);
    const height = label.height + 2 * HINT_PADDING_Y;
    const tailX = Math.max(TAIL_X, -width / 2 + STYLE.radius + TAIL_WIDTH / 2);
    // Schwanz: Schatten, Fläche und Kontur hinter der Blase; die Blase deckt seinen Ansatz ab
    const tail = scene.add.graphics();
    const tailPoints = (dx: number): Phaser.Math.Vector2[] => [
      new Phaser.Math.Vector2(tailX - TAIL_WIDTH / 2 + dx, height / 2 - 4 + dx),
      new Phaser.Math.Vector2(tailX + TAIL_WIDTH / 2 + dx, height / 2 - 4 + dx),
      new Phaser.Math.Vector2(tailX - TAIL_WIDTH / 2 - 8 + dx, height / 2 + TAIL_LENGTH + dx),
    ];
    tail.fillStyle(PALETTE.ink, 1);
    tail.fillPoints(tailPoints(STYLE.shadow), true);
    tail.fillStyle(PALETTE.white, 1);
    tail.fillPoints(tailPoints(0), true);
    tail.lineStyle(STYLE.outline, PALETTE.ink, 1);
    tail.strokePoints(tailPoints(0), true);
    const panel = drawStickerPanel(scene, null, { width, height, fill: PALETTE.white, radius: STYLE.radiusLarge });
    container.addAt(panel.object, 0);
    container.addAt(tail, 0);
    // Ansatz des Schwanzes: die Kontur der Blase dort mit Weiß überdecken
    const joint = scene.add.graphics();
    joint.fillStyle(PALETTE.white, 1);
    joint.fillRect(tailX - TAIL_WIDTH / 2 + STYLE.outline / 2, height / 2 - STYLE.outline, TAIL_WIDTH - STYLE.outline, STYLE.outline + 4);
    container.addAt(joint, 2);
    this.ui.trackPanel('hint', panel);
    container.setData('text', content);
    this.ui.setContainer('hint', { x: GAME_WIDTH / 2 - width / 2, y: centerY - height / 2, width, height });

    if (prefersReducedMotion()) {
      container.setAlpha(0);
      scene.tweens.add({ targets: container, alpha: 1, duration: STYLE.reducedFadeMs });
    } else {
      container.setScale(STYLE.popFromScale).setAlpha(0);
      scene.tweens.add({ targets: container, scale: 1, alpha: 1, duration: STYLE.popMs, ease: 'Back.easeOut' });
    }
    const timer = scene.time.delayedCall(HINT_VISIBLE_MS, () => {
      scene.tweens.add({
        targets: container,
        alpha: 0,
        duration: HINT_FADE_MS,
        onComplete: () => {
          if (this.current?.container === container) this.remove();
        },
      });
    });
    this.current = { container, timer };
    this.onChange(content);
  }

  hide(): void {
    if (this.current === null) return;
    this.remove();
  }

  private remove(): void {
    if (this.current === null) return;
    const { container, timer } = this.current;
    this.current = null;
    timer.remove(false);
    this.ui.scene.tweens.killTweensOf(container);
    container.destroy();
    this.ui.setContainer('hint', null);
    this.onChange(null);
  }
}
