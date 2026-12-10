# V Quest

Ein kostenloses Browser-Spiel aus Minispielen: Fünf befreundete Figuren, vom Allesesser bis zur langjährigen Veganerin, meistern ihren Alltag. Erst kommt der Spaß, das Wissen gibt es nebenbei.

**Spielen:** https://schwitzermodus.github.io/v-quest/

- Produktvision: [docs/game-design.md](docs/game-design.md), Playtest-Vorlage: [docs/playtest.md](docs/playtest.md)
- Specs: [openspec/](openspec/)
- Konventionen: [CLAUDE.md](CLAUDE.md)

## Lokale Entwicklung

Voraussetzung: Node.js 24.

```sh
npm ci            # Abhängigkeiten installieren
npm run dev       # Dev-Server, dann http://localhost:5173/v-quest/ öffnen
```

| Befehl | Zweck |
| --- | --- |
| `npm run lint` | ESLint, inkl. Check auf fest einprogrammierte Texte |
| `npm run typecheck` | TypeScript-Prüfung (strict) |
| `npm test` | Unit-Tests (Vitest) |
| `npm run test:e2e` | baut das Spiel und startet den Browser-Smoke-Test (Playwright); einmalig vorher `npx playwright install chromium` |
| `npm run build` | Produktions-Build nach `dist/` |

Alle sichtbaren Texte stehen in [`locales/de.json`](locales/de.json).

## Deployment

Jeder Push und jeder Pull Request durchläuft die CI (Lint, Typecheck, Tests, Build, Smoke-Test). Jeder Pull Request bekommt zusätzlich ein Agenten-Review. Gemergt wird per Auto-Merge, wenn beide Checks grün sind. Ein grüner Stand auf `main` wird automatisch auf GitHub Pages veröffentlicht (bei Serverfehler mit zweitem Versuch) und danach mit dem Smoke-Test gegen die Live-URL geprüft.

## Arbeitsweise

Entwickelt wird agentisch und spec-driven mit OpenSpec: Agenten übernehmen Refinement, Entwicklung, Test, QA und Faktencheck, der Product Owner gibt Richtung vor und nimmt live ab. Details: [docs/workflow.md](docs/workflow.md).

Hobbyprojekt, ohne Werbung und ohne Käufe.
