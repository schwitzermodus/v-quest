// Prüft assets/CREDITS.md gegen den Dateibaum unter public/assets/ (Node, fs). Nur für Tests und CI.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

/** Erlaubte Lizenzen: CC0 und CC-BY (ohne NC, SA, ND). */
const ALLOWED_LICENSE = /^(CC0(?: 1\.0)?|CC-BY(?: [34]\.0)?)$/;
/** Gesamtgröße aller ausgelieferten Asset-Dateien. */
export const ASSET_BUDGET_BYTES = 1_500_000;
/** Höchstgröße je Loop-Datei (`loop-*`, jedes Format einzeln). */
export const LOOP_MAX_BYTES = 200_000;
const LOOP_FILE = /(^|\/)loop-[^/]+$/;

export interface CreditEntry {
  readonly file: string;
  readonly source: string;
  readonly author: string;
  readonly license: string;
}

export interface CreditsOptions {
  /** Pfad zu `assets/CREDITS.md`. */
  readonly creditsPath: string;
  /** Ordner `public/assets/` (ausgelieferte Dateien). */
  readonly publicDir: string;
  /** Ordner `assets/` mit fremden Rohdateien, optional. */
  readonly rawDir?: string;
  readonly budgetBytes?: number;
  readonly loopMaxBytes?: number;
  /** Sprachdatei; nötig für die Namensnennung bei CC-BY. */
  readonly locale?: Record<string, unknown>;
}

function cells(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim().replace(/^`|`$/g, ''));
}

/** Liest die Tabellenzeilen (vier Spalten: Datei, Quelle, Urheber, Lizenz); Kopf und Trenner entfallen. */
export function parseCredits(markdown: string): CreditEntry[] {
  const entries: CreditEntry[] = [];
  for (const line of markdown.split(/\r?\n/)) {
    if (!line.trim().startsWith('|')) continue;
    const [file = '', source = '', author = '', license = ''] = cells(line);
    if (/^-+$/.test(file.replace(/[:\s]/g, '')) || file.toLowerCase() === 'datei') continue;
    entries.push({ file, source, author, license });
  }
  return entries;
}

function listFiles(dir: string, prefix = ''): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .sort()
    .flatMap((name) => {
      const path = join(dir, name);
      const rel = prefix === '' ? name : `${prefix}/${name}`;
      return statSync(path).isDirectory() ? listFiles(path, rel) : [rel];
    });
}

function lookup(locale: Record<string, unknown>, key: string): unknown {
  return key.split('.').reduce<unknown>((value, part) => (typeof value === 'object' && value !== null ? (value as Record<string, unknown>)[part] : undefined), locale);
}

/** Alle Fehler der Credits-Prüfung als lesbare Sätze; leer = in Ordnung. */
export function checkCredits(options: CreditsOptions): string[] {
  const errors: string[] = [];
  if (!existsSync(options.creditsPath)) return [`Credits-Datei fehlt: ${options.creditsPath}`];
  const entries = parseCredits(readFileSync(options.creditsPath, 'utf8'));
  const byFile = new Map(entries.map((entry) => [entry.file, entry]));

  const shipped = listFiles(options.publicDir);
  for (const file of shipped) {
    if (!byFile.has(file)) errors.push(`Kein Credits-Eintrag für public/assets/${file}`);
  }
  const raw = options.rawDir === undefined ? [] : listFiles(options.rawDir).map((file) => `assets/${file}`);
  const known = new Set([...shipped, ...raw]);

  for (const entry of entries) {
    if (!ALLOWED_LICENSE.test(entry.license)) {
      errors.push(`Unzulässige Lizenz „${entry.license}“ bei ${entry.file}: erlaubt sind nur CC0 und CC-BY`);
    }
    if (!/^https?:\/\/\S+$/.test(entry.source)) errors.push(`Quelle ohne URL bei ${entry.file}`);
    if (entry.author === '') errors.push(`Urheber fehlt bei ${entry.file}`);
    if (!known.has(entry.file)) errors.push(`Credits-Eintrag ohne Datei: ${entry.file}`);
  }

  const sizeOf = (file: string): number => statSync(join(options.publicDir, file)).size;
  const loopMax = options.loopMaxBytes ?? LOOP_MAX_BYTES;
  for (const file of shipped.filter((entry) => LOOP_FILE.test(entry))) {
    const size = sizeOf(file);
    if (size > loopMax) errors.push(`Loop zu groß: ${file} mit ${size} Byte, erlaubt höchstens ${loopMax} Byte`);
  }

  const total = shipped.reduce((sum, file) => sum + sizeOf(file), 0);
  const budget = options.budgetBytes ?? ASSET_BUDGET_BYTES;
  if (total > budget) errors.push(`Assets zu groß: ${total} Byte, erlaubt höchstens ${budget} Byte`);

  // CC-BY im Einsatz: Der Urheber muss im Spiel genannt werden (Text im Startbildschirm)
  const byAttribution = entries.filter((entry) => entry.license.startsWith('CC-BY') && shipped.includes(entry.file));
  if (byAttribution.length > 0) {
    const text = options.locale === undefined ? undefined : lookup(options.locale, 'credits.attribution');
    if (typeof text !== 'string') {
      errors.push('CC-BY-Asset im Einsatz, aber der Text credits.attribution in locales/de.json fehlt');
    } else {
      for (const entry of byAttribution) {
        if (!text.includes(entry.author)) errors.push(`credits.attribution nennt den Urheber „${entry.author}“ (${entry.file}) nicht`);
      }
    }
  }
  return errors;
}
