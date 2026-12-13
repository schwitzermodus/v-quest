// Sticker-Fläche des Pop-Comic-Stils: harter Schatten (gleiche Form, nach rechts unten versetzt),
// Fläche, schwarze Kontur. Geometrie ohne Phaser in `stickerGeometry` (Unit-Test), Zeichnen in
// `StickerPanel`. Der Test-Hook liest `report()` aus dem echten Zeichenzustand (SceneUi.trackPanel).
import type Phaser from 'phaser';
import { PALETTE, STYLE } from '../config';
import type { HookPanel } from '../testHook';

export type StickerShape = 'rounded' | 'circle';

export interface StickerRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface StickerGeometryInput {
  readonly width: number;
  readonly height: number;
  readonly radius?: number;
  /** Schattenversatz in Ruhe (8 Standard, 12 hervorgehoben). */
  readonly shadow?: number;
  readonly outline?: number;
  readonly pressed?: boolean;
}

export interface StickerGeometry {
  /** Fläche relativ zur Mitte (0, 0). */
  readonly body: StickerRect;
  /** Schatten: gleiche Form, um `shadowOffset` nach rechts unten versetzt. */
  readonly shadow: StickerRect;
  readonly radius: number;
  readonly outline: number;
  readonly shadowOffset: number;
  /** Versatz der Fläche nach unten (gedrückt: STYLE.pressOffset). */
  readonly offsetY: number;
}

/** Lage von Fläche und Schatten; gedrückt rückt die Fläche nach unten und der Schatten schrumpft. */
export function stickerGeometry(input: StickerGeometryInput): StickerGeometry {
  const pressed = input.pressed === true;
  const offsetY = pressed ? STYLE.pressOffset : 0;
  const shadowOffset = pressed ? STYLE.shadowPressed : (input.shadow ?? STYLE.shadow);
  const radius = Math.min(input.radius ?? STYLE.radius, input.width / 2, input.height / 2);
  const body = { x: -input.width / 2, y: -input.height / 2 + offsetY, width: input.width, height: input.height };
  return {
    body,
    shadow: { ...body, x: body.x + shadowOffset, y: body.y + shadowOffset },
    radius,
    outline: input.outline ?? STYLE.outline,
    shadowOffset,
    offsetY,
  };
}

export interface StickerPanelOptions {
  readonly width: number;
  readonly height: number;
  readonly fill: number;
  readonly radius?: number;
  readonly shadow?: number;
  readonly outline?: number;
  readonly shape?: StickerShape;
  /** Schrägstellung in Grad; nur die Fläche dreht sich, Texte bleiben gerade. */
  readonly angle?: number;
  /** Mitte der Fläche im Eltern-Container. */
  readonly x?: number;
  readonly y?: number;
}

function hex(color: number): string {
  return `#${color.toString(16).padStart(6, '0')}`.toUpperCase();
}

/**
 * Gezeichnete Sticker-Fläche (Schatten, Fläche, Kontur) als ein Graphics-Objekt; zeichnet bei jeder
 * Zustandsänderung (gedrückt, Schatten, Farbe) neu. Flache Füllungen sind auch ohne Grafikkarte
 * günstig; ein Bild je Fläche wäre dort pro Pixel deutlich teurer.
 */
export class StickerPanel {
  /** Das sichtbare Objekt; liegt im Eltern-Container, Ursprung = Mitte der Fläche in Ruhe. */
  readonly object: Phaser.GameObjects.Graphics;
  private readonly options: StickerPanelOptions;
  private fill: number;
  private shadow: number;
  private pressed = false;
  private geometry: StickerGeometry;

  constructor(scene: Phaser.Scene, options: StickerPanelOptions) {
    this.options = options;
    this.fill = options.fill;
    this.shadow = options.shadow ?? STYLE.shadow;
    this.geometry = this.compute();
    this.object = scene.add.graphics();
    this.object.setPosition(options.x ?? 0, options.y ?? 0);
    this.object.setAngle(options.angle ?? 0);
    this.draw();
  }

  get isPressed(): boolean {
    return this.pressed;
  }

  setPressed(pressed: boolean): void {
    if (this.pressed === pressed) return;
    this.pressed = pressed;
    this.redraw();
  }

  /** Schatten in Ruhe ändern, etwa 12 für die hervorgehobene Station. */
  setShadow(shadow: number): void {
    this.shadow = shadow;
    this.redraw();
  }

  setFill(fill: number): void {
    this.fill = fill;
    this.redraw();
  }

  report(id: string): HookPanel {
    const g = this.geometry;
    return {
      id,
      fill: hex(this.fill),
      outline: g.outline,
      shadow: g.shadowOffset,
      radius: this.options.shape === 'circle' ? Math.min(g.body.width, g.body.height) / 2 : g.radius,
      pressed: this.pressed,
      offsetY: g.offsetY,
      angle: this.options.angle ?? 0,
    };
  }

  private compute(): StickerGeometry {
    return stickerGeometry({ ...this.options, shadow: this.shadow, pressed: this.pressed });
  }

  private redraw(): void {
    if (!this.object.active) return;
    this.geometry = this.compute();
    this.object.clear();
    this.draw();
  }

  private draw(): void {
    const g = this.object;
    const { body, shadow, radius, outline } = this.geometry;
    const circle = this.options.shape === 'circle';
    const shape = (rect: StickerRect, mode: 'fill' | 'stroke'): void => {
      if (circle) {
        const r = Math.min(rect.width, rect.height) / 2;
        if (mode === 'fill') g.fillCircle(rect.x + rect.width / 2, rect.y + rect.height / 2, r);
        else g.strokeCircle(rect.x + rect.width / 2, rect.y + rect.height / 2, r);
      } else if (mode === 'fill') g.fillRoundedRect(rect.x, rect.y, rect.width, rect.height, radius);
      else g.strokeRoundedRect(rect.x, rect.y, rect.width, rect.height, radius);
    };
    g.fillStyle(PALETTE.ink, 1);
    shape(shadow, 'fill');
    g.fillStyle(this.fill, 1);
    shape(body, 'fill');
    g.lineStyle(outline, PALETTE.ink, 1);
    shape(body, 'stroke');
  }
}

/** Zeichnet eine Sticker-Fläche in `parent` (oder in die Szene). */
export function drawStickerPanel(
  scene: Phaser.Scene,
  parent: Phaser.GameObjects.Container | null,
  options: StickerPanelOptions,
): StickerPanel {
  const panel = new StickerPanel(scene, options);
  if (parent !== null) parent.add(panel.object);
  return panel;
}

/**
 * Schrägstellung einer Karte aus ihrer Lage: abwechselnd links und rechts, Betrag 1,5° oder 2°,
 * nie 0 (deterministisch, damit Tests stabil bleiben). Klein genug, dass breite Karten nicht in
 * ihre Nachbarn ragen.
 */
export function tiltFor(index: number): number {
  return index % 2 === 0 ? -1.5 : 2;
}
