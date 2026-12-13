import { expect, test, type Page } from '@playwright/test';
import {
  collectErrors,
  continueAfterCards,
  continueToPath,
  hookState,
  openOverlay,
  openPath,
  PAGE_BEFORE,
  playPlaceholder,
  rapidTaps,
  SAVE_KEY,
  seedSave,
  tapTarget,
  toPage,
  waitForPhase,
  waitForQuiz,
  waitForScene,
} from './helpers';

const PREVIEW = './?vorschau';
const CARDS = ['whey-is-milk', 'vegan-label', 'b12-supplement'];

let errors: string[] = [];

test.beforeEach(({ page }) => {
  // Längere Durchläufe unter Last brauchen mehr als die üblichen 30 Sekunden
  test.setTimeout(90_000);
  errors = collectErrors(page);
});

test.afterEach(() => {
  expect(errors, 'Konsolenfehler oder fehlende Sprachschlüssel').toEqual([]);
});

/** Vorschau-Adresse mit Seite davor, damit „Zurück“ sichtbar das Spiel verlassen kann. */
async function goToPreview(page: Page): Promise<void> {
  await page.goto(PAGE_BEFORE);
  await page.goto(PREVIEW);
  await waitForScene(page, 'start');
}

async function historyLength(page: Page): Promise<number> {
  return page.evaluate(() => window.history.length);
}

async function historyState(page: Page): Promise<unknown> {
  return page.evaluate(() => window.history.state as unknown);
}

