import { expect, test, type Page } from '@playwright/test';
import {
  collectErrors,
  expectLayoutOk,
  hookState,
  openOverlay,
  openPath,
  SAVE_KEY,
  seedSave,
  station,
  hiddenOf,
  tapChip,
  tapTarget,
  waitForHiddenPhase,
  waitForDialogue,
  waitForPuzzle,
  waitForQuiz,
  waitForReactionPhase,
  waitForScene,
  waitOverlayClosed,
} from './helpers';

const PREVIEW = './?vorschau';
const FIELD = { x: 0, y: 0, width: 720, height: 1280 };

let errors: string[] = [];

test.beforeEach(({ page }) => {
  errors = collectErrors(page);
});

test.afterEach(() => {
  expect(errors, 'Konsolenfehler oder fehlende Sprachschlüssel').toEqual([]);
});

/** Verbucht in der Vorschau per echtem Tipp ein Ergebnis an einer offenen Station. */
async function bookPreview(page: Page, stationId: string, stars: number): Promise<void> {
  await openOverlay(page, stationId);
  await tapTarget(page, `preview:${stars}`);
  await waitOverlayClosed(page);
}

async function lifeValues(page: Page): Promise<number[]> {
  return ((await hookState(page)).lifeValues ?? []).map((v) => v.value);
}

async function openPreviewPath(page: Page): Promise<void> {
  await page.goto(PREVIEW);
  await openPath(page);
}

test('Normale Adresse: kein Vorschau-Abzeichen und keine Vorschau-Knöpfe', async ({ page }) => {
  // Je 1 Stern an Station 1 bis 4, damit Station 5 offen ist (alle Stationen starten ohne Vorschau direkt ihr Spiel)
  await seedSave(page, { jonas: { lifeValues: { relationships: 50, budget: 50, serenity: 50 }, stars: { 'jonas-01': 1, 'jonas-02': 1, 'jonas-03': 1, 'jonas-04': 1 } } });
  let state = await hookState(page);
  expect(state.preview).toBe(false);
  expect(state.texts).not.toContain('Vorschau');
  await openPath(page);
  expect((await hookState(page)).texts).not.toContain('Vorschau');
  await tapTarget(page, 'station:jonas-05');
  await waitForScene(page, 'play');
  state = await waitForQuiz(page, { phase: 'intro' });
  expect(state.overlay ?? null).toBeNull();
  expect(state.targets?.some((t) => t.id.startsWith('preview:'))).toBe(false);
  expect(state.texts?.some((t) => t.startsWith('Vorschau'))).toBe(false);
});

test('Vorschau-Adresse: Abzeichen auf Stufenwahl und Pfad, Knöpfe 0 bis 3 im Overlay', async ({ page }) => {
  await page.goto(PREVIEW);
  await waitForScene(page, 'start');
  expect((await hookState(page)).preview).toBe(true);
  expect((await hookState(page)).texts).toContain('Vorschau');
  await openPath(page);
  expect((await hookState(page)).texts).toContain('Vorschau');
  await openOverlay(page, 'jonas-01');
  expect((await hookState(page)).overlay?.previewButtons).toEqual([0, 1, 2, 3]);
});

test('Gespeicherter Spielstand bleibt unberührt', async ({ page }) => {
  await seedSave(page, { jonas: { lifeValues: { relationships: 50, budget: 50, serenity: 50 }, stars: { 'jonas-01': 3 } } });
  const keysBefore = await page.evaluate(() => Object.keys(window.localStorage).sort());
  const rawBefore = await page.evaluate((key) => window.localStorage.getItem(key), SAVE_KEY);

  await openPreviewPath(page);
  expect(station(await hookState(page), 'jonas-01').stars).toBe(0);
  await bookPreview(page, 'jonas-01', 1);
  expect(station(await hookState(page), 'jonas-01').stars).toBe(1);
  expect(await page.evaluate((key) => window.localStorage.getItem(key), SAVE_KEY)).toBe(rawBefore);
  expect(await page.evaluate(() => Object.keys(window.localStorage).sort())).toEqual(keysBefore);

  await page.goto('./');
  await openPath(page);
  expect(station(await hookState(page), 'jonas-01').stars).toBe(3);
});

