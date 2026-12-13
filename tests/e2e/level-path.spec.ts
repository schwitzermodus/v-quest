import { expect, test, type Page } from '@playwright/test';
import de from '../../locales/de.json' with { type: 'json' };
import {
  collectErrors,
  expectLayoutOk,
  expectNoScroll,
  hookState,
  openOverlay,
  openPath,
  openPreviewPathWithStation5,
  PAGE_BEFORE,
  rapidTaps,
  SAVE_KEY,
  seedSave,
  station,
  tapTarget,
  toPage,
  waitForHiddenPhase,
  waitForReactionPhase,
  waitForScene,
  waitForDialogue,
  waitForPuzzle,
  waitForQuiz,
  waitOverlayClosed,
} from './helpers';

const JONAS = ['jonas-01', 'jonas-02', 'jonas-03', 'jonas-04', 'jonas-05'];
const TITLES = JONAS.map((id) => de.levels[id as keyof typeof de.levels].title);
const NEW_VALUES = { relationships: 50, budget: 50, serenity: 50 };

function jonas(stars: Record<string, number>, lifeValues: Record<string, number> = NEW_VALUES) {
  return { jonas: { lifeValues, stars } };
}

const ALL_PASSED = Object.fromEntries(JONAS.map((id) => [id, 3]));
const ONE_EACH_TO_4 = { 'jonas-01': 1, 'jonas-02': 1, 'jonas-03': 1, 'jonas-04': 1 };
const ONE_EACH_TO_2 = { 'jonas-01': 1, 'jonas-02': 1 };
const ONE_EACH_TO_3 = { 'jonas-01': 1, 'jonas-02': 1, 'jonas-03': 1 };

let errors: string[] = [];

test.beforeEach(({ page }) => {
  errors = collectErrors(page);
});

test.afterEach(() => {
  expect(errors, 'Konsolenfehler oder fehlende Sprachschlüssel').toEqual([]);
});

async function goToGame(page: Page): Promise<void> {
  await page.goto(PAGE_BEFORE);
  await page.goto('./');
  await waitForScene(page, 'start');
}

async function historyState(page: Page): Promise<unknown> {
  return page.evaluate(() => window.history.state as unknown);
}

test.describe('Zurück zur Stufenwahl und Browser-Verlauf', () => {
  test('Zurück-Schaltfläche', async ({ page }) => {
    await goToGame(page);
    await openPath(page);
    await tapTarget(page, 'back');
    await waitForScene(page, 'start');
  });

  test('Zurück des Browsers: Stufenwahl, Adresse bleibt', async ({ page }) => {
    await goToGame(page);
    const url = page.url();
    await openPath(page);
    await page.goBack();
    await waitForScene(page, 'start');
    expect(page.url()).toBe(url);
  });

  test('Hin und zurück', async ({ page }) => {
    await goToGame(page);
    for (let i = 0; i < 3; i++) {
      await openPath(page);
      await tapTarget(page, 'back');
      await waitForScene(page, 'start');
    }
    await openPath(page);
    await page.goBack();
    await waitForScene(page, 'start');
    expect(page.url()).toContain('/v-quest/');
  });

  test('Doppeltes Antippen von Jonas: genau ein Wechsel, ein Zurück führt zur Stufenwahl', async ({ page }) => {
    await goToGame(page);
    const target = (await hookState(page)).targets?.find((t) => t.id === 'character:jonas');
    if (target === undefined) throw new Error('Jonas fehlt');
    await rapidTaps(page, await toPage(page, target.x + target.width / 2, target.y + target.height / 2), 2);
    await waitForScene(page, 'path');
    expect(await historyState(page)).toMatchObject({ vq: 1, view: 'path', depth: 1 });
    await page.goBack();
    await waitForScene(page, 'start');
    expect(page.url()).toContain('/v-quest/');
  });

  test('Vorwärts zum Pfad', async ({ page }) => {
    await goToGame(page);
    await openPath(page);
    await tapTarget(page, 'back');
    await waitForScene(page, 'start');
    await page.goForward();
    await waitForScene(page, 'path');
  });

  test('Neuladen auf dem Pfad startet auf der Stufenwahl; das erste Zurück verlässt das Spiel', async ({ page }) => {
    await goToGame(page);
    await openPath(page);
    await page.reload();
    await waitForScene(page, 'start');
    const state = await historyState(page);
    expect(state === null || typeof state !== 'object' || !('vq' in state)).toBe(true);
    await page.goBack();
    await expect(page).toHaveURL(/^data:/);
  });
});

