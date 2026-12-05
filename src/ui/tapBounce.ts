/**
 * Hüpf-Rückmeldung beim Antippen, ohne Abhängigkeit von Phaser (testbar mit Vitest).
 *
 * Jedes Auslösen bricht eine laufende Rückmeldung ab, setzt das Ziel auf seine
 * Ausgangsgröße zurück und startet von dort neu. So „wandert“ die Größe bei schnellem
 * Tippen nicht nach oben, und jedes Tippen bleibt sichtbar.
 */

export interface BounceTarget {
  readonly scale: number;
  setScale(value: number): unknown;
}

export interface BounceTween {
  stop(): unknown;
}

export interface BounceTweenConfig {
  targets: BounceTarget;
  scale: number;
  duration: number;
  yoyo: true;
  ease: string;
  onComplete: () => void;
}

/** Erzeugt einen Tween; in Phaser ist das `scene.tweens.add`. */
export type BounceTweenFactory = (config: BounceTweenConfig) => BounceTween;

export interface TapBounceOptions {
  /** Ausgangsgröße, zu der das Ziel immer zurückkehrt. Standard: aktuelle Größe beim Erzeugen. */
  baseScale?: number;
  /** Faktor auf die Ausgangsgröße beim Hüpfen. */
  peakFactor?: number;
  /** Dauer bis zum Höhepunkt in ms (zurück dauert genauso lang). */
  duration?: number;
  ease?: string;
}

export function createTapBounce(
  target: BounceTarget,
  addTween: BounceTweenFactory,
  options: TapBounceOptions = {},
): () => void {
  const base = options.baseScale ?? target.scale;
  const peak = base * (options.peakFactor ?? 1.08);
  const duration = options.duration ?? 120;
  const ease = options.ease ?? 'Sine.easeOut';
  let running: BounceTween | null = null;

  return () => {
    if (running) {
      running.stop();
      running = null;
    }
    target.setScale(base);
    const tween = addTween({
      targets: target,
      scale: peak,
      duration,
      yoyo: true,
      ease,
      onComplete: () => {
        target.setScale(base);
        if (running === tween) running = null;
      },
    });
    running = tween;
  };
}
