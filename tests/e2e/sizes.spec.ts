import { expect, test } from '@playwright/test';
import { collectErrors, expectLayoutOk, hookState, openOverlay, openPath, tapTarget, waitForScene } from './helpers';

// Sichtbare Fläche von Safari mit Leisten auf einem kleinen iPhone (Faktor ≈ 0,496)
test.use({ viewport: { width: 375, height: 635 } });

const CSS = { minTapCss: 44, minFontCss: 15 } as const;

for (const [name, url] of [
  ['ohne Vorschau', './'],
  ['mit Vorschau', './?vorschau'],
] as const) {
  test(`Touch-Ziele, Schriftgrößen und Texte in ihrer Fläche bei 375 × 635 (${name})`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobil-hochkant', 'nur im Mobil-Projekt');
    const errors = collectErrors(page);
    await page.goto(url);
    await waitForScene(page, 'start');
    const box = await page.locator('canvas').boundingBox();
    expect(box?.height).toBeLessThanOrEqual(636);
    await expectLayoutOk(page, CSS);

    await openPath(page);
    await expectLayoutOk(page, CSS);

    await openOverlay(page, 'jonas-01');
    await expectLayoutOk(page, CSS);
    expect(errors).toEqual([]);
  });
}

test('Tippen auf den Rand einer Station bei 375 × 635', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobil-hochkant', 'nur im Mobil-Projekt');
  await page.goto('./');
  await openPath(page);
  await tapTarget(page, 'station:jonas-03');
  await page.waitForFunction(() => window.__VQUEST__?.hint != null);
  const center = (await hookState(page)).hint;
  await page.waitForFunction(() => window.__VQUEST__?.hint === null, null, { timeout: 3_500 });

  await tapTarget(page, 'station:jonas-03', { dx: -70 });
  await page.waitForFunction(() => window.__VQUEST__?.hint != null);
  expect((await hookState(page)).hint).toBe(center);

  // Offene Station: Tipp neben den Kreis öffnet das Overlay wie ein Tipp in die Mitte
  await tapTarget(page, 'station:jonas-01', { dx: 70 });
  await page.waitForFunction(() => window.__VQUEST__?.overlay?.stationId === 'jonas-01');
});
