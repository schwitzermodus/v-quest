// Gemeinsame Bausteine einer Minispiel-Runde in Phaser: Schaltfläche, Pille der Kopfleiste,
// Pause-Tafel, Abschluss-Banner und automatische Pause. Kennt keine Spielwerte: Maße, Farben,
// Deckkraft und Dauer gibt jedes Minispiel als eigene benannte Konstanten mit.
import Phaser from 'phaser';
import { COLORS } from '../../config';
import { makeTappable, type Tappable } from '../../ui/tapTarget';
import type { MinigameHost, Rect } from '../host';

/** Meldet eine Fläche an den Test-Hook bzw. nimmt sie mit `null` wieder weg. */
export type SetContainer = (id: string, rect: Rect | null) => void;

export interface RoundButtonOptions {
  readonly id: string;
  /** Mitte der Schaltfläche. */
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly label: string;
  readonly container: string;
  readonly fill: number;
  readonly onTap: () => void;
}

/** Ecken-Radius der Schaltflächen einer Runde. */
export const ROUND_BUTTON_RADIUS = 28;

/** Antippbare Schaltfläche mit eigenem Container, damit sie wieder verschwinden kann. */
export function addRoundButton(
  host: MinigameHost,
  parent: Phaser.GameObjects.Container,
  options: RoundButtonOptions,
): { readonly object: Phaser.GameObjects.Container; readonly tappable: Tappable } {
  const { scene, ui } = host;
  const object = scene.add.container(options.x, options.y);
  const bg = scene.add.graphics();
  bg.fillStyle(options.fill, 1);
  bg.fillRoundedRect(-options.width / 2, -options.height / 2, options.width, options.height, ROUND_BUTTON_RADIUS);
  object.add(bg);
  ui.addText(object, 0, 0, options.label, options.container, { fontStyle: 'bold', color: COLORS.whiteText }).setOrigin(0.5);
  parent.add(object);
  const tappable = makeTappable(ui, object, { id: options.id, width: options.width, height: options.height, onTap: options.onTap });
  return { object, tappable };
}

/** Pille der Kopfleiste (Zeit, Geld, Liste): weiße Fläche mit Rand, ganz gerundet. */
export function drawPill(
  scene: Phaser.Scene,
  parent: Phaser.GameObjects.Container,
  left: number,
  top: number,
  width: number,
  height: number,
): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics();
  g.fillStyle(COLORS.card, 1);
  g.fillRoundedRect(left, top, width, height, height / 2);
  g.lineStyle(3, COLORS.cardMutedBorder, 1);
  g.strokeRoundedRect(left, top, width, height, height / 2);
  parent.add(g);
  return g;
}

export interface PausePanelOptions {
  /** Fläche, die während der Pause abgedeckt wird (fängt Tipps ab). */
  readonly rect: Rect;
  /** Farbe und Deckkraft der Abdeckung: 0,45 lässt durchscheinen, 1 verdeckt ganz. */
  readonly dimColor: number;
  readonly dimAlpha: number;
  /** Tafel mittig in `rect`. */
  readonly panelWidth: number;
  readonly panelHeight: number;
  readonly panelColor: number;
  readonly panelRadius: number;
  readonly title: string;
  readonly text: string;
  readonly resumeId: string;
  readonly resumeLabel: string;
  readonly resumeWidth: number;
  readonly resumeHeight: number;
  readonly resumeFill: number;
  /** Fläche der Tafeltexte im Test-Hook. */
  readonly container: string;
  readonly setContainer: SetContainer;
  readonly onResume: () => void;
}

/** Abstände innerhalb der Pause-Tafel (Spielpixel ab Oberkante der Tafel). */
const PANEL_TITLE_Y = 36;
const PANEL_TEXT_Y = 110;
const PANEL_TEXT_MARGIN = 80;
const PANEL_BUTTON_MARGIN = 40;

