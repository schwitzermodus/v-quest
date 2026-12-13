# Regeln für Browser-Tests (Playwright)

Gelernt aus flackernden Läufen in Changes 4–6. Gemeinsame Helfer: `helpers.ts`.

- **Gezielt starten:** `bash .claude/skills/vq/scripts/check.sh --e2e=tests/e2e/<datei>.spec.ts`. Die volle Suite läuft einmal pro Change beim Orchestrator und in der CI (sechs parallele Teile im Playwright-Container, das Touch-Projekt mit den langen Spielläufen in vier davon).
- **Smoke-Teilmenge:** Je Bereich ist genau ein Test mit `{ tag: '@smoke' }` markiert; nur diese laufen nach dem Deploy gegen die Live-Seite (`npm run test:e2e:smoke`). Jedes neue Minispiel markiert einen Durchlauf-Test.
- **Zustand über den Test-Hook** `window.__VQUEST__`, nicht über Pixel. Schnappschüsse atomar lesen: `page.waitForFunction(() => … ? JSON.stringify(hook) : false)` und dann parsen, damit Bedingung und Messung denselben Stand sehen.
- `expectLayoutOk(page, { …, state })` mit genau diesem Schnappschuss aufrufen, wenn die Ansicht nur kurz sichtbar ist (z. B. ein Banner für 1 s).
- **Nur ruhende oder vollständig sichtbare Elemente vermessen**; bewegte Produkte erst nach Pause oder im Schnappschuss.
- **Zeitgrenzen großzügig:** lange Läufe mit `test.setTimeout(…)`, Zeitschwellen mit Puffer für ausgelastete CI-Rechner; lange Spielläufe nur im Projekt `mobil-hochkant`.
- Zufall über `?seed=<zahl>` festlegen; Vorschau-Modus für Abkürzungen nutzen.
- Texte aus `locales/de.json` importieren statt abzutippen.
- Ton und Optik am echten Ergebnis prüfen: Audio-Kontext `running`, Sound spielt, Element sichtbar und im Bild. Zähler im Hook allein belegen nichts.
- Bildschirmfotos für den Bericht: Projekt `screens` (`tests/screens/`), Aufruf `bash .claude/skills/vq/scripts/screens.sh`; nicht Teil der Prüfkette.
