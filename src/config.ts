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

/**
 * Farben des Pop-Comic-Stils (Issue #45, Leitfaden docs/stil.md). Zahlen für Phaser-Flächen,
 * `…Text` als CSS-Farbe für Texte. Der Token-Test vergleicht die Werte mit der Tabelle im Leitfaden.
 */
export const PALETTE = {
  /** Kontur, Schatten und Text. */
  ink: 0x111111,
  /** Grundfläche Start, Pfad und Ergebnis. */
  yellow: 0xffe97a,
  /** Grundfläche Spiel und Lexikon. */
  sky: 0xcfeaf4,
  white: 0xffffff,
  /** Gesperrte Flächen. */
  locked: 0xf4efdf,
  success: 0x3bb273,
  /** Hinweis, Combo und Treffer-Sticker. */
  hint: 0xe4572e,
  /** Gefüllte Sterne (goldgelb). */
  star: 0xffc531,
  text: '#111111',
  whiteText: '#ffffff',
  characters: {
    tom: 0xe4572e,
    mia: 0xf2a541,
    jonas: 0x2e86ab,
    aylin: 0xa23b72,
    helga: 0x3bb273,
  },
} as const;

/** Maße und Zeiten des Pop-Comic-Stils in Spielpixeln bzw. ms (Leitfaden docs/stil.md). */
export const STYLE = {
  /** Konturstärke um Karten, Knöpfe, Plaketten, Overlays und Sprechblasen. */
  outline: 6,
  /** Harter Versatzschatten nach rechts unten. */
  shadow: 8,
  /** Schatten hervorgehobener Elemente (nächste Station, Sticker, Ergebnis-Sterne). */
  shadowHighlight: 12,
  /** Schatten eines gedrückten Knopfs. */
  shadowPressed: 2,
  /** Versatz eines gedrückten Knopfs nach unten. */
  pressOffset: 2,
  /** Dünne Kontur flacher Status-Etiketten (ohne Schatten, keine Knöpfe). */
  labelOutline: 3,
  radius: 24,
  radiusLarge: 30,
  /** Abstand der Rasterpunkte im Hintergrund. */
  grid: 22,
  /** Rasterpunkte sind so viel dunkler als der Grund (Anteil). */
  gridDarken: 0.12,
  /** Schrägstellung von Karten in Grad (Betrag). */
  tiltMin: 1,
  tiltMax: 5,
  /** Bildschirmwackeln beim Einstempeln eines Sterns. */
  shakeMs: 80,
  shakeIntensity: 0.006,
  /** Sterne: Abstand und Dauer des Einschlags. */
  stampIntervalMs: 300,
  stampImpactMs: 120,
  stampFromScale: 2,
  /** Overlays und Sprechblasen poppen von dieser Größe auf 1. */
  popFromScale: 0.9,
  popMs: 180,
  /** Kurze Einblendung statt Bewegung bei reduzierter Bewegung (höchstens). */
  reducedFadeMs: 150,
  /** Idle-Hüpfen der Figuren: Versatz nach oben und Dauer je Richtung. */
  idleOffset: 8,
  idleMs: 600,
} as const;

/** Überschriften, Knöpfe und Sticker (Lilita One 400), sonst Systemschrift. */
export const FONT_DISPLAY = '"Lilita One", "Trebuchet MS", "Segoe UI", Arial, "Liberation Sans", system-ui, sans-serif';
/** Fließtext und Werte (Nunito 700 und 900), sonst Systemschrift. */
export const FONT_BODY = 'Nunito, "Trebuchet MS", "Segoe UI", Arial, "Liberation Sans", system-ui, sans-serif';

/**
 * Alias für Teile, die noch nicht auf `PALETTE` umgestellt sind (Minispiele, bis Change #46).
 * Die Werte verweisen, wo es eine Entsprechung gibt, auf die neuen Farben.
 */
export const COLORS = {
  background: PALETTE.sky,
  primary: PALETTE.success,
  primaryText: '#1f7a4d',
  text: PALETTE.text,
  textMuted: '#4d4a57',
  accent: '#c8401b',
  accentValue: PALETTE.hint,
  white: PALETTE.white,
  whiteText: PALETTE.whiteText,
  card: PALETTE.white,
  cardMutedBorder: 0xb8b3c4,
  locked: PALETTE.locked,
  lockedDark: 0x8a8499,
  path: PALETTE.ink,
  starFilled: PALETTE.star,
  starEmpty: 0xe6dfd0,
  backdrop: 0x2a2440,
  hint: PALETTE.ink,
  panel: PALETTE.white,
  barTrack: 0xece6d8,
  previewStrip: PALETTE.hint,
  lifeValues: {
    relationships: 0xe05d8a,
    budget: 0x3a9d5d,
    serenity: 0x4a90d9,
  } satisfies Record<LifeValueKey, number>,
} as const;

/**
 * Systemschriften als Rückfall, wenn die eigenen Schriften nicht laden: Trebuchet MS auf iPhone, Mac
 * und Windows, Arial bzw. Liberation Sans unter Linux (CI).
 */
export const FONT_FAMILY = '"Trebuchet MS", "Segoe UI", Arial, "Liberation Sans", system-ui, sans-serif';