test.describe('Kopfzeile und Lebenswerte-Leiste', () => {
  test('Neue Figur: 50/50/50, halb gefüllt, Sternesumme 0 / 15', async ({ page }) => {
    await goToGame(page);
    await openPath(page);
    const state = await hookState(page);
    expect(state.lifeValues).toEqual([
      { key: 'relationships', value: 50, fill: 0.5 },
      { key: 'budget', value: 50, fill: 0.5 },
      { key: 'serenity', value: 50, fill: 0.5 },
    ]);
    expect(state.totalStars).toEqual({ count: 0, max: 15 });
    expect(state.texts).toContain('★ 0 / 15');
    expect(state.texts).toEqual(expect.arrayContaining(['Beziehungen', 'Budget', 'Gelassenheit']));
  });

  test('Gespeicherte Werte 70/45/0', async ({ page }) => {
    await seedSave(page, jonas({}, { relationships: 70, budget: 45, serenity: 0 }));
    await openPath(page);
    expect((await hookState(page)).lifeValues).toEqual([
      { key: 'relationships', value: 70, fill: 0.7 },
      { key: 'budget', value: 45, fill: 0.45 },
      { key: 'serenity', value: 0, fill: 0 },
    ]);
  });

  test('Sternesumme mit Name und Stufe: Jonas, Im Umstieg, 2 / 15', async ({ page }) => {
    await seedSave(page, jonas({ 'jonas-01': 2, 'jonas-02': 0 }));
    await openPath(page);
    const state = await hookState(page);
    const header = (state.textInfo ?? []).filter((info) => info.container === 'header').map((info) => info.text);
    expect(header).toEqual(expect.arrayContaining(['Jonas', 'Im Umstieg', '★ 2 / 15']));
    expect(state.totalStars).toEqual({ count: 2, max: 15 });
  });

  test('Test-Hook enthält keine Funktion und lässt sich von außen nicht verändern', async ({ page }) => {
    await seedSave(page, jonas({}, { relationships: 70, budget: 45, serenity: 0 }));
    const raw = await page.evaluate((key) => window.localStorage.getItem(key), SAVE_KEY);
    await openPath(page);

    const hasFunction = await page.evaluate(() => {
      const seen = new Set<unknown>();
      const walk = (value: unknown): boolean => {
        if (typeof value === 'function') return true;
        if (typeof value !== 'object' || value === null || seen.has(value)) return false;
        seen.add(value);
        return Object.values(value).some(walk);
      };
      return walk(window.__VQUEST__);
    });
    expect(hasFunction).toBe(false);

    await page.evaluate(() => {
      const hook = window.__VQUEST__ as unknown as Record<string, unknown>;
      const tryIt = (fn: () => void): void => {
        try {
          fn();
        } catch {
          // eingefroren
        }
      };
      tryIt(() => {
        (hook.lifeValues as Array<{ value: number }>)[0]!.value = 1;
      });
      tryIt(() => {
        hook.save = { characters: {}, seenCards: [] };
      });
      tryIt(() => {
        const save = hook.save as { characters: Record<string, { lifeValues: Record<string, number> }> };
        save.characters.jonas!.lifeValues.budget = 99;
      });
    });

    await tapTarget(page, 'back');
    await waitForScene(page, 'start');
    await openPath(page);
    expect((await hookState(page)).lifeValues?.map((v) => v.value)).toEqual([70, 45, 0]);
    expect(await page.evaluate((key) => window.localStorage.getItem(key), SAVE_KEY)).toBe(raw);
  });
});

