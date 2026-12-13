// Phaser-freie Teile der Pop-Comic-Bausteine: Sticker-Geometrie, Rasterfarbe, gedrückter Knopf,
// Idle-Hüpfen, Stempel-Zeitplan und Schrägstellung (Specs visual-style, comic-ui, result-screen).
import { describe, expect, it } from 'vitest';
import { STYLE } from '../../src/config';
import { CHEER, idlePlan, WOBBLE } from '../../src/ui/characterArt';
import { dotColor, dotTextureKey } from '../../src/ui/dotBackground';
import { createPressState } from '../../src/ui/pressState';
import { stampEnd, stampSchedule } from '../../src/ui/stamp';
import { stickerGeometry, tiltFor } from '../../src/ui/stickerPanel';

describe('stickerGeometry', () => {
  it('Standard: Kontur 6, Schatten 8 nach rechts unten, Radius 24, Fläche mittig', () => {
    const g = stickerGeometry({ width: 300, height: 100 });
    expect(g.outline).toBe(6);
    expect(g.shadowOffset).toBe(8);
    expect(g.radius).toBe(24);
    expect(g.body).toEqual({ x: -150, y: -50, width: 300, height: 100 });
    expect(g.shadow).toEqual({ x: -142, y: -42, width: 300, height: 100 });
    expect(g.offsetY).toBe(0);
  });

  it('hervorgehoben: Schatten 12; Radius höchstens 30 und nie mehr als die halbe Höhe', () => {
    expect(stickerGeometry({ width: 200, height: 200, shadow: STYLE.shadowHighlight }).shadowOffset).toBe(12);
    expect(stickerGeometry({ width: 400, height: 200, radius: STYLE.radiusLarge }).radius).toBe(30);
    expect(stickerGeometry({ width: 400, height: 40, radius: 30 }).radius).toBe(20);
  });

  it('gedrückt: Fläche 2 nach unten, Schatten 2 (auch bei hervorgehobenen Flächen)', () => {
    const g = stickerGeometry({ width: 300, height: 100, shadow: 12, pressed: true });
    expect(g.offsetY).toBe(2);
    expect(g.shadowOffset).toBe(2);
    expect(g.body.y).toBe(-48);
    expect(g.shadow).toEqual({ x: -148, y: -46, width: 300, height: 100 });
  });
});

describe('Schrägstellung', () => {
  it('abwechselnd links und rechts, Betrag zwischen 1° und 5°, nie 0', () => {
    const tilts = Array.from({ length: 8 }, (_, i) => tiltFor(i));
    for (const tilt of tilts) {
      expect(Math.abs(tilt)).toBeGreaterThanOrEqual(STYLE.tiltMin);
      expect(Math.abs(tilt)).toBeLessThanOrEqual(STYLE.tiltMax);
    }
    for (let i = 1; i < tilts.length; i++) expect(Math.sign(tilts[i] ?? 0)).toBe(-Math.sign(tilts[i - 1] ?? 0));
    expect(tiltFor(3)).toBe(tiltFor(3));
  });
});

describe('Rasterpunkte', () => {
  it('sind 12 % dunkler als der Grund, je Kanal', () => {
    expect(dotColor(0xffe97a)).toBe((Math.round(255 * 0.88) << 16) | (Math.round(0xe9 * 0.88) << 8) | Math.round(0x7a * 0.88));
    expect(dotColor(0xcfeaf4)).toBe((Math.round(0xcf * 0.88) << 16) | (Math.round(0xea * 0.88) << 8) | Math.round(0xf4 * 0.88));
    expect(dotColor(0x000000)).toBe(0);
    expect(dotTextureKey(0xffe97a)).toBe('dots-ffe97a');
  });
});

describe('Gedrückter Knopf', () => {
  function knob() {
    const log: string[] = [];
    let contentY = 0;
    const state = createPressState({
      offset: STYLE.pressOffset,
      setPanelPressed: (pressed) => log.push(pressed ? 'down' : 'up'),
      shiftContent: (dy) => {
        contentY += dy;
      },
    });
    return { state, log, contentY: () => contentY };
  }

  it('Aufsetzen drückt um 2, Loslassen setzt zurück', () => {
    const { state, log, contentY } = knob();
    state.press();
    expect(state.pressed).toBe(true);
    expect(contentY()).toBe(2);
    state.release();
    expect(state.pressed).toBe(false);
    expect(contentY()).toBe(0);
    expect(log).toEqual(['down', 'up']);
  });

  it('Wegziehen und Abbrechen: mehrfaches Zurücksetzen verschiebt nicht doppelt, doppeltes Aufsetzen auch nicht', () => {
    const { state, log, contentY } = knob();
    state.press();
    state.press();
    expect(contentY()).toBe(2);
    state.release();
    state.release();
    expect(contentY()).toBe(0);
    expect(log).toEqual(['down', 'up']);
  });
});

describe('Hüpfende Figuren', () => {
  it('Idle: 8 nach oben, 600 ms je Richtung, Startversatz je Figur verschieden', () => {
    const plans = Array.from({ length: 5 }, (_, i) => idlePlan(i, false));
    for (const plan of plans) {
      expect(plan?.offsetY).toBe(-8);
      expect(plan?.duration).toBe(600);
    }
    expect(new Set(plans.map((plan) => plan?.delay)).size).toBe(5);
  });

  it('reduzierte Bewegung: kein Idle-Hüpfen', () => {
    expect(idlePlan(0, true)).toBeNull();
  });

  it('Jubeln: Sprung 30, Drehung 8°, Strecken 1,1/0,92, insgesamt 500 ms; Wippen ±6°', () => {
    expect(CHEER).toMatchObject({ offsetY: -30, angle: 8, scaleX: 1.1, scaleY: 0.92 });
    expect(CHEER.duration * 2).toBe(500);
    expect(WOBBLE.angle).toBe(6);
  });
});

describe('stampSchedule', () => {
  it('drei Sterne: Abstand 300 ms, Einschlag 120 ms von 2,0 auf 1,0, mit Wackeln', () => {
    const steps = stampSchedule(3, false);
    expect(steps.map((step) => step.at)).toEqual([300, 600, 900]);
    expect(steps.every((step) => step.duration === 120 && step.fromScale === 2 && step.shake)).toBe(true);
    expect(stampEnd(steps)).toBe(1020);
  });

  it('reduziert: gleiche Abstände, kurze Einblendung ohne Skalierung und ohne Wackeln', () => {
    const steps = stampSchedule(2, true);
    expect(steps.map((step) => step.at)).toEqual([300, 600]);
    expect(steps.every((step) => step.duration <= 150 && step.fromScale === 1 && !step.shake)).toBe(true);
  });

  it('0 Sterne: nichts einstempeln', () => {
    expect(stampSchedule(0, false)).toEqual([]);
    expect(stampEnd([])).toBe(300);
  });
});
