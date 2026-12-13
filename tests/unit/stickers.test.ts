// Sticker „ZACK! +1“ und „COMBO ×n“ (Spec sticker-feedback) mit der Attrappen-Szene: gesteuerte
// Zeit und Tweens, ohne Test-Hook und ohne Einsatz im Spiel (der folgt mit Change #46).
import { afterEach, describe, expect, it } from 'vitest';
import de from '../../locales/de.json';
import { GAME_HEIGHT, GAME_WIDTH, MIN_FONT_SIZE, PALETTE, STYLE } from '../../src/config';
import { initMotion, resetMotionForTests } from '../../src/ui/motion';
import { comboScale, MAX_ZACK_STICKERS, StickerLayer, stickerTimeline, zackPoints } from '../../src/ui/stickers';
import { createTimedScene, type FakeObject } from './fakeScene';

function layer(reduced = false) {
  resetMotionForTests();
  initMotion(() => ({ matches: reduced }));
  const timed = createTimedScene();
  const stickers = new StickerLayer(timed.scene as never);
  const roots = (): FakeObject[] => timed.created.filter((object) => object.kind === 'container');
  return { ...timed, stickers, roots };
}

afterEach(() => resetMotionForTests());

describe('Zeitplan und Größen (rein)', () => {
  it('Combo wächst je Stufe um 0,1 ab 1,0 bei n = 2 und endet bei 1,5', () => {
    expect([2, 3, 4].map(comboScale)).toEqual([1, 1.1, 1.2]);
    expect(comboScale(7)).toBe(1.5);
    expect(comboScale(12)).toBe(1.5);
    expect([0, 1].map(comboScale)).toEqual([0, 0]);
  });

  it('Pop 0,6 → 1,1 → 1 in 250 ms, 600 ms stehen, 200 ms ausblenden; reduziert ohne Skalierung', () => {
    const normal = stickerTimeline(false);
    expect([normal.fromScale, normal.peakScale]).toEqual([0.6, 1.1]);
    expect(normal.popMs + normal.settleMs).toBe(250);
    expect([normal.holdMs, normal.fadeOutMs]).toEqual([600, 200]);
    const reduced = stickerTimeline(true);
    expect([reduced.fromScale, reduced.peakScale]).toEqual([1, 1]);
    expect(reduced.fadeInMs).toBeLessThanOrEqual(150);
    expect(reduced.fadeInMs + reduced.holdMs + reduced.fadeOutMs).toBeLessThan(1200);
  });

  it('Zacken-Sprechblase hat 12 Spitzen', () => {
    expect(zackPoints(100, 60)).toHaveLength(24);
  });
});

describe('„ZACK! +1“', () => {
  it('liefert Art, Text aus de.json in Großbuchstaben und Lage im Spielfeld; Schrift ab 32, nicht antippbar', () => {
    const { stickers, texts, roots } = layer();
    const info = stickers.zack(360, 600, '+1');
    expect(info.kind).toBe('zack');
    expect(info.text).toBe(de.sticker.zack.replace('{{value}}', '+1').toLocaleUpperCase('de'));
    expect(info.text).toBe('ZACK! +1');
    expect(info.fontSize).toBeGreaterThanOrEqual(MIN_FONT_SIZE);
    expect(texts[0]?.style.color).toBe(PALETTE.whiteText);
    expect(roots().every((root) => !root.interactive)).toBe(true);
    expect(info.x - info.width / 2).toBeGreaterThanOrEqual(0);
    expect(info.x + info.width / 2).toBeLessThanOrEqual(GAME_WIDTH);
  });

  it('poppt: beginnt bei 0,6, erreicht zwischen 100 und 200 ms etwa 1,1 und endet bei 1', () => {
    const { stickers, roots, advance } = layer();
    stickers.zack(360, 600, '+1');
    const root = roots()[0];
    expect(root?.scale).toBeCloseTo(0.6, 5);
    let peak = 0;
    let peakAt = 0;
    for (let t = 10; t <= 300; t += 10) {
      advance(10);
      if ((root?.scale ?? 0) > peak) {
        peak = root?.scale ?? 0;
        peakAt = t;
      }
    }
    expect(peak).toBeCloseTo(1.1, 2);
    expect(peakAt).toBeGreaterThanOrEqual(100);
    expect(peakAt).toBeLessThanOrEqual(200);
    expect(root?.scale).toBeCloseTo(1, 5);
  });

  it('räumt sich nach 1,2 s selbst auf und hält dann keine Sticker mehr', () => {
    const { stickers, roots, advance } = layer();
    stickers.zack(360, 600, '+1');
    advance(1000);
    expect(stickers.active).toHaveLength(1);
    advance(200);
    expect(stickers.active).toHaveLength(0);
    expect(roots().every((root) => root.destroyed)).toBe(true);
  });

  it('zehnmal in 1 s: höchstens 3 gleichzeitig, der älteste verschwindet zuerst, keiner bleibt hängen', () => {
    const { stickers, roots, advance } = layer();
    const seen: number[] = [];
    for (let i = 0; i < 10; i++) {
      stickers.zack(100 + i * 50, 600, `+${i + 1}`);
      seen.push(stickers.active.length);
      advance(100);
    }
    expect(Math.max(...seen)).toBe(MAX_ZACK_STICKERS);
    expect(stickers.active.map((info) => info.text)).toEqual(['ZACK! +8', 'ZACK! +9', 'ZACK! +10']);
    advance(1300);
    expect(stickers.active).toHaveLength(0);
    expect(roots().every((root) => root.destroyed)).toBe(true);
  });

  it('am Rand: liegt nach dem Einpassen vollständig im Spielfeld', () => {
    const { stickers } = layer();
    const info = stickers.zack(0, GAME_HEIGHT, '+1');
    expect(info.x - info.width / 2).toBeGreaterThanOrEqual(0);
    expect(info.y + info.height / 2).toBeLessThanOrEqual(GAME_HEIGHT);
  });

  it('reduzierte Bewegung: ohne Pop (Skalierung bleibt 1), Einblendung höchstens 150 ms', () => {
    const { stickers, roots, advance } = layer(true);
    stickers.zack(360, 600, '+1');
    const root = roots()[0];
    const scales: number[] = [root?.scale ?? 0];
    expect(root?.alpha).toBe(0);
    for (let t = 0; t < 150; t += 10) {
      advance(10);
      scales.push(root?.scale ?? 0);
    }
    expect(new Set(scales)).toEqual(new Set([1]));
    expect(root?.alpha).toBeCloseTo(1, 5);
  });
});