test.describe('Stationen des Pfads', () => {
  test('Jonas’ Stationen: Titel, Station 1 unten, Station 5 oben, nur Station 5 ist Quiz', async ({ page }) => {
    await goToGame(page);
    await openPath(page);
    const state = await hookState(page);
    expect(state.texts).toEqual(expect.arrayContaining(TITLES));
    const ys = JONAS.map((id) => state.containers?.[`station:${id}`]?.y ?? Number.NaN);
    expect(Math.max(...ys)).toBe(ys[0]);
    expect(Math.min(...ys)).toBe(ys[4]);
    expect([...ys].sort((a, b) => b - a)).toEqual(ys);
    expect(state.stations?.map((s) => s.kind)).toEqual(['minigame', 'minigame', 'minigame', 'minigame', 'quiz']);
    expect(state.stations?.map((s) => s.number)).toEqual([1, 2, 3, 4, 5]);
  });

  test('Alles sichtbar auf dem Smartphone: Stationen samt Titel im Spielfeld', async ({ page }) => {
    await goToGame(page);
    await openPath(page);
    const state = await hookState(page);
    for (const id of JONAS) {
      const rect = state.containers?.[`station:${id}`];
      expect(rect, id).toBeDefined();
      if (rect === undefined) continue;
      expect(rect.x).toBeGreaterThanOrEqual(0);
      expect(rect.y).toBeGreaterThanOrEqual(0);
      expect(rect.x + rect.width).toBeLessThanOrEqual(720);
      expect(rect.y + rect.height).toBeLessThanOrEqual(1280);
    }
    await expectNoScroll(page);
  });

  test('Neuer Spielstand: Station 1 offen mit 0 Sternen und hervorgehoben, 2–5 gesperrt', async ({ page }) => {
    await goToGame(page);
    await openPath(page);
    const state = await hookState(page);
    expect(state.stations?.map((s) => [s.state, s.stars, s.next])).toEqual([
      ['open', 0, true],
      ['locked', null, false],
      ['locked', null, false],
      ['locked', null, false],
      ['locked', null, false],
    ]);
  });

  test('Gespielte Stationen und nicht bestandene Station: 2 und 0 Sterne', async ({ page }) => {
    await seedSave(page, jonas({ 'jonas-01': 2, 'jonas-02': 0 }));
    await openPath(page);
    const state = await hookState(page);
    expect(state.stations?.map((s) => [s.state, s.stars])).toEqual([
      ['open', 2],
      ['open', 0],
      ['locked', null],
      ['locked', null],
      ['locked', null],
    ]);
    expect(state.stations?.filter((s) => s.next).map((s) => s.id)).toEqual(['jonas-02']);
  });

  test('Alle Stationen bestanden: alle offen mit 3 Sternen, keine hervorgehoben', async ({ page }) => {
    await seedSave(page, jonas(ALL_PASSED));
    await openPath(page);
    const state = await hookState(page);
    expect(state.stations?.every((s) => s.state === 'open' && s.stars === 3)).toBe(true);
    expect(state.stations?.some((s) => s.next)).toBe(false);
  });

  test('Pfad geschafft: mit je 1 Stern ist keine Station hervorgehoben', async ({ page }) => {
    await seedSave(page, jonas({ ...ONE_EACH_TO_4, 'jonas-05': 1 }));
    await openPath(page);
    expect((await hookState(page)).stations?.some((s) => s.next)).toBe(false);
  });

  test('Nach dem Neuladen: Station 2 offen, Station 3 gesperrt', async ({ page }) => {
    await seedSave(page, jonas({ 'jonas-01': 1 }));
    await page.reload();
    await openPath(page);
    const state = await hookState(page);
    expect(station(state, 'jonas-02').state).toBe('open');
    expect(station(state, 'jonas-03').state).toBe('locked');
  });

  test('Station 3 bei neuem Spielstand: Hinweis nennt den Wocheneinkauf, kein Overlay', async ({ page }) => {
    await goToGame(page);
    await openPath(page);
    await tapTarget(page, 'station:jonas-03');
    await page.waitForFunction(() => window.__VQUEST__?.hint != null);
    await page.waitForTimeout(300);
    const state = await hookState(page);
    expect(state.hint).toContain('Der große Wocheneinkauf');
    expect(state.overlay ?? null).toBeNull();
  });

  test('Station 4 nach nicht bestandener Station 2: Hinweis nennt das Kleingedruckte', async ({ page }) => {
    await seedSave(page, jonas({ 'jonas-01': 2, 'jonas-02': 0 }));
    await openPath(page);
    await tapTarget(page, 'station:jonas-04');
    await page.waitForFunction(() => window.__VQUEST__?.hint != null);
    expect((await hookState(page)).hint).toContain('Das Kleingedruckte');
  });

  test('Hinweis verschwindet nach spätestens 3 Sekunden', async ({ page }) => {
    await goToGame(page);
    await openPath(page);
    await tapTarget(page, 'station:jonas-02');
    const shownAt = Date.now();
    await page.waitForFunction(() => window.__VQUEST__?.hint != null);
    await page.waitForFunction(() => window.__VQUEST__?.hint === null, null, { timeout: 3_000 });
    expect(Date.now() - shownAt).toBeLessThanOrEqual(3_000);
  });

  test('Rückmeldung auf dem Pfad: gesperrte Station hüpft und kehrt zur Ausgangsgröße zurück', async ({ page }) => {
    await goToGame(page);
    await openPath(page);
    const before = (await hookState(page)).feedback?.['station:jonas-04']?.count ?? 0;
    await tapTarget(page, 'station:jonas-04');
    await page.waitForFunction((count) => (window.__VQUEST__?.feedback?.['station:jonas-04']?.count ?? 0) === count + 1, before);
    await page.waitForFunction(() => {
      const fb = window.__VQUEST__?.feedback?.['station:jonas-04'];
      return fb !== undefined && fb.scale === fb.baseScale;
    });
  });

  test('Tippen auf den Rand: 70 Spielpixel neben der Mitte wie in der Mitte', async ({ page }) => {
    await goToGame(page);
    await openPath(page);
    await tapTarget(page, 'station:jonas-03');
    await page.waitForFunction(() => window.__VQUEST__?.hint != null);
    const center = (await hookState(page)).hint;
    await page.waitForFunction(() => window.__VQUEST__?.hint === null, null, { timeout: 3_500 });
    await tapTarget(page, 'station:jonas-03', { dx: -70 });
    await page.waitForFunction(() => window.__VQUEST__?.hint != null);
    expect((await hookState(page)).hint).toBe(center);
  });

  test('Layout des Pfads: Texte in ihrer Fläche, Mindestgrößen', async ({ page }) => {
    await seedSave(page, jonas({ 'jonas-01': 2, 'jonas-02': 0 }));
    await openPath(page);
    await expectLayoutOk(page);
  });
});