test('Neuladen in der Vorschau beginnt mit neuem Spielstand', async ({ page }) => {
  await openPreviewPath(page);
  await bookPreview(page, 'jonas-01', 2);
  expect(station(await hookState(page), 'jonas-02').state).toBe('open');
  await page.reload();
  await openPath(page);
  const state = await hookState(page);
  expect(state.stations?.map((s) => [s.state, s.stars])).toEqual([
    ['open', 0],
    ['locked', null],
    ['locked', null],
    ['locked', null],
    ['locked', null],
  ]);
});

test('Freischalten mit 1 Stern', async ({ page }) => {
  await openPreviewPath(page);
  await bookPreview(page, 'jonas-01', 1);
  const state = await hookState(page);
  expect(state.overlay ?? null).toBeNull();
  expect(station(state, 'jonas-01').stars).toBe(1);
  expect(station(state, 'jonas-02')).toMatchObject({ state: 'open', next: true });
  expect(station(state, 'jonas-03').state).toBe('locked');
  expect(state.totalStars).toEqual({ count: 1, max: 15 });
  expect(state.texts).toContain('★ 1 / 15');
  // Die Abkürzung startet kein Spiel
  expect(state.scene).toBe('path');
  expect(state.play ?? null).toBeNull();
});

test('Nicht bestanden: Station 2 bleibt gesperrt, Station 1 bleibt hervorgehoben', async ({ page }) => {
  await openPreviewPath(page);
  await bookPreview(page, 'jonas-01', 0);
  const state = await hookState(page);
  expect(station(state, 'jonas-02').state).toBe('locked');
  expect(station(state, 'jonas-01').next).toBe(true);
});

test('Bestes Ergebnis bleibt', async ({ page }) => {
  await openPreviewPath(page);
  await bookPreview(page, 'jonas-01', 3);
  await bookPreview(page, 'jonas-01', 1);
  expect(station(await hookState(page), 'jonas-01').stars).toBe(3);
});

test('3 Sterne im Wocheneinkauf: Leiste ändert sich ohne Neuladen auf 50/60/60', async ({ page }) => {
  await openPreviewPath(page);
  await page.evaluate(() => {
    (window as unknown as { ohneNeuladen: boolean }).ohneNeuladen = true;
  });
  expect(await lifeValues(page)).toEqual([50, 50, 50]);
  await bookPreview(page, 'jonas-01', 3);
  expect(await lifeValues(page)).toEqual([50, 60, 60]);
  expect(await page.evaluate(() => (window as unknown as { ohneNeuladen?: boolean }).ohneNeuladen)).toBe(true);
});

test('0 Sterne im Wocheneinkauf: 50/45/45', async ({ page }) => {
  await openPreviewPath(page);
  await bookPreview(page, 'jonas-01', 0);
  expect(await lifeValues(page)).toEqual([50, 45, 45]);
});

test('Quiz-Station: 3 Sterne ändern keine Lebenswerte', async ({ page }) => {
  await openPreviewPath(page);
  for (const id of ['jonas-01', 'jonas-02', 'jonas-03', 'jonas-04']) await bookPreview(page, id, 1);
  const before = await lifeValues(page);
  expect(station(await hookState(page), 'jonas-05').state).toBe('open');
  await bookPreview(page, 'jonas-05', 3);
  expect(station(await hookState(page), 'jonas-05').stars).toBe(3);
  expect(await lifeValues(page)).toEqual(before);
});

