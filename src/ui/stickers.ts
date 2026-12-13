// Wiederverwendbare Sticker des Pop-Comic-Stils (Spec sticker-feedback): „ZACK! +1“ in einer
// Zacken-Sprechblase und „COMBO ×n“, der mit jeder Stufe wächst. Sticker fangen keine Tipps ab,
// liegen ganz im Spielfeld und räumen sich selbst auf. Einsatz in den Minispielen: Change #46.
import type Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, PALETTE, STYLE } from '../config';
import { t } from '../i18n';
import { fontFamily } from './fonts';
import { prefersReducedMotion } from './motion';
import { displayCase } from './textCase';

export type StickerKind = 'zack' | 'combo';

export interface StickerInfo {
  readonly kind: StickerKind;
  readonly text: string;
  /** Mitte in Spielpixeln (nach dem Einpassen ins Spielfeld). */
  readonly x: number;
  readonly y: number;
  /** Maße bei Zielskalierung, samt Kontur und Schatten. */
  readonly width: number;
  readonly height: number;
  readonly scale: number;
  readonly fontSize: number;
}

/** Höchstens so viele „ZACK!“-Sticker gleichzeitig; der älteste verschwindet zuerst. */
export const MAX_ZACK_STICKERS = 3;
const FONT_SIZE = 44;
const PADDING_X = 40;
const PADDING_Y = 34;
const ZACK_SPIKES = 12;
const STICKER_DEPTH = 960;

/** Zielskalierung des Combo-Stickers: 1,0 bei n = 2, +0,1 je Stufe, höchstens 1,5; 0 für n < 2. */
export function comboScale(n: number): number {
  if (n < 2) return 0;
  return Math.min(1.5, Math.round((1 + 0.1 * (n - 2)) * 100) / 100);
}

export interface StickerTimeline {
  readonly fromScale: number;
  readonly peakScale: number;
  /** Bis zur Spitze (0,6 → 1,1). */
  readonly popMs: number;
  /** Von der Spitze zur Ruhe (1,1 → 1). */
  readonly settleMs: number;
  /** Einblenden (nur bei reduzierter Bewegung). */
  readonly fadeInMs: number;
  readonly holdMs: number;
  readonly fadeOutMs: number;
}

/** Ablauf eines Stickers; bei reduzierter Bewegung ohne Skalierung, nur kurze Einblendung. */
export function stickerTimeline(reduced: boolean): StickerTimeline {
  if (reduced) return { fromScale: 1, peakScale: 1, popMs: 0, settleMs: 0, fadeInMs: STYLE.reducedFadeMs, holdMs: 700, fadeOutMs: 200 };
  return { fromScale: 0.6, peakScale: 1.1, popMs: 150, settleMs: 100, fadeInMs: 0, holdMs: 600, fadeOutMs: 200 };
}

/** Zacken-Sprechblase: Stern mit `spikes` Spitzen auf einer Ellipse um (0, 0). */
export function zackPoints(rx: number, ry: number, spikes: number = ZACK_SPIKES, inner = 0.8): Array<{ x: number; y: number }> {
  return Array.from({ length: spikes * 2 }, (_, i) => {
    const angle = -Math.PI / 2 + (i * Math.PI) / spikes;
    const factor = i % 2 === 0 ? 1 : inner;
    return { x: Math.cos(angle) * rx * factor, y: Math.sin(angle) * ry * factor };
  });
}

/** Mitte so verschieben, dass ein Rechteck der Größe `width` × `height` ganz im Spielfeld liegt. */
export function clampToField(x: number, y: number, width: number, height: number): { x: number; y: number } {
  const clamp = (value: number, half: number, max: number): number => Math.min(Math.max(value, half), max - half);
  return { x: clamp(x, width / 2, GAME_WIDTH), y: clamp(y, height / 2, GAME_HEIGHT) };
}

/** Phaser liest aus den Punkten nur `x` und `y`; die Typen verlangen Vector2. */
function asPoints(points: ReadonlyArray<{ x: number; y: number }>): Phaser.Math.Vector2[] {
  return points as unknown as Phaser.Math.Vector2[];
}

interface LiveSticker {
  readonly info: StickerInfo;
  readonly root: Phaser.GameObjects.Container;
  readonly timers: Phaser.Time.TimerEvent[];
}

/** Hält die Sticker einer Szene: höchstens drei „ZACK!“ und genau einen „COMBO“. */
export class StickerLayer {
  private readonly scene: Phaser.Scene;
  private readonly zacks: LiveSticker[] = [];
  private comboSticker: LiveSticker | null = null;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  /** Sichtbare Sticker (ältester zuerst). */
  get active(): StickerInfo[] {
    return [...this.zacks, ...(this.comboSticker === null ? [] : [this.comboSticker])].map((sticker) => sticker.info);
  }

