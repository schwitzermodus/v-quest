// Figurengrafik aus dem freien Charakter-Pack, eingefärbt mit der Figurenfarbe aus den Leveldaten.
// Fehlt die Grafik (nicht geladen), erscheint der bisherige Kreis in derselben Farbe.
import type Phaser from 'phaser';
import { characterTexture } from '../audio/assetManifest';

export function hexColor(value: string): number {
  return Number.parseInt(value.replace('#', ''), 16);
}

export interface DrawnCharacter {
  readonly object: Phaser.GameObjects.Container;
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
  const key = characterTexture(characterId);
  if (key !== undefined && scene.textures.exists(key)) {
    const image = scene.add.image(0, 0, key);
    image.setScale(size / Math.max(image.width, image.height));
    image.setTint(hexColor(color));
    object.add(image);
    return { object, textured: true };
  }
  const shape = scene.add.graphics();
  shape.fillStyle(hexColor(color), 1);
  shape.fillCircle(0, 0, size / 2);
  object.add(shape);
  return { object, textured: false };
}