/** Spielstand mit je 1 Stern an Station 1 bis 4: Station 5 (Quiz) ist offen und startet ohne Vorschau das Quiz. */
async function goToPathWithStation5(page: Page): Promise<void> {
  await seedSave(page, jonas(ONE_EACH_TO_4));
  await openPath(page);
}

test.describe('Station 5 startet das Quiz', () => {
  test('Quiz-Station antippen: kein „Kommt bald!“, die Einführung der Quiz-Station erscheint', { tag: '@smoke' }, async ({ page }) => {
    await goToPathWithStation5(page);
    await tapTarget(page, 'station:jonas-05');
    await waitForScene(page, 'play');
    await waitForQuiz(page, { phase: 'intro' });
    const state = await hookState(page);
    expect(state.overlay ?? null).toBeNull();
    expect(state.texts).not.toContain('Kommt bald!');
    expect(state.texts).toEqual(expect.arrayContaining([de.levels['jonas-05'].title, de.quiz.start]));
    expect(state.targets?.some((t) => t.id === 'placeholder:try')).toBe(false);
    expect(state.play).toMatchObject({ phase: 'playing', stationId: 'jonas-05', placeholder: false });
  });

  test('Wert 0 ist kein Game Over: Station 5 startet das Quiz', async ({ page }) => {
    await seedSave(page, jonas(ONE_EACH_TO_4, { relationships: 50, budget: 50, serenity: 0 }));
    await openPath(page);
    const serenity = (await hookState(page)).lifeValues?.find((v) => v.key === 'serenity');
    expect(serenity).toEqual({ key: 'serenity', value: 0, fill: 0 });
    await tapTarget(page, 'station:jonas-05');
    await waitForScene(page, 'play');
    await waitForQuiz(page, { phase: 'intro' });
  });
});

