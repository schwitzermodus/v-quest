import { expect, test } from '@playwright/test';
import de from '../../locales/de.json' with { type: 'json' };

test('Startszene lädt fehlerfrei und passt in den Viewport', { tag: '@smoke' }, async ({ page }) => {
  const consoleErrors: string[] = [];
  const failedRequests: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => consoleErrors.push(err.message));
  page.on('response', (res) => {
    if (res.status() >= 400) failedRequests.push(`${res.status()} ${res.url()}`);
  });

  await page.goto('./');

  // Seitentitel und Sprache
  await expect(page).toHaveTitle(/V Quest/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');

  // Startszene meldet ihre Texte, und die stammen aus de.json
  await page.waitForFunction(() => window.__VQUEST__?.scene === 'start', null, { timeout: 5_000 });
  const state = await page.evaluate(() => window.__VQUEST__);
  expect(state?.texts).toEqual(expect.arrayContaining([de.start.title, de.start.subtitle, de.stageSelect.prompt]));
  expect(state?.texts).toEqual(expect.arrayContaining(Object.values(de.characters).map((c) => c.name)));

  // Canvas sichtbar, unverzerrt (9:16) und vollständig im Viewport
  const canvas = page.locator('canvas');
  await expect(canvas).toBeVisible();
  const box = await canvas.boundingBox();
  const viewport = page.viewportSize();
  expect(box).not.toBeNull();
  expect(viewport).not.toBeNull();
  if (box && viewport) {
    expect(box.x).toBeGreaterThanOrEqual(-1);
    expect(box.y).toBeGreaterThanOrEqual(-1);
    expect(box.x + box.width).toBeLessThanOrEqual(viewport.width + 1);
    expect(box.y + box.height).toBeLessThanOrEqual(viewport.height + 1);
    expect(box.width / box.height).toBeCloseTo(720 / 1280, 2);
  }

  // Seite scrollt nicht
  const scrollable = await page.evaluate(
    () => document.documentElement.scrollHeight > window.innerHeight + 1,
  );
  expect(scrollable).toBe(false);

  expect(consoleErrors, 'Konsolenfehler').toEqual([]);
  expect(failedRequests, 'Fehlgeschlagene Anfragen').toEqual([]);
});

test('Spielfeld passt sich an geänderte Fenstergröße an', { tag: '@smoke' }, async ({ page }) => {
  await page.goto('./');
  await page.waitForFunction(() => window.__VQUEST__?.scene === 'start');
  await page.setViewportSize({ width: 812, height: 375 });
  await expect
    .poll(async () => {
      const box = await page.locator('canvas').boundingBox();
      return box ? box.y + box.height <= 376 && box.x >= -1 : false;
    })
    .toBe(true);
});