describe('„COMBO ×n“', () => {
  it('wächst: Zielskalierung 1,0 / 1,1 / 1,2 mit passendem Text, genau ein Combo-Sticker', () => {
    const { stickers, roots, advance } = layer();
    const infos = [2, 3, 4].map((n) => {
      const info = stickers.combo(360, 400, n);
      advance(300);
      return info;
    });
    expect(infos.map((info) => info?.scale)).toEqual([1, 1.1, 1.2]);
    expect(infos.map((info) => info?.text)).toEqual(['COMBO ×2', 'COMBO ×3', 'COMBO ×4']);
    expect(infos[0]?.text).toBe(de.sticker.combo.replace('{{n}}', '2').toLocaleUpperCase('de'));
    expect(stickers.active.filter((info) => info.kind === 'combo')).toHaveLength(1);
    expect(roots().filter((root) => !root.destroyed)).toHaveLength(1);
    expect(roots().at(-1)?.scale).toBeCloseTo(1.2, 5);
  });

  it('Obergrenze 1,5 bei n = 12, vollständig im Spielfeld', () => {
    const { stickers } = layer();
    const info = stickers.combo(GAME_WIDTH, 0, 12);
    expect(info?.scale).toBe(1.5);
    if (info === null) throw new Error('Sticker fehlt');
    expect(info.x - info.width / 2).toBeGreaterThanOrEqual(0);
    expect(info.x + info.width / 2).toBeLessThanOrEqual(GAME_WIDTH);
    expect(info.y - info.height / 2).toBeGreaterThanOrEqual(0);
  });

  it('keine Serie: für n = 0 und n = 1 erscheint nichts', () => {
    const { stickers, created } = layer();
    expect(stickers.combo(360, 400, 1)).toBeNull();
    expect(stickers.combo(360, 400, 0)).toBeNull();
    expect(created).toHaveLength(0);
  });

  it('Kontur und Schatten 12 wie alle hervorgehobenen Sticker', () => {
    const { stickers, created } = layer();
    stickers.zack(360, 600, '+1');
    const shape = created.find((object) => object.kind === 'graphics');
    expect(shape?.calls).toContainEqual(['lineStyle', STYLE.outline, PALETTE.ink, 1]);
    const shadow = shape?.calls.find((call) => call[0] === 'fillPoints')?.[1] as Array<{ x: number; y: number }>;
    const body = shape?.calls.filter((call) => call[0] === 'fillPoints')[1]?.[1] as Array<{ x: number; y: number }>;
    expect((shadow[0]?.x ?? 0) - (body[0]?.x ?? 0)).toBe(STYLE.shadowHighlight);
    expect((shadow[0]?.y ?? 0) - (body[0]?.y ?? 0)).toBe(STYLE.shadowHighlight);
  });
});