// Kein echtes Level zeigt mehr „Kommt bald!“ (Ansicht mit Testlevel: tests/unit/comingSoonOverlay.test.ts).
// Verhalten des Overlays über dem Pfad prüft die Vorschau mit „Bereit?“ an Station 5 (design.md, Entscheidung 7).
test.describe('Overlay von Station 5 in der Vorschau („Bereit?“)', () => {
  test('Bereit?: Titel, Spielart Quiz, keine Lebenswerte, „Spiel starten“', async ({ page }) => {
    await openPreviewPathWithStation5(page);
    await openOverlay(page, 'jonas-05');
    const overlay = ((await hookState(page)).textInfo ?? []).filter((i) => i.container === 'overlay').map((i) => i.text);
    expect(overlay).toEqual(expect.arrayContaining([de.overlay.playTitle, 'Die erste Woche', de.overlay.play.toLocaleUpperCase('de')]));
    expect(overlay.some((t) => t.includes(de.mechanics.quiz))).toBe(true);
    expect(overlay.some((t) => t.includes('Hier geht’s um'))).toBe(false);
    expect(overlay).not.toContain('Kommt bald!');
  });

  test('Nichts wird verbucht', async ({ page }) => {
    await openPreviewPathWithStation5(page);
    const before = await hookState(page);
    const rawBefore = await page.evaluate((key) => window.localStorage.getItem(key), SAVE_KEY);
    await openOverlay(page, 'jonas-05');
    await tapTarget(page, 'overlay:close');
    await waitOverlayClosed(page);
    const after = await hookState(page);
    expect(after.save).toEqual(before.save);
    expect(after.stations).toEqual(before.stations);
    expect(after.lifeValues).toEqual(before.lifeValues);
    expect(await page.evaluate((key) => window.localStorage.getItem(key), SAVE_KEY)).toBe(rawBefore);
  });

  test('Alles klar: schließt, danach öffnet Station 5 das Overlay erneut', async ({ page }) => {
    await openPreviewPathWithStation5(page);
    await openOverlay(page, 'jonas-05');
    await tapTarget(page, 'overlay:close');
    await waitOverlayClosed(page);
    await openOverlay(page, 'jonas-05');
  });

  test('Alles klar doppelt antippen: Pfad bleibt, danach führt Zurück zur Stufenwahl', async ({ page }) => {
    await openPreviewPathWithStation5(page);
    await openOverlay(page, 'jonas-05');
    const close = (await hookState(page)).targets?.find((t) => t.id === 'overlay:close');
    if (close === undefined) throw new Error('Alles klar fehlt');
    await rapidTaps(page, await toPage(page, close.x + close.width / 2, close.y + close.height / 2), 2);
    await waitOverlayClosed(page);
    await page.waitForTimeout(400);
    const state = await hookState(page);
    expect(state.scene).toBe('path');
    expect(state.overlay ?? null).toBeNull();
    await page.goBack();
    await waitForScene(page, 'start');
    expect(page.url()).toContain('/v-quest/');
  });

  test('Daneben tippen: schließt ohne neues Overlay oder Hinweis; der Hintergrund hüpft nicht', async ({ page }) => {
    await openPreviewPathWithStation5(page);
    await openOverlay(page, 'jonas-05');
    const state = await hookState(page);
    const card = state.containers?.overlay;
    if (card === undefined) throw new Error('Overlay-Karte fehlt');
    // Mitte des freien Hintergrunds oberhalb der Karte (unterhalb des Vorschau-Streifens)
    const top = state.preview === true ? 48 : 0;
    await tapTarget(page, 'overlay:backdrop', { dy: (top + card.y) / 2 - 640 });
    await waitOverlayClosed(page);
    await page.waitForTimeout(400);
    const after = await hookState(page);
    expect(after.overlay ?? null).toBeNull();
    expect(after.hint ?? null).toBeNull();
    expect(Object.keys(after.feedback ?? {})).not.toContain('overlay:backdrop');
  });

  test('Zurück des Browsers schließt das Overlay, der Pfad bleibt', async ({ page }) => {
    await openPreviewPathWithStation5(page);
    await openOverlay(page, 'jonas-05');
    await page.goBack();
    await waitOverlayClosed(page);
    expect((await hookState(page)).scene).toBe('path');
  });

  test('Vorwärts zum Overlay', async ({ page }) => {
    await openPreviewPathWithStation5(page);
    await openOverlay(page, 'jonas-05');
    await tapTarget(page, 'overlay:close');
    await waitOverlayClosed(page);
    await page.goForward();
    await page.waitForFunction(() => window.__VQUEST__?.overlay?.stationId === 'jonas-05');
    expect((await hookState(page)).scene).toBe('path');
  });

  test('Neuladen bei offenem Overlay: Stufenwahl; das erste Zurück verlässt das Spiel', async ({ page }) => {
    await openPreviewPathWithStation5(page, { before: true });
    await openOverlay(page, 'jonas-05');
    await page.reload();
    await waitForScene(page, 'start');
    expect((await hookState(page)).overlay ?? null).toBeNull();
    await page.goBack();
    await expect(page).toHaveURL(/^data:/);
  });

  test('Layout des Overlays von Station 5', async ({ page }) => {
    await openPreviewPathWithStation5(page);
    await openOverlay(page, 'jonas-05');
    await expectLayoutOk(page);
  });
});

