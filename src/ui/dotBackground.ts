// Rasterpunkt-Hintergrund (Halbton) des Pop-Comic-Stils: einfarbiger Grund, Punkte 12 % dunkler im
// Abstand von 22 Spielpixeln (Spec visual-style). Einmal je Farbe als Kachelbild vorberechnet und als
// Hintergrund der ganzen Seite (`body`) gezeigt: Es füllt den ganzen sichtbaren Bereich, auch die Ränder
// neben dem Spielfeld (FIT) und die Safe Area am iPhone. Kachelgröße und Lage folgen dem Canvas, damit
// die Punkte im Spielfeld genau im 22er-Takt der Spielpixel liegen. Der Canvas ist durchsichtig; WebGL
// muss das Raster nicht in jedem Bild neu schattieren (ohne Grafikkarte, etwa in der CI, sonst rund die
// halbe Bildrate). Ein CSS-Hintergrund fängt keine Tipps ab.
import type Phaser from 'phaser';
import { GAME_WIDTH, STYLE } from '../config';
import type { SceneUi } from './sceneUi';

const DOT_RADIUS = 3;
/** Die Kachel wird vierfach aufgelöst gemalt, damit die Punkte auch bei 3-fach-Displays scharf bleiben. */
const TILE_RESOLUTION = 4;

/** Farbe der Rasterpunkte: jeder Farbkanal um `darken` (Anteil) dunkler. */
export function dotColor(color: number, darken: number = STYLE.gridDarken): number {
  const channel = (shift: number): number => Math.round(((color >> shift) & 0xff) * (1 - darken));
  return (channel(16) << 16) | (channel(8) << 8) | channel(0);
}

/** Schlüssel des vorberechneten Bildes je Grundfarbe. */
export function dotTextureKey(color: number): string {
  return `dots-${color.toString(16).padStart(6, '0')}`;
}

function cssColor(color: number): string {
  return `#${color.toString(16).padStart(6, '0')}`;
}

const images = new Map<string, string>();

/** Malt die Kachel (ein Punkt in der Mitte) einmal je Farbe; Daten-URL bleibt für spätere Szenen. */
function dotTile(color: number): string | null {
  const key = dotTextureKey(color);
  const cached = images.get(key);
  if (cached !== undefined) return cached;
  const size = STYLE.grid * TILE_RESOLUTION;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (context === null) return null;
  context.fillStyle = cssColor(color);
  context.fillRect(0, 0, size, size);
  context.fillStyle = cssColor(dotColor(color));
  context.beginPath();
  context.arc(size / 2, size / 2, DOT_RADIUS * TILE_RESOLUTION, 0, Math.PI * 2);
  context.fill();
  const url = canvas.toDataURL('image/png');
  images.set(key, url);
  return url;
}

let current: { color: number; canvas: HTMLCanvasElement } | null = null;
let listening = false;

/** Kachelgröße und -lage an den Canvas anpassen (Spielpixel → Seitenpixel). */
function layout(): void {
  if (current === null) return;
  const rect = current.canvas.getBoundingClientRect();
  if (rect.width <= 0) return;
  const tile = (STYLE.grid * rect.width) / GAME_WIDTH;
  const style = document.body.style;
  style.backgroundSize = `${tile}px ${tile}px`;
  style.backgroundPosition = `${rect.left}px ${rect.top}px`;
}

function listen(game: Phaser.Game): void {
  if (listening) return;
  listening = true;
  const later = (): void => {
    requestAnimationFrame(layout);
  };
  game.scale.on('resize', later); // Phaser.Scale.Events.RESIZE, ohne Phaser zur Laufzeit zu laden (Unit-Tests)
  window.addEventListener('resize', later);
  window.visualViewport?.addEventListener('resize', later);
}

/** Setzt Grundfarbe und Raster für die ganze Seite und meldet beides an den Test-Hook. */
export function setDotBackground(ui: SceneUi, color: number): void {
  const game = ui.scene.game;
  current = { color, canvas: game.canvas };
  const style = document.body.style;
  style.backgroundColor = cssColor(color);
  const tile = dotTile(color);
  style.backgroundImage = tile === null ? 'none' : `url(${tile})`;
  style.backgroundRepeat = 'repeat';
  layout();
  listen(game);
  // Statusleiste am iPhone in derselben Farbe
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', cssColor(color).toUpperCase());
  ui.setBackground(color, STYLE.grid);
}

/** Rasterhintergrund einer Szene (Start, Pfad, Spiel, Lexikon). */
export function addDotBackground(ui: SceneUi, color: number): void {
  setDotBackground(ui, color);
}
