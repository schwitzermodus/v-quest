// Rasterpunkt-Hintergrund (Halbton) des Pop-Comic-Stils: einfarbiger Grund, Punkte 12 % dunkler im
// Abstand von 22 Spielpixeln (Spec visual-style). Einmal je Farbe als ein einziges Bild über das ganze
// Spielfeld vorberechnet (720 × 1280) und als Hintergrund des durchsichtigen Spiel-Canvas gezeigt,
// gestreckt auf genau dessen Größe: Das Raster skaliert mit dem Canvas (FIT) und verzieht sich nicht.
// Der Browser setzt das Bild beim Zusammensetzen der Seite ein; WebGL muss es nicht in jedem Bild neu
// schattieren (auf Rechnern ohne Grafikkarte, etwa in der CI, sonst rund die halbe Bildrate).
// Ein CSS-Hintergrund fängt keine Tipps ab.
import type Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, STYLE } from '../config';
import type { SceneUi } from './sceneUi';

const DOT_RADIUS = 3;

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

/** Malt das Rasterbild einmal je Farbe (Daten-URL, bleibt für spätere Szenen erhalten). */
function dotImage(color: number): string | null {
  const key = dotTextureKey(color);
  const cached = images.get(key);
  if (cached !== undefined) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = GAME_WIDTH;
  canvas.height = GAME_HEIGHT;
  const context = canvas.getContext('2d');
  if (context === null) return null;
  context.fillStyle = cssColor(color);
  context.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  context.fillStyle = cssColor(dotColor(color));
  const spacing = STYLE.grid;
  for (let y = spacing / 2; y < GAME_HEIGHT; y += spacing) {
    for (let x = spacing / 2; x < GAME_WIDTH; x += spacing) {
      context.beginPath();
      context.arc(x, y, DOT_RADIUS, 0, Math.PI * 2);
      context.fill();
    }
  }
  const url = canvas.toDataURL('image/png');
  images.set(key, url);
  return url;
}

/** Setzt Grundfarbe und Raster hinter das Spiel und meldet beides an den Test-Hook. */
export function setDotBackground(ui: SceneUi, color: number): void {
  const scene: Phaser.Scene = ui.scene;
  const style = scene.game.canvas.style;
  style.backgroundColor = cssColor(color);
  const image = dotImage(color);
  style.backgroundImage = image === null ? 'none' : `url(${image})`;
  style.backgroundSize = '100% 100%';
  style.backgroundRepeat = 'no-repeat';
  ui.setBackground(color, STYLE.grid);
}

/** Rasterhintergrund einer Szene (Start, Pfad, Spiel, Lexikon). */
export function addDotBackground(ui: SceneUi, color: number): void {
  setDotBackground(ui, color);
}