test.describe('Station 1 startet den Wocheneinkauf', () => {
  test('Station 1 antippen: kein Overlay, die Einführung des Wocheneinkaufs erscheint', async ({ page }) => {
    await goToGame(page);
    await openPath(page);
    await tapTarget(page, 'station:jonas-01');
    await waitForScene(page, 'play');
    await waitForReactionPhase(page, 'intro');
    const state = await hookState(page);
    expect(state.overlay ?? null).toBeNull();
    expect(state.texts).not.toContain('Kommt bald!');
    expect(state.texts).toEqual(expect.arrayContaining(['Der große Wocheneinkauf', 'Los geht’s!']));
    expect(state.targets?.some((t) => t.id === 'placeholder:try')).toBe(false);
    expect(state.play).toMatchObject({ phase: 'playing', stationId: 'jonas-01', placeholder: false });
  });

  test('Wocheneinkauf vom Pfad: Zurück führt zum Pfad, ein zweites Zurück zur Stufenwahl', async ({ page }) => {
    await goToGame(page);
    await openPath(page);
    await tapTarget(page, 'station:jonas-01');
    await waitForScene(page, 'play');
    await waitForReactionPhase(page, 'intro');
    await page.goBack();
    await waitForScene(page, 'path');
    expect((await hookState(page)).overlay ?? null).toBeNull();
    await page.goBack();
    await waitForScene(page, 'start');
  });

  test('Vorwärts zum Wocheneinkauf: frische Einführung, vom abgebrochenen Versuch ist nichts verbucht', async ({ page }) => {
    await goToGame(page);
    await openPath(page);
    await tapTarget(page, 'station:jonas-01');
    await waitForScene(page, 'play');
    await waitForReactionPhase(page, 'intro');
    await tapTarget(page, 'reaction:start');
    await waitForReactionPhase(page, 'running');
    await page.waitForFunction(() => (window.__VQUEST__?.play?.minigame?.kind === 'reaction' ? window.__VQUEST__.play.minigame.elapsedMs : 0) > 1_000);
    await page.goBack();
    await waitForScene(page, 'path');
    await page.goForward();
    await waitForScene(page, 'play');
    await waitForReactionPhase(page, 'intro');
    const state = await hookState(page);
    expect(state.play?.minigame).toMatchObject({ phase: 'intro', elapsedMs: 0, inCart: 0, items: [] });
    expect(state.save?.characters.jonas).toBeUndefined();
    expect(await page.evaluate((key) => window.localStorage.getItem(key), SAVE_KEY)).toBeNull();
  });

  test('Veralteter Overlay-Eintrag von Station 1: Vorwärts zeigt den Pfad ohne Overlay und startet nichts', async ({ page }) => {
    await goToGame(page);
    await openPath(page);
    // Ein Eintrag wie aus einem älteren Stand des Spiels, als Station 1 noch ein Overlay hatte
    await page.evaluate(() =>
      window.history.pushState({ vq: 1, view: 'overlay', characterId: 'jonas', stationId: 'jonas-01', depth: 2 }, ''),
    );
    await page.goBack();
    await page.waitForFunction(() => window.__VQUEST__?.nav?.view === 'path');
    await page.goForward();
    await page.waitForTimeout(600);
    const state = await hookState(page);
    expect(state.scene).toBe('path');
    expect(state.nav?.view).toBe('path');
    expect(state.overlay ?? null).toBeNull();
    expect(state.play ?? null).toBeNull();
  });
});

