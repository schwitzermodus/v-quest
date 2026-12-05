import { describe, expect, it } from 'vitest';
import { createTapBounce, type BounceTweenConfig } from '../../src/ui/tapBounce';

/** Ziel, das wie ein Phaser-GameObject eine Größe hat. */
function makeTarget(scale = 1) {
  return {
    scale,
    setScale(value: number) {
      this.scale = value;
      return this;
    },
  };
}

/** Fake-Tween-Fabrik: merkt sich Konfigurationen und Startgrößen, Tweens lassen sich manuell vorspulen. */
function makeTweens(target: ReturnType<typeof makeTarget>) {
  const started: { config: BounceTweenConfig; startScale: number; stopped: boolean }[] = [];
  const add = (config: BounceTweenConfig) => {
    const entry = { config, startScale: target.scale, stopped: false };
    started.push(entry);
    return {
      stop: () => {
        entry.stopped = true;
      },
    };
  };
  /** Simuliert den Tween mitten in der Animation (Größe irgendwo zwischen Start und Höhepunkt). */
  const halfway = (i: number) => {
    const e = started[i]!;
    target.setScale((e.startScale + e.config.scale) / 2);
  };
  const complete = (i: number) => {
    const e = started[i]!;
    target.setScale(e.startScale); // yoyo endet beim Startwert
    e.config.onComplete();
  };
  return { add, started, halfway, complete };
}

describe('createTapBounce', () => {
  it('startet bei zehn schnellen Taps jede Rückmeldung von der Ausgangsgröße', () => {
    const target = makeTarget(1);
    const tweens = makeTweens(target);
    const bounce = createTapBounce(target, tweens.add);

    for (let i = 0; i < 10; i++) {
      bounce();
      tweens.halfway(i); // nächster Tap kommt, bevor die Animation fertig ist
    }

    expect(tweens.started).toHaveLength(10);
    for (const e of tweens.started) {
      expect(e.startScale).toBe(1);
      expect(e.config.scale).toBeCloseTo(1.08);
    }
    // alle bis auf den letzten wurden abgebrochen
    expect(tweens.started.slice(0, -1).every((e) => e.stopped)).toBe(true);
    expect(tweens.started.at(-1)!.stopped).toBe(false);

    tweens.complete(9);
    expect(target.scale).toBe(1);
  });

  it('hüpft nach einer Pause genauso deutlich wie beim ersten Tap', () => {
    const target = makeTarget(1);
    const tweens = makeTweens(target);
    const bounce = createTapBounce(target, tweens.add);

    bounce();
    tweens.halfway(0);
    bounce();
    tweens.complete(1);

    bounce();
    const last = tweens.started.at(-1)!;
    expect(last.startScale).toBe(1);
    expect(last.config.scale).toBeCloseTo(1.08);
  });

  it('setzt die Ausgangsgröße auch dann zurück, wenn ein abgebrochener Tween sie verändert hat', () => {
    const target = makeTarget(2);
    const tweens = makeTweens(target);
    const bounce = createTapBounce(target, tweens.add, { peakFactor: 1.5 });

    bounce();
    target.setScale(2.7); // irgendwo hängen geblieben
    bounce();
    expect(tweens.started[1]!.startScale).toBe(2);
    expect(tweens.started[1]!.config.scale).toBe(3);
  });
});
