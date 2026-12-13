// Eigene Schriften (Lilita One, Nunito) laden, bevor Phaser das erste Bild zeichnet: Canvas-Text
// übernimmt eine später geladene Schrift nicht mehr. Über `FontFace` statt CSS allein, damit das
// Laden sicher abgeschlossen ist (auch in Safari auf dem iPhone). Nach 3 s ohne Erfolg startet das
// Spiel mit der Systemschrift und schreibt eine Warnung (Spec visual-style).
import { FONT_BODY, FONT_DISPLAY, FONT_FAMILY } from '../config';

export interface FontSpec {
  readonly family: 'Lilita One' | 'Nunito';
  readonly weight: 400 | 700 | 900;
  /** Datei unter `public/assets/fonts/`. */
  readonly file: string;
}

/** Ausgelieferte Schnitte (docs/stil.md, Abschnitt Schrift). */
export const FONT_FILES: readonly FontSpec[] = [
  { family: 'Lilita One', weight: 400, file: 'lilita-one-400.woff2' },
  { family: 'Nunito', weight: 700, file: 'nunito-700.woff2' },
  { family: 'Nunito', weight: 900, file: 'nunito-900.woff2' },
];

/** Zeichen aus `locales/de.json`, die keine der beiden Schriften enthält: Sie kommen aus der Systemschrift. */
export const SYSTEM_SYMBOLS: readonly string[] = ['→', '★', '✓', '✗'];

export const FONT_TIMEOUT_MS = 3000;

/** Was aus `FontFace` gebraucht wird; im Test eine Attrappe. */
export interface FontFaceLike {
  readonly status: string;
  load(): Promise<unknown>;
}

export interface FontEnvironment {
  createFace(family: string, url: string, weight: number): FontFaceLike;
  add(face: FontFaceLike): void;
  setTimeout(callback: () => void, ms: number): unknown;
  clearTimeout(handle: unknown): void;
  warn(message: string, cause?: unknown): void;
}

export interface FontReport {
  readonly family: string;
  readonly weight: number;
  readonly status: string;
}

let loaded: Array<{ spec: FontSpec; face: FontFaceLike }> = [];
let ready = false;

/** Lädt alle Schnitte; `true`, wenn alle rechtzeitig geladen sind. Wirft nie. */
export async function loadFonts(env: FontEnvironment, baseUrl: string, timeoutMs: number = FONT_TIMEOUT_MS): Promise<boolean> {
  ready = false;
  loaded = FONT_FILES.map((spec) => {
    const face = env.createFace(spec.family, `${baseUrl}assets/fonts/${spec.file}`, spec.weight);
    env.add(face);
    return { spec, face };
  });
  let handle: unknown = null;
  const timeout = new Promise<'timeout'>((resolve) => {
    handle = env.setTimeout(() => resolve('timeout'), timeoutMs);
  });
  try {
    const outcome = await Promise.race([Promise.all(loaded.map(({ face }) => face.load())).then(() => 'loaded' as const), timeout]);
    if (outcome === 'timeout') {
      env.warn(`[Schrift] nicht innerhalb von ${timeoutMs} ms geladen, Systemschrift als Rückfall`);
      return false;
    }
    ready = true;
    return true;
  } catch (cause) {
    env.warn('[Schrift] Laden fehlgeschlagen, Systemschrift als Rückfall', cause);
    return false;
  } finally {
    env.clearTimeout(handle);
  }
}

/** `true`, wenn alle Schnitte vor dem Start geladen wurden. */
export function fontsReady(): boolean {
  return ready;
}

/** Zustand je Schnitt für den Test-Hook, gelesen aus den echten `FontFace`-Objekten. */
export function fontReports(): FontReport[] {
  return loaded.map(({ spec, face }) => ({ family: spec.family, weight: spec.weight, status: face.status }));
}

/** Schriftliste je Rolle; ohne geladene Schriften die Systemschrift (kein Wechsel mitten im Spiel). */
export function fontFamily(role: 'display' | 'body'): string {
  if (!ready) return FONT_FAMILY;
  return role === 'display' ? FONT_DISPLAY : FONT_BODY;
}

/** Umgebung im Browser: `FontFace` und `document.fonts`. */
export function browserFontEnvironment(): FontEnvironment {
  return {
    createFace: (family, url, weight) => new FontFace(family, `url(${url}) format("woff2")`, { weight: String(weight), style: 'normal', display: 'block' }),
    add: (face) => document.fonts.add(face as FontFace),
    setTimeout: (callback, ms) => window.setTimeout(callback, ms),
    clearTimeout: (handle) => window.clearTimeout(handle as number),
    warn: (message, cause) => console.warn(message, cause ?? ''),
  };
}