test.describe('Station 2 startet das Kleingedruckte', () => {
  test('Station 2 antippen: kein Overlay, die Einführung des Kleingedruckten erscheint', async ({ page }) => {
    await seedSave(page, jonas({ 'jonas-01': 1 }));
    await openPath(page);
    await tapTarget(page, 'station:jonas-02');
    await waitForScene(page, 'play');
    await waitForHiddenPhase(page, 'intro');
    const state = await hookState(page);
    expect(state.overlay ?? null).toBeNull();
    expect(state.texts).not.toContain('Kommt bald!');
    expect(state.texts).toEqual(expect.arrayContaining(['Das Kleingedruckte', 'Los geht’s!']));
    expect(state.play).toMatchObject({ phase: 'playing', stationId: 'jonas-02', placeholder: false });
  });

  test('Kleingedrucktes vom Pfad: Zurück führt zum Pfad, ein zweites Zurück zur Stufenwahl', async ({ page }) => {
    await seedSave(page, jonas({ 'jonas-01': 1 }));
    await openPath(page);
    await tapTarget(page, 'station:jonas-02');
    await waitForScene(page, 'play');
    await waitForHiddenPhase(page, 'intro');
    await page.goBack();
    await waitForScene(page, 'path');
    expect((await hookState(page)).overlay ?? null).toBeNull();
    await page.goBack();
    await waitForScene(page, 'start');
  });

  test('Gesperrte Station bleibt gesperrt: nur der Hinweis, kein Spiel', async ({ page }) => {
    await goToGame(page);
    await openPath(page);
    await tapTarget(page, 'station:jonas-02');
    await page.waitForFunction(() => window.__VQUEST__?.hint != null);
    await page.waitForTimeout(300);
    const state = await hookState(page);
    expect(state.scene).toBe('path');
    expect(state.hint).toContain('Der große Wocheneinkauf');
    expect(state.overlay ?? null).toBeNull();
    expect(state.play ?? null).toBeNull();
  });
});

test.describe('Station 3 startet Kuchen ohne Ei', () => {
  test('Station 3 antippen: kein Overlay, die Einführung des Backspiels erscheint', async ({ page }) => {
    await seedSave(page, jonas(ONE_EACH_TO_2));
    await openPath(page);
    await tapTarget(page, 'station:jonas-03');
    await waitForScene(page, 'play');
    await waitForPuzzle(page, { phase: 'intro' });
    const state = await hookState(page);
    expect(state.overlay ?? null).toBeNull();
    expect(state.texts).not.toContain('Kommt bald!');
    expect(state.texts).toEqual(expect.arrayContaining([de.levels['jonas-03'].title, de.puzzle.start]));
    expect(state.play).toMatchObject({ phase: 'playing', stationId: 'jonas-03', placeholder: false });
  });
});

test.describe('Station 4 startet Sonntagsessen bei Mias Eltern', () => {
  test('Station 4 antippen: kein Overlay, die Einführung des Dialog-Duells erscheint', async ({ page }) => {
    await seedSave(page, jonas(ONE_EACH_TO_3));
    await openPath(page);
    await tapTarget(page, 'station:jonas-04');
    await waitForScene(page, 'play');
    await waitForDialogue(page, { phase: 'intro' });
    const state = await hookState(page);
    expect(state.overlay ?? null).toBeNull();
    expect(state.texts).not.toContain('Kommt bald!');
    expect(state.texts).toEqual(expect.arrayContaining([de.levels['jonas-04'].title, de.dialogue.start]));
    expect(state.play).toMatchObject({ phase: 'playing', stationId: 'jonas-04', placeholder: false });
  });
});