test.describe('Rahmen in der Vorschau durchspielen', () => {
  test('Rahmen durchspielen: Karte, Ergebnis, Pfad mit 2 / 15, Lexikon', async ({ page }) => {
    await goToPreview(page);
    await openPath(page);
    await playPlaceholder(page, 2);

    let state = await hookState(page);
    expect(state.play?.phase).toBe('card');
    expect(state.card).toMatchObject({ id: 'whey-is-milk', isNew: true, of: 1, index: 1 });
    expect(state.texts).toEqual(
      expect.arrayContaining([
        'Produktwissen',
        'Neu im Lexikon',
        'Whey kommt aus der Molke',
        'Quelle: Whey-Protein: Was sollten Sie über Molkenprotein wissen?',
        // Knöpfe zeigen ihre Beschriftung in Großbuchstaben (docs/stil.md)
        'ZUM ERGEBNIS',
      ]),
    );
    expect(state.texts?.some((text) => text.startsWith('Karte '))).toBe(false);

    await continueAfterCards(page);
    state = await hookState(page);
    expect(state.play?.phase).toBe('result');
    expect(state.result).toMatchObject({ stars: 2, unlockedStationId: 'jonas-02', bestKept: false });
    expect(state.texts).toEqual(
      expect.arrayContaining(['Budget +5 → 55', 'Gelassenheit +5 → 55', 'Neu offen: Das Kleingedruckte', 'Schön gelöst!']),
    );
    expect(state.texts?.some((text) => text.startsWith('Beziehungen'))).toBe(false);

    await continueToPath(page);
    state = await hookState(page);
    expect(state.totalStars).toEqual({ count: 2, max: 15 });
    expect(state.texts).toContain('★ 2 / 15');
    expect(state.lifeValues?.map((v) => v.value)).toEqual([50, 55, 55]);

    await tapTarget(page, 'lexicon:open');
    await waitForScene(page, 'lexicon');
    expect((await hookState(page)).lexicon?.entries).toEqual(['whey-is-milk']);
  });

  test('Ohne Fehler: drei Sterne, keine Karte, direkt das Ergebnis', async ({ page }) => {
    await goToPreview(page);
    await openPath(page);
    await playPlaceholder(page, 3);
    const state = await hookState(page);
    expect(state.play?.phase).toBe('result');
    expect(state.card ?? null).toBeNull();
    expect(state.result).toMatchObject({ stars: 3, titleKey: 'result.title_3' });
    expect(state.texts).toContain('Das hat richtig Spaß gemacht!');
    expect(state.save?.seenCards).toEqual([]);
  });

  test('Mehrere Karten: Karte 1 von N bis N von N in der Reihenfolge der Beispielkarten, dann das Ergebnis', async ({ page }) => {
    await goToPreview(page);
    await openPath(page);
    await playPlaceholder(page, 0);
    const total = (await hookState(page)).card?.of ?? 0;
    expect(total).toBeGreaterThanOrEqual(2);
    expect(total).toBeLessThanOrEqual(3);

    for (let index = 1; index <= total; index++) {
      const state = await hookState(page);
      expect(state.card).toMatchObject({ id: CARDS[index - 1], index, of: total, isNew: true });
      expect(state.texts).toContain(`Karte ${index} von ${total}`);
      expect(state.texts).toContain(index === total ? 'ZUM ERGEBNIS' : 'WEITER');
      if (index === total) break;
      await tapTarget(page, 'card:next');
      await page.waitForFunction((next) => window.__VQUEST__?.card?.index === next, index + 1);
      await waitForPhase(page, 'card');
    }
    await continueAfterCards(page);
    const state = await hookState(page);
    expect(state.result).toMatchObject({ stars: 0, titleKey: 'result.title_0' });
    expect(state.texts).toContain('Das war noch nichts, aber der nächste Versuch kommt bestimmt.');
    expect(state.save?.seenCards).toEqual(CARDS.slice(0, total));
  });

  test('Wiederholter Fehler: Nochmal zeigt dieselbe Karte mit „Schon im Lexikon“, ohne neuen Verlaufseintrag', async ({ page }) => {
    await goToPreview(page);
    await openPath(page);
    await playPlaceholder(page, 2);
    await continueAfterCards(page);

    const length = await historyLength(page);
    await tapTarget(page, 'result:again');
    await waitForPhase(page, 'playing');
    expect(await historyLength(page)).toBe(length);
    expect((await hookState(page)).result ?? null).toBeNull();

    await tapTarget(page, 'placeholder:option:2');
    await waitForPhase(page, 'card');
    const state = await hookState(page);
    expect(state.card).toMatchObject({ id: 'whey-is-milk', isNew: false });
    expect(state.texts).toContain('Schon im Lexikon');
    expect(state.texts).not.toContain('Neu im Lexikon');
    expect(state.save?.seenCards).toEqual(['whey-is-milk']);
    expect(await historyLength(page)).toBe(length);

    // Ein Zurück führt trotzdem zum Pfad
    await page.goBack();
    await waitForScene(page, 'path');
  });

  test('Platzhalter-Kennzeichnung: Hinweis, Abzeichen „Vorschau“, Ausgangslage und vier Knöpfe', async ({ page }) => {
    await goToPreview(page);
    await openPath(page);
    await openOverlay(page, 'jonas-01');
    await tapTarget(page, 'placeholder:try');
    await waitForScene(page, 'play');
    await waitForPhase(page, 'playing');
    const state = await hookState(page);
    expect(state.texts).toEqual(
      expect.arrayContaining([
        'Platzhalter: nur ein Test des Rahmens, kein echtes Spiel',
        'Vorschau',
        'Der große Wocheneinkauf',
        'Ausgangslage: Beziehungen 50 · Budget 50 · Gelassenheit 50',
      ]),
    );
    expect(state.play).toMatchObject({
      phase: 'playing',
      stationId: 'jonas-01',
      placeholder: true,
      input: { levelId: 'jonas-01', lifeValues: { relationships: 50, budget: 50, serenity: 50 } },
    });
    const ids = (state.targets ?? []).map((target) => target.id);
    expect(ids).toEqual(expect.arrayContaining(['placeholder:option:3', 'placeholder:option:2', 'placeholder:option:1', 'placeholder:option:0']));
  });

  test('Eingabe des Minispiels trägt die aktuellen Lebenswerte der Figur', async ({ page }) => {
    await goToPreview(page);
    await openPath(page);
    await playPlaceholder(page, 3);
    await tapTarget(page, 'result:again');
    await waitForPhase(page, 'playing');
    const state = await hookState(page);
    expect(state.play?.input?.lifeValues).toEqual({ relationships: 50, budget: 60, serenity: 60 });
    expect(state.texts).toContain('Ausgangslage: Beziehungen 50 · Budget 60 · Gelassenheit 60');
  });

  test('Verbuchen vor der Anzeige: schon auf der Karte stehen Sterne und Karte im Spielstand', async ({ page }) => {
    await goToPreview(page);
    await openPath(page);
    await playPlaceholder(page, 2);
    const state = await hookState(page);
    expect(state.play?.phase).toBe('card');
    expect(state.save?.characters.jonas?.stars['jonas-01']).toBe(2);
    expect(state.save?.characters.jonas?.lifeValues).toEqual({ relationships: 50, budget: 55, serenity: 55 });
    expect(state.save?.seenCards).toEqual(['whey-is-milk']);
  });

  test('Nicht bestanden: Ergebnis mit 0 Sternen verbucht, Station 2 bleibt gesperrt, kein Freischaltungshinweis', async ({ page }) => {
    await goToPreview(page);
    await openPath(page);
    await playPlaceholder(page, 0);
    await continueAfterCards(page);
    const state = await hookState(page);
    expect(state.result?.unlockedStationId).toBeNull();
    expect(state.texts?.some((text) => text.startsWith('Neu offen'))).toBe(false);
    expect(state.save?.characters.jonas?.stars['jonas-01']).toBe(0);
    await continueToPath(page);
    expect((await hookState(page)).stations?.map((s) => s.state)).toEqual(['open', 'locked', 'locked', 'locked', 'locked']);
  });
});