  /** „ZACK! +1“ an der Stelle (x, y); `value` etwa `+1`. */
  zack(x: number, y: number, value: string): StickerInfo {
    while (this.zacks.length >= MAX_ZACK_STICKERS) {
      const oldest = this.zacks.shift();
      if (oldest !== undefined) this.remove(oldest);
    }
    const sticker = this.create('zack', displayCase(t('sticker.zack', { value })), x, y, 1);
    this.zacks.push(sticker);
    return sticker.info;
  }

  /** „COMBO ×n“ für eine Serie ab n = 2; ersetzt einen sichtbaren Combo-Sticker. Für n < 2 nichts. */
  combo(x: number, y: number, n: number): StickerInfo | null {
    const scale = comboScale(n);
    if (scale === 0) return null;
    if (this.comboSticker !== null) this.remove(this.comboSticker);
    const sticker = this.create('combo', displayCase(t('sticker.combo', { n })), x, y, scale);
    this.comboSticker = sticker;
    return sticker.info;
  }

  /** Räumt alle Sticker sofort ab (etwa bei Rundenende). */
  clear(): void {
    for (const sticker of [...this.zacks]) this.remove(sticker);
    if (this.comboSticker !== null) this.remove(this.comboSticker);
  }

  private create(kind: StickerKind, content: string, x: number, y: number, scale: number): LiveSticker {
    const scene = this.scene;
    const root = scene.add.container(x, y).setDepth(STICKER_DEPTH);
    const label = scene.add.text(0, 0, content, {
      fontFamily: fontFamily('display'),
      fontSize: `${FONT_SIZE}px`,
      color: kind === 'zack' ? PALETTE.whiteText : PALETTE.text,
    });
    label.setOrigin(0.5);
    const shadow = STYLE.shadowHighlight;
    const shape = scene.add.graphics();
    let width: number;
    let height: number;
    if (kind === 'zack') {
      const rx = label.width / 2 + PADDING_X;
      const ry = label.height / 2 + PADDING_Y;
      const points = zackPoints(rx, ry);
      shape.fillStyle(PALETTE.ink, 1);
      shape.fillPoints(asPoints(points.map((p) => ({ x: p.x + shadow, y: p.y + shadow }))), true);
      shape.fillStyle(PALETTE.hint, 1);
      shape.fillPoints(asPoints(points), true);
      shape.lineStyle(STYLE.outline, PALETTE.ink, 1);
      shape.strokePoints(asPoints(points), true);
      width = 2 * rx + shadow + STYLE.outline;
      height = 2 * ry + shadow + STYLE.outline;
    } else {
      const w = label.width + PADDING_X;
      const h = label.height + PADDING_Y / 2;
      shape.fillStyle(PALETTE.ink, 1);
      shape.fillRoundedRect(-w / 2 + shadow, -h / 2 + shadow, w, h, STYLE.radius);
      shape.fillStyle(PALETTE.star, 1);
      shape.fillRoundedRect(-w / 2, -h / 2, w, h, STYLE.radius);
      shape.lineStyle(STYLE.outline, PALETTE.ink, 1);
      shape.strokeRoundedRect(-w / 2, -h / 2, w, h, STYLE.radius);
      width = w + shadow + STYLE.outline;
      height = h + shadow + STYLE.outline;
    }
    root.add([shape, label]);

    // Ganz im Spielfeld, auch bei der größten Skalierung im Ablauf
    const timeline = stickerTimeline(prefersReducedMotion());
    const peak = scale * timeline.peakScale;
    const pos = clampToField(x, y, width * peak, height * peak);
    root.setPosition(pos.x, pos.y);
    const info: StickerInfo = { kind, text: content, x: pos.x, y: pos.y, width: width * scale, height: height * scale, scale, fontSize: FONT_SIZE };
    const sticker: LiveSticker = { info, root, timers: [] };

    if (timeline.fadeInMs > 0) {
      root.setScale(scale).setAlpha(0);
      scene.tweens.add({ targets: root, alpha: 1, duration: timeline.fadeInMs });
    } else {
      root.setScale(scale * timeline.fromScale);
      scene.tweens.add({
        targets: root,
        scale: peak,
        duration: timeline.popMs,
        ease: 'Quad.easeOut',
        onComplete: () => {
          if (root.active) scene.tweens.add({ targets: root, scale, duration: timeline.settleMs, ease: 'Quad.easeIn' });
        },
      });
    }
    const appear = timeline.fadeInMs + timeline.popMs + timeline.settleMs;
    sticker.timers.push(
      scene.time.delayedCall(appear + timeline.holdMs, () => {
        if (!root.active) return;
        scene.tweens.add({ targets: root, alpha: 0, duration: timeline.fadeOutMs, onComplete: () => this.remove(sticker) });
      }),
    );
    return sticker;
  }

  private remove(sticker: LiveSticker): void {
    for (const timer of sticker.timers) timer.remove(false);
    this.scene.tweens.killTweensOf(sticker.root);
    sticker.root.destroy();
    const index = this.zacks.indexOf(sticker);
    if (index >= 0) this.zacks.splice(index, 1);
    if (this.comboSticker === sticker) this.comboSticker = null;
  }
}
