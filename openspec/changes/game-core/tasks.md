# Tasks

## 1. Lebenswerte

- [x] 1.1 `src/core/lifeValues.ts` mit `LifeValueKey` (`relationships`, `budget`, `serenity`), `DEFAULT_LIFE_VALUES` (50/50/50) und `applyLifeValueChanges()` (Summe mit `Math.round` runden, halbe Werte also Richtung +∞, auf 0–100 begrenzen, unbekannte Schlüssel und nicht endliche Zahlen als ungültig melden) anlegen; prüfen: `tests/unit/core/lifeValues.test.ts` deckt alle Szenarien der Spec `life-values` ab (normal, Ober-/Untergrenze, 2,4 → 52, Budget 50 mit −2,5 → 48, Budget 50 mit +2,5 → 53, Erholung von 0, unbekannter Schlüssel, `Infinity`/`NaN`) und `npm test` ist grün

## 2. Sterne und Fortschritt

- [x] 2.1 `src/core/progress.ts` mit Typ `Stars` (0–3), Sternprüfung, `isUnlocked(stars, path, stationId)` und `totalStars()` anlegen; prüfen: `tests/unit/core/progress.test.ts` deckt neuen Pfad, Freischaltung ab 1 Stern, 0 Sterne sperrt, Wiederholen, unbekannte Station und Sternesumme (3+1+0 = 4, neue Figur = 0) ab, `npm test` grün
- [x] 2.2 `src/core/gameState.ts` mit `GameState`, `createInitialState()`, `getCharacter()` (Standardwerte ohne Eintrag anzulegen) und reinem `bookResult()` samt Ablehnungsgründen nach design.md, Entscheidung 3 und 4, anlegen; prüfen: `tests/unit/core/gameState.test.ts` belegt die Szenarien aus `level-progress` (bestes Ergebnis, nicht gespielt vs. 0 Sterne, Ergebnis als Ganzes, Lebenswerte auch bei 0 Sternen, gesperrte Station, ungültige Sterne 4/−1/1,5, fehlende oder leere Figuren-ID → `invalid-character`, eindeutiger Grund bei mehreren Fehlern nach der festen Reihenfolge, z. B. 4 Sterne an gesperrter Station → `invalid-stars` und leere Figur plus ungültige Sterne → `invalid-character`) und dass der übergebene Zustand nach jeder Ablehnung und jeder Verbuchung unverändert ist (`Object.freeze` im Test)

## 3. Spielstand speichern und laden

- [x] 3.1 `src/core/saveFormat.ts` mit `SAVE_VERSION = 1`, `toSaveData()` und `parseSaveData()` (Prüfung nach design.md, Entscheidung 6) anlegen; prüfen: `tests/unit/core/saveFormat.test.ts` zeigt Hin- und Rückweg ohne Verlust sowie `null` für kein JSON-Objekt, falsche Version, Lebenswert 150, Sternzahl 7, Kommazahlen und falsche Typen
- [x] 3.2 `src/core/saveRepository.ts` mit Interface `SaveRepository`, `StorageSaveRepository` (Schlüssel `vquest.save`, fängt Ausnahmen) und `InMemorySaveRepository` anlegen; prüfen: `tests/unit/core/saveRepository.test.ts` mit Fake-Storage belegt Laden nach Speichern mit neuer Instanz (Neuladen), `null` bei leerem Speicher und Müll, `save()` liefert `false` statt zu werfen, wenn `setItem` wirft, und `load()` liefert `null`, wenn `getItem` wirft
- [x] 3.3 `src/core/gameSession.ts` und `src/core/index.ts` anlegen: Session lädt beim Erzeugen (sonst neuer Zustand), speichert nach jeder erfolgreichen Verbuchung, nie nach einer Ablehnung, und behält den Zustand bei fehlgeschlagenem Speichern; prüfen: `tests/unit/core/gameSession.test.ts` belegt die Szenarien aus `save-game` (Speichern nach Ergebnis, kein Speichern bei Ablehnung, Neuladen über zweite Session auf demselben Fake-Storage, erster Aufruf, beschädigter Spielstand, Speichern schlägt fehl)
- [x] 3.4 `src/core/README.md` um öffentliche API, Spielstandformat und Rechenregeln ergänzen; prüfen: Beispiele in der README entsprechen den Signaturen aus `src/core/index.ts`

## 4. Browser-Anbindung und Leitplanken

- [x] 4.1 `src/session.ts` mit Fabrik `createBrowserSession(getStorage)` und Instanz `createBrowserSession(() => window.localStorage)` anlegen (einzige Stelle mit `window.localStorage`, Getter-Aufruf in `try/catch`, Rückfall auf `InMemorySaveRepository`, nur `console.warn`); prüfen: `tests/unit/session.test.ts` belegt, dass ein werfender Getter (`SecurityError`) eine Session mit neuem Spielstand liefert, in der sich ein Ergebnis verbuchen lässt, ohne dass eine Ausnahme nach außen dringt, und dass ein funktionierender Fake-Storage-Getter den gespeicherten Spielstand lädt; `npm test` grün
- [x] 4.2 Session in `src/main.ts` vor dem Phaser-Start importieren, `publishTestState` auf Zusammenführen umstellen und Feld `save` ergänzen; prüfen: `npm run typecheck` und `npm run build` grün, im Dev-Server zeigt `window.__VQUEST__.save` einen neuen Spielstand und die Startszene ist unverändert
- [x] 4.3 `eslint.config.js` um Phaser-, `window`-, `document`- und `localStorage`-Verbot in `src/core/**` und `localStorage`-Verbot in `src/**` außer `src/session.ts` ergänzen und dauerhaften Test `tests/unit/core-guardrails.test.ts` über die ESLint-API mit der echten Konfiguration anlegen (`new ESLint().lintText(code, { filePath })`, Vorbild `tests/unit/no-literal-ui-text.test.ts`, Prüfung auf die konkreten `ruleId`s); prüfen: der Test erwartet einen Fehler für `localStorage` in `src/scenes/x.ts`, keinen für `localStorage` in `src/session.ts`, je einen Fehler für `import Phaser from 'phaser'` und für `window` in `src/core/x.ts`; `npm test` und `npm run lint` grün
- [x] 4.4 Playwright-Test `tests/e2e/save.spec.ts`: gültigen Spielstand (Jonas, Station 1 mit 3 Sternen, Budget 45) unter `vquest.save` schreiben, neu laden, `window.__VQUEST__.save` vergleichen; zweiter Fall mit unlesbarem Inhalt und dritter Fall mit per `page.addInitScript` werfendem `window.localStorage`-Getter erwarten jeweils Startszene, neuen Spielstand in `window.__VQUEST__.save` und keine Konsolenfehler; prüfen: `npm run test:e2e` grün, bestehender Smoke-Test bleibt grün

## 5. Integration

- [ ] 5.1 Gesamtprüfung lokal: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run test:e2e` laufen grün; prüfen: CI-Lauf „Prüfen und bauen“ am PR ist grün
- [ ] 5.2 Nach dem Deploy auf `https://schwitzermodus.github.io/v-quest/` prüfen, dass die Startszene ohne Konsolenfehler lädt und `window.__VQUEST__.save` einen Spielstand zeigt; prüfen: Live-Smoke-Test grün, PO-Abnahme „Startszene unverändert“

## Workflow follow-up

- Change nach Merge und PO-Abnahme archivieren (`/openspec-archive-change`).
