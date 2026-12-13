import { expect, test, type Page } from '@playwright/test';
import de from '../../locales/de.json' with { type: 'json' };
import type { AudioPlaybackStatus, AudioSnapshot } from '../../src/audio/audioService';
import {
  answerQuiz,
  collectErrors,
  continueAfterCards,
  hookState,
  openPreviewPathWithStation5,
  playPlaceholder,
  quizNext,
  reactionState,
  seedSave,
  startDialogue,
  startQuiz,
  startReaction,
  tapDialogueAnswer,
  tapProduct,
  tapTarget,
  waitForScene,
} from './helpers';

const MOBILE = 'mobil-hochkant';
const TOGGLE = 'audio:toggle';
const AUDIO_KEY = 'vquest.audio';

type HookAudio = AudioSnapshot & AudioPlaybackStatus & { label: string };

async function audioOf(page: Page): Promise<HookAudio> {
  const audio = (await hookState(page)).audio;
  if (audio === undefined) throw new Error('Kein Ton-Zustand im Hook');
  return audio as HookAudio;
}

/** Wartet, bis der Audio-Kontext läuft und der Loop tatsächlich spielt; liefert diesen Schnappschuss. */
async function waitForAudiblePlayback(page: Page, loop: string): Promise<HookAudio> {
  const handle = await page.waitForFunction(
    (name) => {
      const audio = window.__VQUEST__?.audio;
      return audio?.contextState === 'running' && audio.loopPlaying && audio.loop === name ? JSON.stringify(audio) : false;
    },
    loop,
    { timeout: 10_000 },
  );
  return JSON.parse(String(await handle.jsonValue())) as HookAudio;
}

const DIAGNOSE = '#audio-diagnose';
const diagnosePrefix = de.audio.diagnose.line.split('{{')[0] ?? '';

async function waitForEffects(page: Page, effect: keyof AudioSnapshot['effects'], count: number): Promise<void> {
  await page.waitForFunction(([name, n]) => window.__VQUEST__?.audio?.effects[name] === n, [effect, count] as const);
}

async function waitForShelfItem(page: Page, vegan: boolean): Promise<string> {
  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    const game = await reactionState(page);
    const item = game.items.find((entry) => entry.state === 'shelf' && entry.vegan === vegan && entry.x >= 10 && entry.x + entry.width <= 680);
    if (item !== undefined) return item.key;
    await page.waitForTimeout(50);
  }
  throw new Error('Kein passendes Produkt sichtbar');
}

async function tapShelfItem(page: Page, vegan: boolean): Promise<void> {
  for (let i = 0; i < 6; i++) {
    if (await tapProduct(page, await waitForShelfItem(page, vegan))) return;
  }
  throw new Error('Kein Tipp hat gewirkt');
}

