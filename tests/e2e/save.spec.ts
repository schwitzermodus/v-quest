import { expect, test, type Page } from '@playwright/test';
import de from '../../locales/de.json' with { type: 'json' };

const SAVE_KEY = 'vquest.save';
const NEW_SAVE = { characters: {}, seenCards: [] };

/** Sammelt Konsolenfehler und Seitenfehler ab dem Aufruf. */
function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));
  return errors;
}

async function expectStartScene(page: Page): Promise<void> {
  await page.waitForFunction(() => window.__VQUEST__?.scene === 'start', null, { timeout: 5_000 });
  const state = await page.evaluate(() => window.__VQUEST__);
  expect(state?.texts).toEqual(expect.arrayContaining([de.start.title, de.start.subtitle, de.stageSelect.prompt]));
  expect(state?.texts).toEqual(expect.arrayContaining(Object.values(de.characters).map((c) => c.name)));
  await expect(page.locator('canvas')).toBeVisible();
}

async function writeSaveAndReload(page: Page, raw: string): Promise<void> {
  await page.goto('./');
  await expectStartScene(page);
  await page.evaluate(([key, value]) => window.localStorage.setItem(key, value), [SAVE_KEY, raw] as const);
  await page.reload();
}

test('Spielstand überlebt Neuladen', { tag: '@smoke' }, async ({ page }) => {
  const errors = collectErrors(page);
  const jonas = {
    lifeValues: { relationships: 50, budget: 45, serenity: 50 },
    stars: { 'jonas-01': 3 },
  };

  await writeSaveAndReload(page, JSON.stringify({ version: 1, characters: { jonas } }));

  await expectStartScene(page);
  const save = await page.evaluate(() => window.__VQUEST__?.save);
  expect(save).toEqual({ characters: { jonas }, seenCards: [] });
  expect(errors, 'Konsolenfehler').toEqual([]);
});

test('Unlesbarer Spielstand: Startszene und neuer Spielstand ohne Konsolenfehler', async ({ page }) => {
  const errors = collectErrors(page);

  await writeSaveAndReload(page, '{kaputt');

  await expectStartScene(page);
  expect(await page.evaluate(() => window.__VQUEST__?.save)).toEqual(NEW_SAVE);
  expect(errors, 'Konsolenfehler').toEqual([]);
});

test('Gesperrter Speicher: Startszene und neuer Spielstand ohne Konsolenfehler', async ({ page }) => {
  const errors = collectErrors(page);
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() {
        throw new DOMException('Zugriff verweigert', 'SecurityError');
      },
    });
  });

  await page.goto('./');

  await expectStartScene(page);
  expect(await page.evaluate(() => window.__VQUEST__?.save)).toEqual(NEW_SAVE);
  // Absicherung, dass der Test den Getter wirklich sperrt
  expect(
    await page.evaluate(() => {
      try {
        void window.localStorage;
        return 'erreichbar';
      } catch (error) {
        return error instanceof DOMException ? error.name : 'anderer Fehler';
      }
    }),
  ).toBe('SecurityError');
  expect(errors, 'Konsolenfehler').toEqual([]);
});