test('Layout im Vorschau-Modus: Stufenwahl, Pfad und Overlay mit Vorschau-Bereich', async ({ page }) => {
  await page.goto(PREVIEW);
  await waitForScene(page, 'start');
  await expectLayoutOk(page);
  let state = await hookState(page);
  for (const [id, rect] of Object.entries(state.containers ?? {})) {
    if (!id.startsWith('character:')) continue;
    expect(rect.y, id).toBeGreaterThanOrEqual(48);
    expect(rect.y + rect.height, id).toBeLessThanOrEqual(FIELD.height);
  }

  await openPath(page);
  await expectLayoutOk(page);
  state = await hookState(page);
  for (const [id, rect] of Object.entries(state.containers ?? {})) {
    if (!id.startsWith('station:')) continue;
    expect(rect.y, id).toBeGreaterThanOrEqual(48);
    expect(rect.x + rect.width, id).toBeLessThanOrEqual(FIELD.width);
    expect(rect.y + rect.height, id).toBeLessThanOrEqual(FIELD.height);
  }

  await openOverlay(page, 'jonas-01');
  await expectLayoutOk(page);
  state = await hookState(page);
  expect(state.containers?.['overlay:preview']).toBeDefined();
  expect((state.textInfo ?? []).some((info) => info.container === 'overlay:preview')).toBe(true);
});

test.describe('Wocheneinkauf in der Vorschau', () => {
  test('Overlay von Station 1: „Bereit?“, Titel, „Spiel starten“, Knöpfe 0 bis 3 und „Rahmen ausprobieren“', async ({ page }) => {
    await openPreviewPath(page);
    await openOverlay(page, 'jonas-01');
    const state = await hookState(page);
    const overlay = (state.textInfo ?? []).filter((i) => i.container === 'overlay').map((i) => i.text);
    expect(overlay).toEqual(expect.arrayContaining(['Bereit?', 'Der große Wocheneinkauf', 'Spiel starten']));
    expect(state.texts).not.toContain('Kommt bald!');
    expect(state.texts).not.toContain('Dieses Minispiel ist noch im Ofen. Bald kannst du hier loslegen!');
    expect(state.overlay?.previewButtons).toEqual([0, 1, 2, 3]);
    const ids = (state.targets ?? []).map((t) => t.id);
    expect(ids).toEqual(expect.arrayContaining(['overlay:play', 'placeholder:try', 'preview:0', 'preview:3']));
  });

  test('Spiel starten und zurück: Einführung mit Vorschau-Abzeichen, Zurück führt zum Pfad, nicht zum Overlay', async ({ page }) => {
    await openPreviewPath(page);
    await openOverlay(page, 'jonas-01');
    await tapTarget(page, 'overlay:play');
    await waitForScene(page, 'play');
    await waitForReactionPhase(page, 'intro');
    const state = await hookState(page);
    expect(state.texts).toEqual(expect.arrayContaining(['Vorschau', 'Los geht’s!']));
    expect(state.play).toMatchObject({ stationId: 'jonas-01', placeholder: false });
    await page.goBack();
    await waitForScene(page, 'path');
    expect((await hookState(page)).overlay ?? null).toBeNull();
  });

  test('Zurück aus dem echten Spiel in der Vorschau: ein Zurück → Pfad, ein zweites → Stufenwahl', async ({ page }) => {
    await openPreviewPath(page);
    await openOverlay(page, 'jonas-01');
    await tapTarget(page, 'overlay:play');
    await waitForScene(page, 'play');
    await waitForReactionPhase(page, 'intro');
    await tapTarget(page, 'reaction:start');
    await waitForReactionPhase(page, 'running');
    await page.goBack();
    await waitForScene(page, 'path');
    const state = await hookState(page);
    expect(state.overlay ?? null).toBeNull();
    expect(state.totalStars?.count).toBe(0);
    await page.goBack();
    await waitForScene(page, 'start');
  });

  test('Ohne Vorschau: Station 5 startet das Quiz ohne Overlay und ohne „Rahmen ausprobieren“, Station 1, 2 und 4 ebenso', async ({ page }) => {
    await seedSave(page, { jonas: { lifeValues: { relationships: 50, budget: 50, serenity: 50 }, stars: { 'jonas-01': 1, 'jonas-02': 1, 'jonas-03': 1, 'jonas-04': 1 } } });
    await openPath(page);
    await tapTarget(page, 'station:jonas-05');
    await waitForScene(page, 'play');
    let state = await waitForQuiz(page, { phase: 'intro' });
    expect(state.overlay ?? null).toBeNull();
    expect(state.targets?.some((t) => t.id === 'overlay:play' || t.id === 'placeholder:try')).toBe(false);
    expect(state.texts).not.toContain('Bereit?');
    expect(state.texts).not.toContain('Rahmen ausprobieren');
    await tapTarget(page, 'back');
    await waitForScene(page, 'path');
    await tapTarget(page, 'station:jonas-01');
    await waitForScene(page, 'play');
    await waitForReactionPhase(page, 'intro');
    state = await hookState(page);
    expect(state.overlay ?? null).toBeNull();
    expect(state.texts).not.toContain('Bereit?');
    await tapTarget(page, 'back');
    await waitForScene(page, 'path');
    await tapTarget(page, 'station:jonas-02');
    await waitForScene(page, 'play');
    await waitForHiddenPhase(page, 'intro');
    state = await hookState(page);
    expect(state.overlay ?? null).toBeNull();
    expect(state.texts).not.toContain('Bereit?');
    expect(state.texts).not.toContain('Rahmen ausprobieren');
    await tapTarget(page, 'back');
    await waitForScene(page, 'path');
    await tapTarget(page, 'station:jonas-04');
    await waitForScene(page, 'play');
    await waitForDialogue(page, { phase: 'intro' });
    state = await hookState(page);
    expect(state.overlay ?? null).toBeNull();
    expect(state.texts).not.toContain('Bereit?');
    expect(state.texts).not.toContain('Rahmen ausprobieren');
  });
});