test.describe('Zurück und Verlauf im Spiel', () => {
  test('Zurück aus dem Platzhalter: ein Zurück führt zum Pfad, nicht zum Overlay; weitere Zurück verlassen das Spiel', async ({ page }) => {
    await goToPreview(page);
    await openPath(page);
    await openOverlay(page, 'jonas-01');
    const length = await historyLength(page);
    await tapTarget(page, 'placeholder:try');
    await waitForScene(page, 'play');
    // Der Eintrag des Overlays wird ersetzt, es entsteht kein weiterer
    expect(await historyLength(page)).toBe(length);
    expect(await historyState(page)).toMatchObject({ vq: 1, view: 'play', placeholder: true, depth: 2 });

    await page.goBack();
    await waitForScene(page, 'path');
    const state = await hookState(page);
    expect(state.overlay ?? null).toBeNull();
    expect(state.nav?.view).toBe('path');

    await page.goBack();
    await waitForScene(page, 'start');
    await page.goBack();
    await expect(page).toHaveURL(/^data:/);
  });

  test('Zurück-Schaltfläche im laufenden Spiel führt zum Pfad und verbucht nichts', async ({ page }) => {
    await goToPreview(page);
    await openPath(page);
    const before = (await hookState(page)).save;
    await openOverlay(page, 'jonas-01');
    await tapTarget(page, 'placeholder:try');
    await waitForPhase(page, 'playing');
    await tapTarget(page, 'back');
    await waitForScene(page, 'path');
    const state = await hookState(page);
    expect(state.save).toEqual(before);
    expect(state.save?.seenCards).toEqual([]);
    expect(state.totalStars?.count).toBe(0);
  });

  test('Abbruch verbucht nichts: Zurück des Browsers im laufenden Spiel', async ({ page }) => {
    await goToPreview(page);
    await openPath(page);
    const before = (await hookState(page)).save;
    await openOverlay(page, 'jonas-01');
    await tapTarget(page, 'placeholder:try');
    await waitForPhase(page, 'playing');
    await page.goBack();
    await waitForScene(page, 'path');
    const state = await hookState(page);
    expect(state.save).toEqual(before);
    expect(state.lifeValues?.map((v) => v.value)).toEqual([50, 50, 50]);
  });

  test('Zurück von einer Wissenskarte führt zum Pfad; Sterne und Karte bleiben verbucht', async ({ page }) => {
    await goToPreview(page);
    await openPath(page);
    await playPlaceholder(page, 2);
    expect((await hookState(page)).play?.phase).toBe('card');
    await page.goBack();
    await waitForScene(page, 'path');
    const state = await hookState(page);
    expect(state.totalStars?.count).toBe(2);
    expect(state.save?.seenCards).toEqual(['whey-is-milk']);
  });

  test('Wischgeste auf dem Ergebnis: Pfad, das Ergebnis bleibt verbucht', async ({ page }) => {
    await goToPreview(page);
    await openPath(page);
    await playPlaceholder(page, 3);
    expect((await hookState(page)).play?.phase).toBe('result');
    await page.goBack();
    await waitForScene(page, 'path');
    const state = await hookState(page);
    expect(state.totalStars?.count).toBe(3);
    expect(state.save?.characters.jonas?.stars['jonas-01']).toBe(3);
  });

  test('Zurück-Schaltfläche des Ergebnisses führt zum Pfad', async ({ page }) => {
    await goToPreview(page);
    await openPath(page);
    await playPlaceholder(page, 3);
    await tapTarget(page, 'back');
    await waitForScene(page, 'path');
    expect((await hookState(page)).totalStars?.count).toBe(3);
  });

  test('Neuladen im Spiel: Stufenwahl; das erste Zurück verlässt das Spiel', async ({ page }) => {
    await goToPreview(page);
    await openPath(page);
    await openOverlay(page, 'jonas-01');
    await tapTarget(page, 'placeholder:try');
    await waitForPhase(page, 'playing');
    await page.reload();
    await waitForScene(page, 'start');
    const state = await historyState(page);
    expect(state === null || typeof state !== 'object' || !('vq' in state)).toBe(true);
    await page.goBack();
    await expect(page).toHaveURL(/^data:/);
  });

  test('Doppeltes Tippen auf Weiter: der Pfad erscheint, nicht die Stufenwahl', async ({ page }) => {
    await goToPreview(page);
    await openPath(page);
    await playPlaceholder(page, 3);
    await waitForPhase(page, 'result');
    const target = (await hookState(page)).targets?.find((t) => t.id === 'result:continue');
    if (target === undefined) throw new Error('Weiter fehlt');
    await rapidTaps(page, await toPage(page, target.x + target.width / 2, target.y + target.height / 2), 2);
    await waitForScene(page, 'path');
    await page.waitForTimeout(600);
    expect((await hookState(page)).scene).toBe('path');
    expect(await historyState(page)).toMatchObject({ vq: 1, view: 'path', depth: 1 });
  });

  test('Vorwärts zu einem Spiel: neues Spiel, nie das alte Ergebnis', async ({ page }) => {
    await goToPreview(page);
    await openPath(page);
    await playPlaceholder(page, 3);
    await page.goBack();
    await waitForScene(page, 'path');
    await page.goForward();
    await waitForScene(page, 'play');
    await waitForPhase(page, 'playing');
    const state = await hookState(page);
    expect(state.play).toMatchObject({ phase: 'playing', placeholder: true, stationId: 'jonas-01' });
    expect(state.result ?? null).toBeNull();
    expect(state.card ?? null).toBeNull();
  });

  test('Gespeicherter Spielstand bleibt unberührt, auch mit Karten', async ({ page }) => {
    await seedSave(
      page,
      { jonas: { lifeValues: { relationships: 50, budget: 50, serenity: 50 }, stars: { 'jonas-01': 3 } } },
      './',
      ['vegan-label'],
    );
    const keysBefore = await page.evaluate(() => Object.keys(window.localStorage).sort());
    const rawBefore = await page.evaluate((key) => window.localStorage.getItem(key), SAVE_KEY);

    await page.goto(PREVIEW);
    await waitForScene(page, 'start');
    await openPath(page);
    await playPlaceholder(page, 0);
    await continueAfterCards(page);
    await continueToPath(page);
    await tapTarget(page, 'lexicon:open');
    await waitForScene(page, 'lexicon');
    expect((await hookState(page)).lexicon?.total).toBe(CARDS.length);

    expect(await page.evaluate(() => Object.keys(window.localStorage).sort())).toEqual(keysBefore);
    expect(await page.evaluate((key) => window.localStorage.getItem(key), SAVE_KEY)).toBe(rawBefore);
  });
});

