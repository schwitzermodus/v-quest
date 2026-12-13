#!/usr/bin/env node
// Erzeugt die Schriften unter public/assets/fonts/ aus den Originaldateien des offiziellen
// google/fonts-Repos (Lizenz SIL OFL 1.1, Stil-Leitfaden docs/stil.md):
//   - Lilita One 400: Originaldatei unverändert nach WOFF2 gepackt. Die Schrift hat den reservierten
//     Namen „Lilita“; ein Subset wäre eine veränderte Fassung und dürfte den Namen nicht tragen.
//   - Nunito 700 und 900: aus der variablen Schrift auf ein Gewicht festgelegt und auf den Zeichensatz
//     unten beschränkt (Nunito hat keinen reservierten Namen).
//
// Aufruf: node scripts/assets/build-fonts.mjs <ordner-mit-quellen>
//   Der Ordner enthält LilitaOne-Regular.ttf und Nunito[wght].ttf, heruntergeladen von
//   https://github.com/google/fonts/tree/main/ofl/lilitaone und …/ofl/nunito.
// Werkzeuge sind keine Projekt-Abhängigkeit: einmalig `npm i --no-save subset-font` (BSD-3-Clause,
// bringt wawoff2 und harfbuzzjs mit, beide MIT).
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const subsetFont = await import('subset-font').then((m) => m.default).catch(() => undefined);
const wawoff2 = await import('wawoff2').then((m) => m.default ?? m).catch(() => undefined);
if (subsetFont === undefined || wawoff2 === undefined) {
  console.error('subset-font fehlt: einmalig npm i --no-save subset-font');
  process.exit(1);
}

const source = process.argv[2];
if (source === undefined) {
  console.error('Aufruf: node scripts/assets/build-fonts.mjs <ordner-mit-quellen>');
  process.exit(1);
}
const out = resolve('public/assets/fonts');

/** Basis-Latein, Latin-1 und die Satzzeichen aus docs/stil.md (dazu ‹ › aus locales/de.json). */
const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => String.fromCodePoint(from + i)).join('');
const CHARSET = range(0x20, 0x7e) + range(0xa0, 0xff) + '„“‚’–—…×−→€‹›';

const lilita = readFileSync(join(source, 'LilitaOne-Regular.ttf'));
writeFileSync(join(out, 'lilita-one-400.woff2'), Buffer.from(await wawoff2.compress(lilita)));

const nunito = readFileSync(join(source, 'Nunito[wght].ttf'));
for (const weight of [700, 900]) {
  const woff2 = await subsetFont(nunito, CHARSET, { targetFormat: 'woff2', variationAxes: { wght: weight } });
  writeFileSync(join(out, `nunito-${weight}.woff2`), woff2);
}
console.log(`Schriften geschrieben nach ${out}`);