test.describe('Kleingedrucktes in der Vorschau', () => {
  test('1 Stern an Station 1 → Station 2 „Bereit?“ ohne „Kommt bald!“ → „Spiel starten“ → Einführung mit Abzeichen; Tipp auf die Mitte eines Feldes trifft genau dieses', async ({ page }) => {
    test.setTimeout(60_000);
    await openPreviewPath(page);
    await bookPreview(page, 'jonas-01', 1);
    await openOverlay(page, 'jonas-02');
    let state = await hookState(page);
    const overlay = (state.textInfo ?? []).filter((i) => i.container === 'overlay').map((i) => i.text);
    expect(overlay).toEqual(expect.arrayContaining(['Bereit?', 'Das Kleingedruckte', 'Spiel starten']));
    expect(overlay.some((t) => t.includes('Such- & Wimmelbild'))).toBe(true);
    expect(overlay.some((t) => t.includes('Gelassenheit'))).toBe(true);
    expect(state.texts).not.toContain('Kommt bald!');
    expect(state.overlay?.previewButtons).toEqual([0, 1, 2, 3]);
    expect((state.targets ?? []).map((t) => t.id)).toEqual(expect.arrayContaining(['overlay:play', 'placeholder:try', 'preview:0', 'preview:3']));
    await tapTarget(page, 'overlay:play');
    await waitForScene(page, 'play');
    await waitForHiddenPhase(page, 'intro');
    state = await hookState(page);
    expect(state.texts).toEqual(expect.arrayContaining(['Vorschau', 'Das Kleingedruckte', 'Los geht’s!']));
    expect(state.play).toMatchObject({ stationId: 'jonas-02', placeholder: false });
    await tapTarget(page, 'hidden:start');
    const running = await waitForHiddenPhase(page, 'running');
    // Feld in der zweiten Spalte, zweite Reihe (oder das letzte), per echtem Tipp auf seine Mitte
    const chip = running.chips[3] ?? running.chips[running.chips.length - 1];
    if (chip === undefined) throw new Error('keine Felder');
    const after = hiddenOf(await tapChip(page, chip.index));
    expect(after?.chips.filter((c) => c.state !== 'open').map((c) => c.index)).toEqual([chip.index]);
    expect((after?.found ?? 0) + (after?.mistakes ?? 0)).toBe(1);
  });
});