test.describe('Nicht ohne Vorschau', () => {
  test('nirgends ein Platzhalter-Zugang: Stufenwahl, Pfad, Quiz-Station und Lexikon', async ({ page }) => {
    // Alle Stationen starten ohne Vorschau direkt ihr Spiel; ein Overlay gibt es nicht mehr
    await seedSave(page, { jonas: { lifeValues: { relationships: 50, budget: 50, serenity: 50 }, stars: { 'jonas-01': 1, 'jonas-02': 1, 'jonas-03': 1, 'jonas-04': 1 } } });
    const noPlaceholder = async (): Promise<void> => {
      const state = await hookState(page);
      expect(state.targets?.some((target) => target.id.startsWith('placeholder'))).toBe(false);
      expect(state.texts?.some((text) => text.includes('RAHMEN AUSPROBIEREN') || text.includes('Platzhalter'))).toBe(false);
    };
    await noPlaceholder();
    await openPath(page);
    await noPlaceholder();
    await tapTarget(page, 'station:jonas-05');
    await waitForScene(page, 'play');
    await waitForQuiz(page, { phase: 'intro' });
    await noPlaceholder();
    await tapTarget(page, 'back');
    await waitForScene(page, 'path');
    await tapTarget(page, 'lexicon:open');
    await waitForScene(page, 'lexicon');
    await noPlaceholder();
  });

  test('Verlaufseintrag des Platzhalters ohne Vorschau führt zum Pfad und startet nichts', async ({ page }) => {
    await page.goto('./');
    await openPath(page);
    // Ein Eintrag wie nach „Rahmen ausprobieren“, nur ohne vorschau in der Adresse
    await page.evaluate(() =>
      window.history.pushState(
        { vq: 1, view: 'play', characterId: 'jonas', stationId: 'jonas-01', placeholder: true, depth: 2 },
        '',
      ),
    );
    await page.goBack();
    await page.waitForFunction(() => window.__VQUEST__?.nav?.view === 'path');
    await page.goForward();
    await page.waitForTimeout(600);
    const state = await hookState(page);
    expect(state.scene).toBe('path');
    expect(state.nav?.view).toBe('path');
    expect(state.play ?? null).toBeNull();
    expect(state.save?.seenCards).toEqual([]);
  });

  test('Normale Adresse: Station 5 startet das Quiz, „Kommt bald!“ erscheint nicht', async ({ page }) => {
    await seedSave(page, { jonas: { lifeValues: { relationships: 50, budget: 50, serenity: 50 }, stars: { 'jonas-01': 1, 'jonas-02': 1, 'jonas-03': 1, 'jonas-04': 1 } } });
    await openPath(page);
    await tapTarget(page, 'station:jonas-05');
    await waitForScene(page, 'play');
    await waitForQuiz(page, { phase: 'intro' });
    const state = await hookState(page);
    expect(state.overlay ?? null).toBeNull();
    expect(state.texts).not.toContain('Kommt bald!');
  });
});