test.describe('Ton', () => {
  test('Schalter: Zustand im Hook, Beschriftung aus de.json, Neuladen behält „Ton aus“', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto('./');
    await waitForScene(page, 'start');
    expect((await audioOf(page)).muted).toBe(false);
    expect((await audioOf(page)).label).toBe(de.audio.on);

    await tapTarget(page, TOGGLE);
    await page.waitForFunction(() => window.__VQUEST__?.audio?.muted === true);
    expect((await audioOf(page)).label).toBe(de.audio.off);
    expect((await hookState(page)).texts).toContain(de.audio.off.toLocaleUpperCase('de'));
    expect(await page.evaluate((key) => window.localStorage.getItem(key), AUDIO_KEY)).toBe('{"muted":true}');
    // Der Schalter selbst klingt nicht
    expect((await audioOf(page)).effects.tap).toBe(0);

    await page.reload();
    await waitForScene(page, 'start');
    expect((await audioOf(page)).muted).toBe(true);
    expect((await hookState(page)).texts).toContain(de.audio.off.toLocaleUpperCase('de'));
    // Auch nach dem ersten Tipp bleibt es still: nichts wird ausgelöst
    await tapTarget(page, 'character:tom');
    const audio = await audioOf(page);
    expect(audio.effects).toEqual({ hit: 0, miss: 0, star: 0, tap: 0 });
    expect(errors).toEqual([]);
  });

  test('Schalter funktioniert ohne beschreibbaren Speicher, ohne Fehlermeldung', async ({ page }) => {
    const errors = collectErrors(page);
    await page.addInitScript(() => {
      Storage.prototype.setItem = () => {
        throw new Error('Speicher gesperrt');
      };
    });
    await page.goto('./');
    await waitForScene(page, 'start');
    await tapTarget(page, TOGGLE);
    await page.waitForFunction(() => window.__VQUEST__?.audio?.muted === true);
    await tapTarget(page, TOGGLE);
    await page.waitForFunction(() => window.__VQUEST__?.audio?.muted === false);
    expect(errors).toEqual([]);
  });

  test('Level 1: nach dem ersten Tipp läuft der Audio-Kontext und der Loop spielt wirklich', async ({ page }) => {
    const errors = collectErrors(page);
    await startReaction(page, { seed: 7, start: false });
    const audio = await waitForAudiblePlayback(page, 'shopping');
    // Ein abspielbares Format ist gewählt und alle Sounds sind geladen, keiner übersprungen
    expect(['m4a', 'ogg']).toContain(audio.format);
    expect(audio.soundsLoaded).toBe(audio.soundsTotal);
    expect(audio.soundsTotal).toBe(7);
    // Verlassen: der Loop endet auch tatsächlich
    await tapTarget(page, 'back');
    await waitForScene(page, 'path');
    await page.waitForFunction(() => window.__VQUEST__?.audio?.loop === null && window.__VQUEST__.audio.loopPlaying === false);
    expect(errors).toEqual([]);
  });

  test('Ton-Diagnose: Zeile nur mit ?tondiagnose, Texte aus de.json, folgt dem Zustand', async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto('./');
    await waitForScene(page, 'start');
    await expect(page.locator(DIAGNOSE)).toHaveCount(0);

    await page.goto('./?tondiagnose');
    await waitForScene(page, 'start');
    const line = page.locator(DIAGNOSE);
    await expect(line).toBeVisible();
    await expect(line).toContainText(diagnosePrefix);
    // Die Zeile nimmt keine Eingaben an: der Tipp auf die Karte wirkt
    await tapTarget(page, 'character:jonas');
    await waitForScene(page, 'path');
    await tapTarget(page, 'station:jonas-01');
    await waitForScene(page, 'play');
    await waitForAudiblePlayback(page, 'shopping');
    await expect(line).toContainText(de.audio.diagnose.state.running);
    await expect(line).toContainText(de.audio.diagnose.loopPlaying);
    await expect(line).toContainText('7/7');
    expect(errors).toEqual([]);
  });

  test('Level 1: Loop Einkaufen, tap je Tipp, hit und miss je Rückmeldung, Loop endet nach dem Verlassen', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== MOBILE, 'Spielläufe nur im Touch-Projekt');
    const errors = collectErrors(page);
    await startReaction(page, { seed: 7 });
    expect((await audioOf(page)).loop).toBe('shopping');
    // „Los geht’s“ und der Weg dorthin: je ein Tipp auf eine Schaltfläche, nie einer auf den Schalter
    const taps = (await audioOf(page)).effects.tap;
    expect(taps).toBeGreaterThanOrEqual(2);

    await tapShelfItem(page, true);
    await waitForEffects(page, 'hit', 1);
    await tapShelfItem(page, false);
    await waitForEffects(page, 'miss', 1);
    const audio = await audioOf(page);
    expect(audio.effects.hit).toBe(1);
    expect(audio.effects.miss).toBe(1);
    expect(audio.effects.tap).toBe(taps);

    // Zurück: der Loop endet sofort
    await tapTarget(page, 'back');
    await waitForScene(page, 'path');
    await page.waitForFunction(() => window.__VQUEST__?.audio?.loop === null, null);
    expect(errors).toEqual([]);
  });

  test('Level 2 startet seinen Loop nach dem Verlassen von Level 1 neu', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== MOBILE, 'Spielläufe nur im Touch-Projekt');
    await seedSave(page, { jonas: { lifeValues: { relationships: 50, budget: 50, serenity: 50 }, stars: { 'jonas-01': 1 } } }, './?seed=7');
    await tapTarget(page, 'character:jonas');
    await waitForScene(page, 'path');
    await tapTarget(page, 'station:jonas-01');
    await waitForScene(page, 'play');
    expect((await audioOf(page)).loop).toBe('shopping');
    await tapTarget(page, 'back');
    await waitForScene(page, 'path');
    expect((await audioOf(page)).loop).toBeNull();
    await tapTarget(page, 'station:jonas-02');
    await waitForScene(page, 'play');
    expect((await audioOf(page)).loop).toBe('shopping');
  });

  test('Dialog-Level: Loop Soziales und je Antwort genau eine Rückmeldung', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== MOBILE, 'Spielläufe nur im Touch-Projekt');
    await startDialogue(page, { seed: 7, start: true });
    expect((await audioOf(page)).loop).toBe('social');
    const before = (await audioOf(page)).effects;
    await tapDialogueAnswer(page, 20);
    await waitForEffects(page, 'hit', before.hit + 1);
    expect((await audioOf(page)).effects.miss).toBe(before.miss);
  });

  test('Quiz-Station: kein Loop, je Antwort genau eine Rückmeldung', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== MOBILE, 'Spielläufe nur im Touch-Projekt');
    await startQuiz(page, { seed: 7, start: true });
    expect((await audioOf(page)).loop).toBeNull();
    await answerQuiz(page, true);
    await waitForEffects(page, 'hit', 1);
    await quizNext(page);
    await answerQuiz(page, false);
    await waitForEffects(page, 'miss', 1);
    const audio = await audioOf(page);
    expect(audio.effects.hit).toBe(1);
    expect(audio.loop).toBeNull();
  });

  test('Ergebnis: ein star je vergebenem Stern, bei 0 Sternen keiner', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== MOBILE, 'Spielläufe nur im Touch-Projekt');
    // Zwei Spielläufe mit Einstempeln; auf ausgelasteten Rechnern ohne Grafikkarte über 30 s
    test.setTimeout(60_000);
    await page.goto('./?vorschau');
    await waitForScene(page, 'start');
    await tapTarget(page, 'character:jonas');
    await waitForScene(page, 'path');
    await playPlaceholder(page, 3);
    await continueAfterCards(page);
    await waitForEffects(page, 'star', 3);
    await page.waitForTimeout(1_500);
    expect((await audioOf(page)).effects.star).toBe(3);

    await page.goto('./?vorschau');
    await openPreviewPathWithStation5(page);
    await playPlaceholder(page, 0, 'jonas-02');
    await page.waitForFunction(() => window.__VQUEST__?.play?.phase === 'result' || window.__VQUEST__?.play?.phase === 'card');
    await continueAfterCards(page);
    await page.waitForTimeout(1_500);
    expect((await audioOf(page)).effects.star).toBe(0);
  });
});
