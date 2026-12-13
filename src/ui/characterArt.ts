// Figurengrafik aus dem freien Charakter-Pack, eingefärbt mit der Figurenfarbe aus den Leveldaten.
// Fehlt die Grafik (nicht geladen), erscheint der bisherige Kreis in derselben Farbe.
// Bewegung (Pop-Comic): Idle-Hüpfen, Jubeln, Wippen auf einem inneren Container; der äußere
// Container (und damit jede Tippfläche) bleibt ruhig. Bei reduzierter Bewegung entfällt alles.
import type Phaser from 'phaser';
import { characterTexture } from '../audio/assetManifest';
import { STYLE } from '../config';
import { prefersReducedMotion } from './motion';

/** Zeitplan des Idle-Hüpfens: Versatz nach oben, Dauer je Richtung, Startversatz je Figur. */
export interface IdlePlan {
  readonly offsetY: number;
  readonly duration: number;
  readonly delay: number;
}

/** Idle-Hüpfen der Figur Nummer `index`; `null` bei reduzierter Bewegung. */
export function idlePlan(index: number, reduced: boolean): IdlePlan | null {
  if (reduced) return null;
  const period = 2 * STYLE.idleMs;
  // Fünf Figuren verteilen sich über eine Periode, damit die Gruppe nicht im Gleichschritt hüpft
  return { offsetY: -STYLE.idleOffset, duration: STYLE.idleMs, delay: Math.round(((index * 2) % 5) * (period / 5)) };
}

/** Jubeln: Sprung, Drehung und kurzes Strecken, insgesamt 500 ms (hin und zurück). */
export const CHEER = { offsetY: -30, angle: 8, scaleX: 1.1, scaleY: 0.92, duration: 250 } as const;
/** Freundliches Wippen bei 0 Sternen: einmal seitlich kippen und zurück. */
export const WOBBLE = { angle: 6, duration: 150 } as const;

export function hexColor(value: string): number {
  return Number.parseInt(value.replace('#', ''), 16);
}

export interface DrawnCharacter {
  readonly object: Phaser.GameObjects.Container;
  /** Bewegter Teil (Hüpfen, Jubeln); liegt in `object`. */
  readonly inner: Phaser.GameObjects.Container;
  /** `false`: Rückfall auf die Form, der Aufrufer darf einen Buchstaben darüber setzen. */
  readonly textured: boolean;
}

/**
 * Zeichnet die Figur `characterId` mittig bei (x, y) in einem Quadrat der Kantenlänge `size`.
 * `parent` nimmt den Container auf (oder `null`, dann liegt er in der Szene).
 */
export function drawCharacter(
  scene: Phaser.Scene,
  parent: Phaser.GameObjects.Container | null,
  characterId: string,
  color: string,
  x: number,
  y: number,
  size: number,
): DrawnCharacter {
  const object = scene.add.container(x, y);
  if (parent !== null) parent.add(object);
  const inner = scene.add.container(0, 0);
  object.add(inner);
  const key = characterTexture(characterId);
  if (key !== undefined && scene.textures.exists(key)) {
    const image = scene.add.image(0, 0, key);
    image.setScale(size / Math.max(image.width, image.height));
    image.setTint(hexColor(color));
    inner.add(image);
    return { object, inner, textured: true };
  }
  const shape = scene.add.graphics();
  shape.fillStyle(hexColor(color), 1);
  shape.fillCircle(0, 0, size / 2);
  inner.add(shape);
  return { object, inner, textured: false };
}

/** Startet das Idle-Hüpfen; `false` bei reduzierter Bewegung (dann steht die Figur still). */
export function startIdle(scene: Phaser.Scene, drawn: DrawnCharacter, index: number): boolean {
  const plan = idlePlan(index, prefersReducedMotion());
  if (plan === null) return false;
  scene.tweens.add({
    targets: drawn.inner,
    y: plan.offsetY,
    duration: plan.duration,
    delay: plan.delay,
    yoyo: true,
    repeat: -1,
    ease: 'Sine.easeInOut',
  });
  drawn.inner.once('destroy', () => scene.tweens.killTweensOf(drawn.inner));
  return true;
}

/** Jubeln bei Erfolg; `false` bei reduzierter Bewegung. */
export function cheer(scene: Phaser.Scene, drawn: DrawnCharacter): boolean {
  if (prefersReducedMotion()) return false;
  scene.tweens.killTweensOf(drawn.inner);
  drawn.inner.setPosition(0, 0).setAngle(0).setScale(1);
  scene.tweens.add({
    targets: drawn.inner,
    y: CHEER.offsetY,
    angle: CHEER.angle,
    scaleX: CHEER.scaleX,
    scaleY: CHEER.scaleY,
    duration: CHEER.duration,
    yoyo: true,
    ease: 'Quad.easeOut',
  });
  return true;
}

/** Freundliches Wippen (0 Sterne); `false` bei reduzierter Bewegung. */
export function wobble(scene: Phaser.Scene, drawn: DrawnCharacter): boolean {
  if (prefersReducedMotion()) return false;
  scene.tweens.killTweensOf(drawn.inner);
  drawn.inner.setAngle(-WOBBLE.angle);
  scene.tweens.add({ targets: drawn.inner, angle: WOBBLE.angle, duration: WOBBLE.duration, yoyo: true, repeat: 1, ease: 'Sine.easeInOut', onComplete: () => drawn.inner.setAngle(0) });
  return true;
}
