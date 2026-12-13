// Macht einen Phaser-Container antippbar: Tippfläche ≥ MIN_TAP_SIZE, Rückmeldung beim Aufsetzen
// (Karten hüpfen, Knöpfe werden gedrückt), Aktion beim Loslassen auf demselben Element, Einmal-Sperre
// über `lock`.
// Jedes antippbare Element im Spiel läuft über makeTappable (siehe src/ui/README.md).
import Phaser from 'phaser';
import { currentAudio } from '../audio/current';
import { MIN_TAP_SIZE, STYLE } from '../config';
import { createPressState } from './pressState';
import type { SceneUi } from './sceneUi';
import type { StickerPanel } from './stickerPanel';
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
  /** `false` für den Overlay-Hintergrund und für Knöpfe mit `press`. */
  readonly bounce?: boolean;
  /**
   * Knopf: Die Sticker-Fläche wird beim Aufsetzen gedrückt (2 nach unten, Schatten 2), der übrige
   * Inhalt rückt mit; Loslassen, Wegziehen und Abbrechen setzen zurück. Ohne Angabe zu `bounce`
   * hüpft ein Knopf nicht. Die Fläche wird unter der Ziel-ID in `style.panels` gemeldet.
   */
  readonly press?: StickerPanel;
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

  const press = options.press;
  const bounce = options.bounce ?? press === undefined;
  const guard = createTapGuard({ lock: options.lock, feedback: bounce || press !== undefined });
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
  if (bounce || press !== undefined) ui.trackFeedback(options.id, object, baseScale);

  // Gedrückter Knopf: Fläche und übriger Inhalt rücken gemeinsam nach unten
  const pressState =
    press === undefined
      ? null
      : createPressState({
          offset: STYLE.pressOffset,
          setPanelPressed: (pressed) => press.setPressed(pressed),
          shiftContent: (dy) => {
            for (const child of object.list) {
              if (child !== press.object && 'y' in child && typeof child.y === 'number') child.y += dy;
            }
          },
          changed: () => ui.publishStyle(),
        });
  if (press !== undefined) ui.trackPanel(options.id, press);
  const release = (): void => pressState?.release();
  if (pressState !== null) {
    object.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, release);
    scene.input.on(Phaser.Input.Events.POINTER_UP, release);
    scene.input.on(Phaser.Input.Events.GAME_OUT, release);
  }

  object.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, (pointer: Phaser.Input.Pointer) => {
    const { feedback } = guard.press(pointer.id, pointer.downTime);
    if (!feedback) return;
    if (playBounce !== null) playBounce();
    if (pressState !== null) pressState.press();
    if (playBounce !== null || pressState !== null) {
      if (options.silent !== true) currentAudio().play('tap');
      ui.countFeedback(options.id, object, baseScale);
    }
  });
  object.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, (pointer: Phaser.Input.Pointer) => {
    release();
    if (guard.release(pointer.id, pointer.downTime)) options.onTap();
  });
  object.once(Phaser.GameObjects.Events.DESTROY, () => {
    scene.tweens.killTweensOf(object);
    if (pressState !== null) {
      scene.input.off(Phaser.Input.Events.POINTER_UP, release);
      scene.input.off(Phaser.Input.Events.GAME_OUT, release);
    }
  });

  ui.registerTarget(options.id, object, area);
  return {
    area,
    setEnabled(enabled) {
      if (enabled) object.setInteractive();
      else {
        release();
        object.disableInteractive();
      }
    },
  };
}
