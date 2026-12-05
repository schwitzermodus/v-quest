# Proposal

## Why

Bisher gibt es im Repo nur Vision und Konventionen, aber keinen lauffähigen Code. Alle weiteren MVP-Changes (game-core bis assets-and-sound) brauchen ein gemeinsames technisches Fundament. Außerdem soll jeder Merge sofort spielbar auf GitHub Pages landen, damit du als PO von Anfang an auf dem echten Gerät testen kannst.

## What Changes

- Spielprojekt mit Phaser 4, TypeScript (strict) und Vite anlegen, Ordnerstruktur nach den Modulen aus dem GDD (`core`, `content`, `minigames`, `scenes`, `ui`).
- Eine **Startszene** zeigen: Spieltitel „V Quest“, Untertitel und ein Hinweis „Bald geht’s los“. Sie dient als Platzhalter für den späteren Startbildschirm mit Stufenwahl.
- **Mobile-first-Darstellung:** Das Spielfeld skaliert auf Smartphone (hoch- und querkant) und Desktop, ohne zu verzerren oder abgeschnitten zu werden. Touch und Maus funktionieren.
- **i18n-Grundgerüst:** Sichtbare Texte kommen ausschließlich aus `locales/de.json`. Ein automatischer Check findet Texte, die fest im Code stehen.
- **Qualitätssicherung:** Lint, Typecheck, Unit-Tests (Vitest) und ein Browser-Smoke-Test (Playwright) laufen lokal und in der CI.
- **Automatisches Deployment:** GitHub Actions bauen bei jedem Push auf `main` und veröffentlichen auf GitHub Pages. Rote Checks blockieren das Deployment. Pull Requests werden geprüft, aber nicht veröffentlicht.

**Nicht im Scope:** Spielstand und Lebenswerte (`game-core`), JSON-Schemas und Quellen-Check (`content-pipeline`), Stufenwahl und Level-Pfad (`level-path`), Assets und Sound (`assets-and-sound`), Englisch, PWA/Offline, Branch-Protection-Regeln auf GitHub.

## Capabilities

### New Capabilities

- `app-shell`: Das Spiel startet im Browser, zeigt die Startszene und passt sich an Bildschirmgröße und Eingabegerät an.
- `localization`: Alle sichtbaren Texte kommen aus Sprachdateien. Fest einprogrammierte Texte werden erkannt und abgelehnt.
- `delivery`: Jeder Stand wird automatisch geprüft. Nur geprüfte Stände von `main` gehen auf GitHub Pages live.

### Modified Capabilities

Keine (es gibt noch keine Specs).

## Impact

- Neu: `package.json`, `package-lock.json`, `vite.config.ts`, `tsconfig.json`, ESLint-Konfiguration, `index.html`, `src/**`, `locales/de.json`, `tests/**`, `.github/workflows/ci.yml`.
- Neue Abhängigkeiten: phaser, i18next. Für die Entwicklung: vite, typescript, eslint, typescript-eslint, vitest, @playwright/test.
- GitHub: Pages wird auf „GitHub Actions“ als Quelle umgestellt. Die öffentliche URL lautet `https://schwitzermodus.github.io/v-quest/`.
- README bekommt Befehle für die lokale Entwicklung und den Pages-Link.
