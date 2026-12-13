// Knopf im Pop-Comic-Stil: Sticker-Fläche mit Kontur und hartem Schatten, Beschriftung in Lilita One
// (Großbuchstaben), gedrückt beim Aufsetzen statt Hüpfen (makeTappable mit `press`).
import type Phaser from 'phaser';
import { PALETTE, STYLE } from '../config';
import type { SceneUi, TextRole } from './sceneUi';
import { drawStickerPanel, type StickerPanel } from './stickerPanel';
import type { TapLock } from './tapGuard';
import { makeTappable, type Tappable } from './tapTarget';

export interface StickerButtonOptions {
  /** Ziel-ID im Test-Hook; unter derselben ID steht die Fläche in `style.panels`. */
  readonly id: string;
  /** Mitte im Eltern-Container. */
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly label: string;
  /** Fläche für die Layout-Prüfung der Beschriftung. */
  readonly container: string;
  readonly fill?: number;
  readonly textColor?: string;
  readonly fontSize?: number;
  /** Standard `display` (Lilita One, groß geschrieben). */
  readonly role?: TextRole;
  readonly tapWidth?: number;
  readonly tapHeight?: number;
  readonly lock?: TapLock;
  readonly silent?: boolean;
  readonly onTap: () => void;
}

export interface StickerButton {
  readonly object: Phaser.GameObjects.Container;
  readonly panel: StickerPanel;
  readonly label: Phaser.GameObjects.Text;
  readonly tappable: Tappable;
}

export function addStickerButton(
  ui: SceneUi,
  parent: Phaser.GameObjects.Container | null,
  options: StickerButtonOptions,
): StickerButton {
  const scene = ui.scene;
  const object = scene.add.container(options.x, options.y);
  if (parent !== null) parent.add(object);
  const fill = options.fill ?? PALETTE.white;
  const panel = drawStickerPanel(scene, object, { width: options.width, height: options.height, fill, radius: STYLE.radius });
  const label = ui
    .addText(
      object,
      0,
      0,
      options.label,
      options.container,
      {
        fontSize: `${options.fontSize ?? 36}px`,
        color: options.textColor ?? (fill === PALETTE.white ? PALETTE.text : PALETTE.whiteText),
        fontStyle: '900',
      },
      options.role ?? 'display',
    )
    .setOrigin(0.5);
  const tappable = makeTappable(ui, object, {
    id: options.id,
    width: options.width,
    height: options.height,
    tapWidth: options.tapWidth,
    tapHeight: options.tapHeight,
    lock: options.lock,
    silent: options.silent,
    press: panel,
    onTap: options.onTap,
  });
  return { object, panel, label, tappable };
}