test.describe('Kuchen ohne Ei in der Vorschau', () => {
  test('1 Stern an Station 1 und 2 → Station 3 „Bereit?“ → „Spiel starten“ → Einführung des Backspiels mit Abzeichen', async ({ page }) => {
    test.setTimeout(60_000);
    await openPreviewPath(page);
    await bookPreview(page, 'jonas-01', 1);
    await bookPreview(page, 'jonas-02', 1);
    await openOverlay(page, 'jonas-03');
    let state = await hookState(page);
    const overlay = (state.textInfo ?? []).filter((i) => i.container === 'overlay').map((i) => i.text);
    expect(overlay).toEqual(expect.arrayContaining(['Bereit?', 'Kuchen ohne Ei', 'Spiel starten']));
    expect(overlay.some((t) => t.includes('Puzzle & Kombinieren'))).toBe(true);
    expect(state.texts).not.toContain('Kommt bald!');
    expect((state.targets ?? []).map((t) => t.id)).toEqual(expect.arrayContaining(['overlay:play', 'placeholder:try', 'preview:0', 'preview:3']));
    await tapTarget(page, 'overlay:play');
    await waitForScene(page, 'play');
    state = await waitForPuzzle(page, { phase: 'intro' });
    expect(state.texts).toEqual(expect.arrayContaining(['Vorschau', 'Kuchen ohne Ei', 'Los geht’s!']));
    expect(state.play).toMatchObject({ stationId: 'jonas-03', placeholder: false });
  });
});

test.describe('Sonntagsessen in der Vorschau', () => {
  test('1 Stern an Station 1 bis 3 → Station 4 „Bereit?“ → „Spiel starten“ → Einführung des Dialog-Duells mit Abzeichen', async ({ page }) => {
    test.setTimeout(60_000);
    await openPreviewPath(page);
    for (const id of ['jonas-01', 'jonas-02', 'jonas-03']) await bookPreview(page, id, 1);
    await openOverlay(page, 'jonas-04');
    let state = await hookState(page);
    const overlay = (state.textInfo ?? []).filter((i) => i.container === 'overlay').map((i) => i.text);
    expect(overlay).toEqual(expect.arrayContaining(['Bereit?', 'Sonntagsessen bei Mias Eltern', 'Spiel starten']));
    expect(overlay.some((t) => t.includes('Dialog-Duell'))).toBe(true);
    expect(state.texts).not.toContain('Kommt bald!');
    expect((state.targets ?? []).map((t) => t.id)).toEqual(expect.arrayContaining(['overlay:play', 'placeholder:try', 'preview:0', 'preview:3']));
    await tapTarget(page, 'overlay:play');
    await waitForScene(page, 'play');
    state = await waitForDialogue(page, { phase: 'intro' });
    expect(state.texts).toEqual(expect.arrayContaining(['Vorschau', 'Sonntagsessen bei Mias Eltern', 'Los geht’s!']));
    expect(state.play).toMatchObject({ stationId: 'jonas-04', placeholder: false });
  });
});

test.describe('Quiz-Station in der Vorschau', () => {
  test('1 Stern an Station 1 bis 4 → Station 5 „Bereit?“ → „Spiel starten“ → Einführung des Quiz mit Abzeichen', async ({ page }) => {
    test.setTimeout(60_000);
    await openPreviewPath(page);
    for (const id of ['jonas-01', 'jonas-02', 'jonas-03', 'jonas-04']) await bookPreview(page, id, 1);
    await openOverlay(page, 'jonas-05');
    let state = await hookState(page);
    const overlay = (state.textInfo ?? []).filter((i) => i.container === 'overlay').map((i) => i.text);
    expect(overlay).toEqual(expect.arrayContaining(['Bereit?', 'Die erste Woche', 'Spiel starten']));
    expect(overlay.some((t) => t.includes('Quiz'))).toBe(true);
    expect(state.texts).not.toContain('Kommt bald!');
    expect((state.targets ?? []).map((t) => t.id)).toEqual(expect.arrayContaining(['overlay:play', 'placeholder:try', 'preview:0', 'preview:3']));
    await tapTarget(page, 'overlay:play');
    await waitForScene(page, 'play');
    state = await waitForQuiz(page, { phase: 'intro' });
    expect(state.texts).toEqual(expect.arrayContaining(['Vorschau', 'Die erste Woche', 'Los geht’s!']));
    expect(state.play).toMatchObject({ stationId: 'jonas-05', placeholder: false });
  });
});