/** Pause-Tafel mit Abdeckung, Titel, Text und „Weiter“. Liefert den Container zum Entfernen. */
export function showPausePanel(
  host: MinigameHost,
  parent: Phaser.GameObjects.Container,
  options: PausePanelOptions,
): Phaser.GameObjects.Container {
  const { scene, ui } = host;
  const { rect } = options;
  const centerX = rect.x + rect.width / 2;
  const centerY = rect.y + rect.height / 2;
  const panel = scene.add.container(0, 0);
  parent.add(panel);
  const dim = scene.add.rectangle(centerX, centerY, rect.width, rect.height, options.dimColor, options.dimAlpha);
  // Die Fläche fängt Tipps ab, damit in der Pause nichts darunter angetippt wird
  dim.setInteractive();
  panel.add(dim);
  const panelTop = centerY - options.panelHeight / 2;
  const board = scene.add.graphics();
  board.fillStyle(options.panelColor, 1);
  board.fillRoundedRect(centerX - options.panelWidth / 2, panelTop, options.panelWidth, options.panelHeight, options.panelRadius);
  panel.add(board);
  options.setContainer(options.container, {
    x: centerX - options.panelWidth / 2,
    y: panelTop,
    width: options.panelWidth,
    height: options.panelHeight,
  });
  ui.addText(panel, centerX, panelTop + PANEL_TITLE_Y, options.title, options.container, {
    fontSize: '44px',
    fontStyle: 'bold',
    color: COLORS.primaryText,
  }).setOrigin(0.5, 0);
  ui.addText(panel, centerX, panelTop + PANEL_TEXT_Y, options.text, options.container, {
    align: 'center',
    wordWrap: { width: options.panelWidth - PANEL_TEXT_MARGIN, useAdvancedWrap: false },
  }).setOrigin(0.5, 0);
  addRoundButton(host, panel, {
    id: options.resumeId,
    x: centerX,
    y: panelTop + options.panelHeight - PANEL_BUTTON_MARGIN - options.resumeHeight / 2,
    width: options.resumeWidth,
    height: options.resumeHeight,
    label: options.resumeLabel,
    container: options.container,
    fill: options.resumeFill,
    onTap: options.onResume,
  });
  return panel;
}

export interface EndBannerOptions {
  /** Mitte des Banners. */
  readonly x: number;
  readonly y: number;
  readonly text: string;
  readonly fill: number;
  readonly container: string;
  readonly setContainer: SetContainer;
  /** Stehzeit des Banners, danach `onDone` (nur einmal; der Aufrufer prüft Abbruch und Doppelaufruf). */
  readonly durationMs: number;
  readonly onDone: () => void;
}

/** Innenabstand des Banners um den Text. */
const BANNER_PAD_X = 80;
const BANNER_PAD_Y = 40;

/** Abschluss-Banner mit Grund der Rundenende; ruft nach `durationMs` einmal `onDone`. */
export function showEndBanner(
  host: MinigameHost,
  parent: Phaser.GameObjects.Container,
  options: EndBannerOptions,
): { readonly banner: Phaser.GameObjects.Container; readonly timer: Phaser.Time.TimerEvent } {
  const { scene, ui } = host;
  const banner = scene.add.container(0, 0);
  parent.add(banner);
  const text = ui
    .addText(banner, options.x, options.y, options.text, options.container, {
      fontSize: '44px',
      fontStyle: 'bold',
      color: COLORS.whiteText,
    })
    .setOrigin(0.5);
  const width = text.width + BANNER_PAD_X;
  const height = text.height + BANNER_PAD_Y;
  const bg = scene.add.graphics();
  bg.fillStyle(options.fill, 1);
  bg.fillRoundedRect(options.x - width / 2, text.y - height / 2, width, height, height / 2);
  banner.addAt(bg, 0);
  options.setContainer(options.container, { x: options.x - width / 2, y: text.y - height / 2, width, height });
  const timer = scene.time.delayedCall(options.durationMs, options.onDone);
  return { banner, timer };
}

/**
 * Automatische Pause: meldet `onAutoPause` an, wenn die Seite in den Hintergrund geht (`HIDDEN`)
 * oder das Fenster den Fokus verliert (`BLUR`). Liefert die Abmeldung für `destroy()`.
 */
export function bindAutoPause(scene: Phaser.Scene, onAutoPause: () => void): () => void {
  const events = scene.game.events;
  events.on(Phaser.Core.Events.HIDDEN, onAutoPause);
  events.on(Phaser.Core.Events.BLUR, onAutoPause);
  return () => {
    events.off(Phaser.Core.Events.HIDDEN, onAutoPause);
    events.off(Phaser.Core.Events.BLUR, onAutoPause);
  };
}
