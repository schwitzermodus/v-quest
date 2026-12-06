// Kurzer Hinweis als dunkle Pille in Bildmitte. Fängt keine Tipps ab, ersetzt einen sichtbaren
// Hinweis, blendet nach HINT_VISIBLE_MS aus und verschwindet beim nächsten Tipp.
import Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH } from '../config';
import type { SceneUi } from './sceneUi';

const HINT_MAX_WIDTH = 640;
const HINT_PADDING_X = 32;
const HINT_PADDING_Y = 22;
/** Sichtbar bis zum Ausblenden; zusammen mit dem Ausblenden deutlich unter 3 s. */
const HINT_VISIBLE_MS = 2200;
const HINT_FADE_MS = 300;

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
        color: COLORS.whiteText,
        align: 'center',
        wordWrap: { width: HINT_MAX_WIDTH - 2 * HINT_PADDING_X, useAdvancedWrap: true },
      })
      .setOrigin(0.5);
    const width = Math.min(HINT_MAX_WIDTH, label.width + 2 * HINT_PADDING_X);
    const height = label.height + 2 * HINT_PADDING_Y;
    const pill = scene.add.graphics();
    pill.fillStyle(COLORS.hint, 0.92);
    pill.fillRoundedRect(-width / 2, -height / 2, width, height, Math.min(36, height / 2));
    container.addAt(pill, 0);
    container.setData('text', content);
    this.ui.setContainer('hint', { x: GAME_WIDTH / 2 - width / 2, y: centerY - height / 2, width, height });

    container.setScale(0.9).setAlpha(0);
    scene.tweens.add({ targets: container, scale: 1, alpha: 1, duration: 120, ease: 'Back.easeOut' });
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
