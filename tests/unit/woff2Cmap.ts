// Liest die Zeichentabelle (cmap) einer WOFF2-Datei, nur für Tests: Welche Zeichen enthält die
// ausgelieferte Schrift wirklich? WOFF2 packt alle Tabellen in einen Brotli-Strom; cmap wird dabei
// nie umgeformt und lässt sich direkt lesen (Formate 4 und 12).
import { brotliDecompressSync } from 'node:zlib';

const KNOWN_TAGS = [
  'cmap', 'head', 'hhea', 'hmtx', 'maxp', 'name', 'OS/2', 'post', 'cvt ', 'fpgm', 'glyf', 'loca', 'prep', 'CFF ', 'VORG', 'EBDT',
  'EBLC', 'gasp', 'hdmx', 'kern', 'LTSH', 'PCLT', 'VDMX', 'vhea', 'vmtx', 'BASE', 'GDEF', 'GPOS', 'GSUB', 'EBSC', 'JSTF', 'MATH',
  'CBDT', 'CBLC', 'COLR', 'CPAL', 'SVG ', 'sbix', 'acnt', 'avar', 'bdat', 'bloc', 'bsln', 'cvar', 'fdsc', 'feat', 'fmtx', 'fvar',
  'gvar', 'hsty', 'just', 'lcar', 'mort', 'morx', 'opbd', 'prop', 'trak', 'Zapf', 'Silf', 'Glat', 'Gloc', 'Feat', 'Sill',
];

function readBase128(data: Buffer, offset: number): { value: number; next: number } {
  let value = 0;
  for (let i = 0; i < 5; i++) {
    const byte = data[offset + i] ?? 0;
    value = value * 128 + (byte & 0x7f);
    if ((byte & 0x80) === 0) return { value, next: offset + i + 1 };
  }
  throw new Error('UIntBase128 zu lang');
}

/** Rohdaten der cmap-Tabelle aus einer WOFF2-Datei. */
function cmapTable(file: Buffer): Buffer {
  if (file.toString('latin1', 0, 4) !== 'wOF2') throw new Error('keine WOFF2-Datei');
  const numTables = file.readUInt16BE(12);
  const compressedSize = file.readUInt32BE(20);
  let offset = 48;
  let streamOffset = 0;
  let cmap: { start: number; length: number } | null = null;
  for (let i = 0; i < numTables; i++) {
    const flags = file[offset] ?? 0;
    offset += 1;
    let tag = KNOWN_TAGS[flags & 0x3f];
    if ((flags & 0x3f) === 63) {
      tag = file.toString('latin1', offset, offset + 4);
      offset += 4;
    }
    const version = (flags >> 6) & 0x03;
    const orig = readBase128(file, offset);
    offset = orig.next;
    let length = orig.value;
    const transformed = tag === 'glyf' || tag === 'loca' ? version === 0 : version !== 0;
    if (transformed) {
      const transform = readBase128(file, offset);
      offset = transform.next;
      length = transform.value;
    }
    if (tag === 'cmap') cmap = { start: streamOffset, length };
    streamOffset += length;
  }
  if (cmap === null) throw new Error('keine cmap-Tabelle');
  const stream = brotliDecompressSync(file.subarray(offset, offset + compressedSize));
  return stream.subarray(cmap.start, cmap.start + cmap.length);
}

/** Alle Codepunkte, für die die Schrift eine Glyphe (≠ 0) hat. */
export function woff2CodePoints(file: Buffer): Set<number> {
  const cmap = cmapTable(file);
  const points = new Set<number>();
  const count = cmap.readUInt16BE(2);
  for (let i = 0; i < count; i++) {
    const record = 4 + i * 8;
    const platform = cmap.readUInt16BE(record);
    const encoding = cmap.readUInt16BE(record + 2);
    const sub = cmap.readUInt32BE(record + 4);
    if (!(platform === 3 && (encoding === 1 || encoding === 10)) && platform !== 0) continue;
    const format = cmap.readUInt16BE(sub);
    if (format === 4) readFormat4(cmap, sub, points);
    else if (format === 12) readFormat12(cmap, sub, points);
  }
  return points;
}

function readFormat4(cmap: Buffer, sub: number, points: Set<number>): void {
  const segCount = cmap.readUInt16BE(sub + 6) / 2;
  const ends = sub + 14;
  const starts = ends + segCount * 2 + 2;
  const deltas = starts + segCount * 2;
  const rangeOffsets = deltas + segCount * 2;
  for (let s = 0; s < segCount; s++) {
    const end = cmap.readUInt16BE(ends + s * 2);
    const start = cmap.readUInt16BE(starts + s * 2);
    const delta = cmap.readInt16BE(deltas + s * 2);
    const rangeOffsetAt = rangeOffsets + s * 2;
    const rangeOffset = cmap.readUInt16BE(rangeOffsetAt);
    for (let code = start; code <= end && code !== 0xffff; code++) {
      let glyph: number;
      if (rangeOffset === 0) glyph = (code + delta) & 0xffff;
      else {
        const raw = cmap.readUInt16BE(rangeOffsetAt + rangeOffset + (code - start) * 2);
        glyph = raw === 0 ? 0 : (raw + delta) & 0xffff;
      }
      if (glyph !== 0) points.add(code);
    }
  }
}

function readFormat12(cmap: Buffer, sub: number, points: Set<number>): void {
  const groups = cmap.readUInt32BE(sub + 12);
  for (let g = 0; g < groups; g++) {
    const at = sub + 16 + g * 12;
    const start = cmap.readUInt32BE(at);
    const end = cmap.readUInt32BE(at + 4);
    const startGlyph = cmap.readUInt32BE(at + 8);
    for (let code = start; code <= end; code++) if (startGlyph + (code - start) !== 0) points.add(code);
  }
}
