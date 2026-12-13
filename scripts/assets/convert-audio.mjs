#!/usr/bin/env node
// Erzeugt jede Tondatei unter public/assets/audio/ in zwei Formaten: `.m4a` (AAC, für Safari/iOS)
// und `.ogg` (Vorbis, für die übrigen Browser). Loops (`loop-*`) werden mono und auf höchstens
// 200 KB je Datei gebracht. Quelle je Sound ist die beste vorhandene Datei (wav > mp3 > ogg > m4a).
//
// Aufruf: npm run assets:audio -- [optionen] oder node scripts/assets/convert-audio.mjs [--dir=<ordner>] [--force]
//   --dir    Ordner mit den Tondateien (Standard: public/assets/audio)
//   --force  vorhandene Zielformate neu erzeugen (sonst nur fehlende)
// Quelldateien werden nicht gelöscht; eine nicht mehr gebrauchte Quelle (etwa `.mp3`) danach von
// Hand entfernen und die Credits anpassen (assets/CREDITS.md).
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, renameSync, rmSync, statSync } from 'node:fs';
import { join, parse, resolve } from 'node:path';
// ffmpeg ist keine Projekt-Abhängigkeit (ffmpeg-static steht unter GPL und lädt beim Installieren ein
// Programm nach). Bei Bedarf: FFMPEG_PATH setzen oder einmalig `npm i --no-save ffmpeg-static`.
const ffmpeg = process.env.FFMPEG_PATH ?? (await import('ffmpeg-static').then((m) => m.default).catch(() => undefined));

/** Obergrenze je Loop-Datei (Spec game-audio, Design assets-and-sound). */
export const LOOP_MAX_BYTES = 200_000;
/** Zielgröße mit Puffer für Container-Overhead. */
const LOOP_TARGET_BYTES = 190_000;
const LOOP_MAX_KBPS = 64;
const LOOP_MIN_KBPS = 24;
const EFFECT_KBPS = 96;
const SOURCE_ORDER = ['.wav', '.mp3', '.ogg', '.m4a'];
const TARGETS = ['.m4a', '.ogg'];

const args = process.argv.slice(2);
const dirArg = args.find((arg) => arg.startsWith('--dir='));
const dir = resolve(dirArg === undefined ? 'public/assets/audio' : dirArg.slice('--dir='.length));
const force = args.includes('--force');

if (typeof ffmpeg !== 'string' || !existsSync(ffmpeg)) {
  console.error('ffmpeg fehlt: FFMPEG_PATH setzen oder einmalig npm i --no-save ffmpeg-static');
  process.exit(1);
}

function run(argv) {
  return execFileSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', ...argv], { stdio: ['ignore', 'pipe', 'pipe'] });
}

function durationSeconds(file) {
  try {
    execFileSync(ffmpeg, ['-hide_banner', '-i', file], { stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (error) {
    // ffmpeg ohne Ausgabe endet mit Fehler, die Dauer steht trotzdem in stderr
    const match = /Duration: (\d+):(\d+):(\d+(?:\.\d+)?)/.exec(String(error.stderr));
    if (match) return Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]);
  }
  throw new Error(`Dauer nicht lesbar: ${file}`);
}

function encode(source, target, { mono, kbps }) {
  const codec = target.endsWith('.m4a') ? ['-c:a', 'aac', '-movflags', '+faststart'] : ['-c:a', 'libvorbis'];
  const channels = mono ? ['-ac', '1'] : [];
  // In eine Zwischendatei schreiben: Quelle und Ziel dürfen dieselbe Datei sein
  const temp = `${target}.tmp${parse(target).ext}`;
  run(['-y', '-i', source, '-vn', '-map_metadata', '-1', ...channels, ...codec, '-b:a', `${kbps}k`, temp]);
  renameSync(temp, target);
  return statSync(target).size;
}

function convertLoop(source, target) {
  const seconds = durationSeconds(source);
  let kbps = Math.max(LOOP_MIN_KBPS, Math.min(LOOP_MAX_KBPS, Math.floor((LOOP_TARGET_BYTES * 8) / seconds / 1000)));
  for (;;) {
    const size = encode(source, target, { mono: true, kbps });
    if (size <= LOOP_MAX_BYTES) return { size, kbps };
    if (kbps <= LOOP_MIN_KBPS) {
      rmSync(target, { force: true });
      throw new Error(`${target}: auch mit ${kbps} kbit/s größer als ${LOOP_MAX_BYTES} Byte`);
    }
    kbps = Math.max(LOOP_MIN_KBPS, Math.floor(kbps * 0.85));
  }
}

const byName = new Map();
for (const file of readdirSync(dir)) {
  const { name, ext } = parse(file);
  if (!SOURCE_ORDER.includes(ext.toLowerCase())) continue;
  const list = byName.get(name) ?? [];
  list.push(ext.toLowerCase());
  byName.set(name, list);
}

let failed = false;
for (const [name, exts] of [...byName].sort(([a], [b]) => a.localeCompare(b))) {
  const sourceExt = SOURCE_ORDER.find((ext) => exts.includes(ext));
  const source = join(dir, `${name}${sourceExt}`);
  const loop = name.startsWith('loop-');
  for (const ext of TARGETS) {
    const target = join(dir, `${name}${ext}`);
    // Vorhandene Zieldateien bleiben, außer mit --force oder bei einem zu großen Loop
    if (existsSync(target) && !force && !(loop && statSync(target).size > LOOP_MAX_BYTES)) {
      console.log(`=    ${name}${ext} vorhanden (${statSync(target).size} Byte)`);
      continue;
    }
    try {
      if (loop) {
        const { size, kbps } = convertLoop(source, target);
        console.log(`ok   ${name}${ext} aus ${sourceExt}: mono, ${kbps} kbit/s, ${size} Byte`);
      } else {
        const size = encode(source, target, { mono: false, kbps: EFFECT_KBPS });
        console.log(`ok   ${name}${ext} aus ${sourceExt}: ${EFFECT_KBPS} kbit/s, ${size} Byte`);
      }
    } catch (error) {
      failed = true;
      console.error(`FEHLER ${name}${ext}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
}
process.exit(failed ? 1 : 0);
