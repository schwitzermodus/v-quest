import type { LifeValueKey } from './core';

/** Logische Spielauflösung (Hochformat 9:16). Phaser skaliert per FIT auf die verfügbare Fläche. */
export const GAME_WIDTH = 720;
export const GAME_HEIGHT = 1280;

/**
 * Mindestgröße jeder Tippfläche in Spielpixeln. In der sichtbaren Fläche von Safari mit Leisten
 * (≈ 375 × 635, Faktor ≈ 0,496) sind das ≥ 49 Bildschirmpixel, über den 44 Punkten aus den iOS-Richtlinien.
 */
export const MIN_TAP_SIZE = 100;
/** Mindestschriftgröße in Spielpixeln (≥ 15,8 Bildschirmpixel bei Faktor 0,496). */
export const MIN_FONT_SIZE = 32;
/** Höhe des Vorschau-Streifens; im Vorschau-Modus rückt alles darunter um diesen Wert nach unten. */
export const PREVIEW_STRIP_HEIGHT = 48;
/** Verzögerung des sichtbaren Wechsels nach einem Tipp, damit das Hüpfen sichtbar bleibt. */
export const SWITCH_DELAY_MS = 120;

/**
 * Ton-Schalter auf jeder Szene: rechts oben in der Kopfzeile (Höhe 120), neben dem Zurück-Knopf.
 * Mitte und Maße in Spielpixeln; links davon bleibt Platz für Titel und Sternezahl.
 */
export const AUDIO_TOGGLE = { width: 140, height: 100, margin: 20, centerY: 60 } as const;
/** Linke Kante des Ton-Schalters; rechtsbündige Anzeigen der Kopfzeile enden davor. */
export const AUDIO_TOGGLE_LEFT = GAME_WIDTH - AUDIO_TOGGLE.margin - AUDIO_TOGGLE.width;

export const COLORS = {
  background: 0xfff6e5,
  primary: 0x2e8b57,
  primaryText: '#2e8b57',
  text: '#3b3355',
  textMuted: '#6b6480',
  accent: '#ff8c42',
  accentValue: 0xff8c42,
  white: 0xffffff,
  whiteText: '#ffffff',
  card: 0xffffff,
  cardMutedBorder: 0xb8b3c4,
  locked: 0xb8b3c4,
  lockedDark: 0x8a8499,
  path: 0xc9b99a,
  starFilled: 0xffc531,
  starEmpty: 0xe6dfd0,
  backdrop: 0x2a2440,
  hint: 0x2a2440,
  panel: 0xffffff,
  barTrack: 0xece6d8,
  previewStrip: 0xff8c42,
  lifeValues: {
    relationships: 0xe05d8a,
    budget: 0x3a9d5d,
    serenity: 0x4a90d9,
  } satisfies Record<LifeValueKey, number>,
} as const;

/**
 * Systemschriften: Trebuchet MS auf iPhone, Mac und Windows. Arial bzw. Liberation Sans als
 * schmalere Rückfallebene unter Linux (CI), damit Umbrüche dort ähnlich ausfallen.
 */
export const FONT_FAMILY = '"Trebuchet MS", "Segoe UI", Arial, "Liberation Sans", system-ui, sans-serif';
