# Tasks

## 1. Projektgerüst

- [ ] 1.1 `package.json` mit Skripten `dev`, `build`, `preview`, `lint`, `typecheck`, `test`, `test:e2e` anlegen und Abhängigkeiten installieren (phaser, i18next; dev: vite, typescript, eslint, typescript-eslint, vitest, @playwright/test); prüfen: `npm ci` läuft fehlerfrei
- [ ] 1.2 `tsconfig.json` (strict) und `vite.config.ts` mit `base: '/v-quest/'` anlegen; prüfen: `npm run typecheck` und `npm run build` laufen grün, `dist/index.html` referenziert Assets unter `/v-quest/`
- [ ] 1.3 Modulordner `src/core`, `src/content`, `src/minigames`, `src/ui` mit je einer kurzen `README.md` zum Zweck anlegen; prüfen: Ordner sind im Repo vorhanden

## 2. i18n-Grundgerüst

- [ ] 2.1 `locales/de.json` mit Schlüsseln `meta.title`, `start.title`, `start.subtitle`, `start.comingSoon` und `src/i18n.ts` (i18next, statischer Import, Standardsprache de) anlegen; prüfen: Unit-Test zeigt, dass `t('start.title')` „V Quest“ liefert
- [ ] 2.2 Fehlende Schlüssel in Tests fehlschlagen lassen (missing-key-Handler); prüfen: Unit-Test belegt, dass ein unbekannter Schlüssel einen Fehler auslöst
- [ ] 2.3 ESLint-Konfiguration plus lokale Regel `no-literal-ui-text` für `src/scenes`, `src/ui`, `src/minigames`; prüfen: RuleTester-Test mit fest einprogrammiertem Text (Fehler) und mit Schlüssel (ok), `npm run lint` grün

## 3. Startszene und Darstellung

- [ ] 3.1 `index.html` (lang de, Titel aus Build, Viewport-Meta, `touch-action: none`) und `src/main.ts` mit Phaser-Konfiguration 720 × 1280, `Scale.FIT`, `CENTER_BOTH` anlegen; prüfen: `npm run dev` zeigt das Spielfeld zentriert und unverzerrt
- [ ] 3.2 `src/scenes/StartScene.ts` zeigt Titel, Untertitel und Hinweis aus `de.json` in freundlicher Farbe und legt den Test-Hook `window.__VQUEST__` an; prüfen: Sichtprüfung im Browser bei 375 × 812 und 1440 × 900
- [ ] 3.3 Playwright-Smoke-Test `tests/e2e/smoke.spec.ts` gegen `vite preview` in beiden Viewports (Canvas sichtbar und im Viewport, keine Konsolenfehler, keine 404, Seitentitel, Texte = `de.json`); prüfen: `npm run test:e2e` grün

## 4. CI/CD

- [ ] 4.1 `.github/workflows/ci.yml` mit Job `check` (Lint, Typecheck, Vitest, Build, Playwright, Pages-Artefakt) und Job `deploy` (nur Push auf `main`, `needs: check`, `concurrency: pages`); prüfen: Workflow läuft auf dem PR grün, `deploy` wird übersprungen
- [ ] 4.2 GitHub Pages auf Quelle „GitHub Actions“ umstellen; prüfen: `gh api repos/schwitzermodus/v-quest/pages` zeigt `build_type: workflow`
- [ ] 4.3 README um lokale Entwicklung (`npm ci`, `npm run dev`, Tests) und Pages-Link ergänzen; prüfen: Befehle aus der README laufen wie beschrieben

## 5. Integration

- [ ] 5.1 Nach dem Merge prüfen, dass `https://schwitzermodus.github.io/v-quest/` die Startszene ohne Konsolenfehler zeigt, auf dem Desktop und auf einem echten Smartphone (PO)

## Workflow follow-up

- Change nach Merge und PO-Abnahme archivieren (`/openspec-archive-change`).
