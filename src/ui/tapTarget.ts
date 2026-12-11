// Macht einen Phaser-Container antippbar: Tippfläche ≥ MIN_TAP_SIZE, Hüpf-Rückmeldung beim
// Aufsetzen, Aktion beim Loslassen auf demselben Element, Einmal-Sperre über `lock`.
// Jedes antippbare Element im Spiel läuft über makeTappable (siehe src/ui/README.md).
import Phaser from 'phaser';
import { currentAudio } from '../audio/current';
import { MIN_TAP_SIZE } from '../config';
import type { SceneUi } from './sceneUi';
import { createTapBounce } from './tapBounce';
import { createTapGuard, tapArea, type TapArea, type TapLock } from './tapGuard';

export interface TappableOptions {
  /** Ziel-ID im Test-Hook, z. B. `character:jonas`, `station:jonas-01`, `back`. */
  readonly id: string;
  /** Gezeichnete Größe des Elements; die Tippfläche wird bei Bedarf auf MIN_TAP_SIZE vergrößert. */
  readonly width: number;
  readonly height: number;
  /** Eigene, größere Tippfläche (z. B. 160 × 160 für Stationen). */
  readonly tapWidth?: number;
  readonly tapHeight?: number;
  /** Wird beim Loslassen auf demselben Element aufgerufen, sofern `lock` nicht gesperrt ist. */
  readonly onTap: () => void;
  /** Für Wechsel- und Schließ-Aktionen. */
  readonly lock?: TapLock;
  /** `false` nur für den Overlay-Hintergrund. */
  readonly bounce?: boolean;
  /** Faktor beim Hüpfen; große Karten hüpfen etwas dezenter. */
  readonly peakFactor?: number;
  /** `true` ohne Tipp-Ton (nur der Ton-Schalter). */
  readonly silent?: boolean;
}

export interface Tappable {
  readonly area: TapArea;
  setEnabled(enabled: boolean): void;
}

export function makeTappable(ui: SceneUi, object: Phaser.GameObjects.Container, options: TappableOptions): Tappable {
  const scene = ui.scene;
  const area = tapArea(options.tapWidth ?? options.width, options.tapHeight ?? options.height, MIN_TAP_SIZE);
  object.setInteractive(new Phaser.Geom.Rectangle(area.x, area.y, area.width, area.height), Phaser.Geom.Rectangle.Contains);
  if (object.input !== null) object.input.cursor = 'pointer';

  const bounce = options.bounce !== false;
  const guard = createTapGuard({ lock: options.lock, feedback: bounce });
  const baseScale = object.scale;
  const playBounce = bounce
    ? createTapBounce(
        object,
        (config) =>
          scene.tweens.add({
            ...config,
            onUpdate: () => ui.publishFeedback(),
            onComplete: () => {
              config.onComplete();
              ui.publishFeedback();
            },
          }),
        { baseScale, peakFactor: options.peakFactor },
      )
    : null;
  if (bounce) ui.trackFeedback(options.id, object, baseScale);

  object.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, (pointer: Phaser.Input.Pointer) => {
    const { feedback } = guard.press(pointer.id, pointer.downTime);
    if (feedback && playBounce !== null) {
      playBounce();
      if (options.silent !== true) currentAudio().play('tap');
      ui.countFeedback(options.id, object, baseScale);
    }
  });
  object.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, (pointer: Phaser.Input.Pointer) => {
    if (guard.release(pointer.id, pointer.downTime)) options.onTap();
  });
  object.once(Phaser.GameObjects.Events.DESTROY, () => scene.tweens.killTweensOf(object));

  ui.registerTarget(options.id, object, area);
  return {
    area,
    setEnabled(enabled) {
      if (enabled) object.setInteractive();
      else object.disableInteractive();
    },
  };
}
