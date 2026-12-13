// Bildschirmfotos im iPhone-Format für den Bericht an den PO (kein Test im eigentlichen Sinn).
// Aufruf über .claude/skills/vq/scripts/screens.sh; läuft nicht in der CI.
import { test, type Page } from '@playwright/test';
import { continueAfterCards, openPath, playPlaceholder, startDialogue, startHiddenObject, startPuzzle, startQuiz, startReaction } from '../e2e/helpers';

const OUT = process.env.SCREENS_DIR ?? 'test-results/screens';

async function shot(page: Page, name: string): Promise<void> {
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}/${name}.png` });
}

test('01 Start', async ({ page }) => {
  await page.goto('./');
  await openPath(page).catch(() => undefined);
  await page.goto('./');
  await page.waitForTimeout(1200);
  await shot(page, '01-start');
});

test('02 Level-Pfad', async ({ page }) => {
  await page.goto('./?vorschau');
  await openPath(page);
  await shot(page, '02-pfad');
});

test('03 Wocheneinkauf', async ({ page }) => {
  await startReaction(page, { seed: 1, preview: true });
  await page.waitForTimeout(1500);
  await shot(page, '03-wocheneinkauf');
});

test('04 Suchbild', async ({ page }) => {
  await startHiddenObject(page, { seed: 1, preview: true });
  await shot(page, '04-suchbild');
});

test('05 Kombinieren', async ({ page }) => {
  await startPuzzle(page, { seed: 1, preview: true });
  await shot(page, '05-kombinieren');
});

test('06 Dialog', async ({ page }) => {
  await startDialogue(page, { seed: 1, preview: true });
  await shot(page, '06-dialog');
});

test('07 Quiz', async ({ page }) => {
  await startQuiz(page, { seed: 1, preview: true });
  await shot(page, '07-quiz');
});

test('08 Ergebnis', async ({ page }) => {
  // Wocheneinkauf in der Vorschau mit drei Sternen beendet; Bild nach dem Einstempeln aller Sterne
  await page.goto('./?vorschau');
  await openPath(page);
  await playPlaceholder(page, 3);
  await continueAfterCards(page);
  await page.waitForFunction(() => window.__VQUEST__?.style?.stamped === 3, undefined, { timeout: 10_000 });
  await page.waitForTimeout(700);
  await shot(page, '08-ergebnis');
});
