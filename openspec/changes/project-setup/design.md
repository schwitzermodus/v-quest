# Design

## Context

Das Repo enthält bisher nur Doku und die OpenSpec-Struktur (zur Motivation siehe proposal.md, Abschnitt Why). Der Technik-Stack steht im GDD bereits fest: Phaser, TypeScript strict, Vite, i18next, Vitest, Playwright, GitHub Actions, GitHub Pages. Beim Setup geprüfte aktuelle Versionen: phaser 4.2, vite 8.4, typescript 7.0, i18next 27, vitest 5.1, @playwright/test 1.65, eslint 10 mit typescript-eslint 8. Node 24 läuft lokal und in der CI.

## Goals / Non-Goals

**Goals:**
- Ordnerstruktur und Werkzeugkette so festlegen, dass die folgenden Changes nur noch Inhalte hinzufügen.
- Den Weg vom Merge bis zur spielbaren URL vollständig automatisieren.
- Die Regel „keine Texte im Code“ automatisch durchsetzen, nicht nur per Review.

**Non-Goals:**
- Kein Szenen-Routing und kein Zustandsmanagement über die Startszene hinaus. Das kommt mit `game-core` und `level-path`.
- Kein Asset-Loading-Konzept (Preloader, Atlas). Das kommt mit `assets-and-sound`.
- Keine PWA und kein Offline-Modus.

## Decisions

**1. Projektstruktur**

```
index.html                 lang="de", Container für das Spielfeld
locales/de.json            alle sichtbaren Texte
src/main.ts                erzeugt das Phaser-Spiel, initialisiert i18n
src/i18n.ts                i18next-Setup, Export t()
src/core/                  (leer, ab game-core) Phaser-freie Spiellogik
src/content/               (leer, ab content-pipeline)
src/minigames/             (leer, ab minigame-framework)
src/scenes/StartScene.ts   Startszene
src/ui/                    (leer, ab level-path)
tests/unit/                Vitest
tests/e2e/                 Playwright
.github/workflows/ci.yml
```
Leere Modulordner bekommen eine kurze `README.md`, die ihren Zweck nennt. So bleibt die Architektur aus dem GDD im Repo sichtbar.

**2. Darstellung: feste logische Auflösung + `Scale.FIT`**
Das Spiel arbeitet mit logischen 720 × 1280 Pixeln (Hochformat, 9:16). Phaser skaliert per `Scale.FIT` und `CENTER_BOTH` auf die verfügbare Fläche und zeigt Ränder in der Hintergrundfarbe. *Alternative:* `RESIZE` mit flexiblem Layout. Das wäre auf jedem Gerät randlos, aber jedes Minispiel müsste sein Layout selbst responsiv berechnen. Für vier Mechaniken in 2–3 Wochen ist die feste Auflösung deutlich günstiger. Hochformat passt zu „mobile-first“. Auf dem Desktop entstehen seitliche Ränder, das ist akzeptabel.
CSS `touch-action: none` und `overscroll-behavior: none` auf dem Spielfeld verhindern Scrollen und Zoomen.

**3. i18n: i18next, Sprachdatei statisch importiert**
`locales/de.json` wird per Vite-JSON-Import eingebunden. So gibt es keinen asynchronen Ladeschritt und keine 404-Gefahr unter dem Pages-Unterpfad. Später wird `en.json` genauso ergänzt. Für fehlende Schlüssel zeigt i18next den Schlüsselnamen an (Standardverhalten), in Tests ist `saveMissing` mit einem Handler aktiv, der den Test fehlschlagen lässt. Schlüssel sind hierarchisch nach Bereich aufgebaut, z. B. `start.title`.
*Alternative:* eigener Mini-Wrapper ohne Bibliothek. Der wäre leichter, bringt aber keine Pluralisierung und Interpolation mit, und genau die brauchen die Dialoge später.

**4. „Keine Texte im Code“: eigene ESLint-Regel**
Eine kleine lokale ESLint-Regel (`eslint-rules/no-literal-ui-text.js`) meldet String-Literale, die als Text-Argument an Phaser-Textobjekte gehen (`this.add.text(x, y, "…")`, `setText("…")`). Leere Strings und reine Zahlen bleiben erlaubt. Die Regel gilt für `src/scenes/**`, `src/ui/**` und `src/minigames/**`.
*Alternative:* `eslint-plugin-i18next` (`no-literal-string`). Das Plugin meldet jedes String-Literal, also auch Keys, Asset-Namen und Event-Namen. Das erzeugt viel Rauschen. Die gezielte Regel ist präziser und hat weniger als 50 Zeilen.

**5. CI/CD: ein Workflow, zwei Jobs**
`ci.yml` startet bei `push` und `pull_request`.
- Job `check`: `npm ci`, Lint, `tsc --noEmit`, Vitest, `vite build`, Playwright-Smoke-Test gegen `vite preview` (nur Chromium, mit Mobile-Viewport). Der Build wird als Pages-Artefakt hochgeladen.
- Job `deploy`: `needs: check`, läuft nur bei `push` auf `main` und nutzt `actions/deploy-pages`. Dazu `concurrency: pages`, damit sich Deployments nicht überholen.
Vite bekommt `base: '/v-quest/'`. Der Smoke-Test läuft gegen den Produktions-Build unter genau diesem Pfad. So fallen 404-Fehler schon im PR auf.
*Alternative:* getrennte Workflows für CI und Deploy über `workflow_run`. Das ist komplizierter und bringt hier keinen Vorteil.

**6. Smoke-Test-Umfang**
Playwright öffnet die Seite in zwei Viewports (375 × 812 und 1440 × 900) und prüft: Das Canvas ist sichtbar und liegt vollständig im Viewport, es gibt keine Konsolenfehler und keine 404-Antworten, und der Seitentitel enthält „V Quest“. Den Canvas-Inhalt (Text) prüft der Test nicht per Pixel. Stattdessen legt die Startszene ihren Zustand für Tests ab (`window.__VQUEST__ = { scene: 'start', texts: [...] }`), und der Test vergleicht diese Texte mit `de.json`.

## Risks / Trade-offs

- [Phaser 4 ist neu, viele Beispiele im Netz betreffen Phaser 3] → Nur die stabile API nutzen (Scenes, GameObjects, Scale). Bei Abweichungen die offizielle Phaser-4-Doku heranziehen.
- [TypeScript 7 (nativer Compiler) und Tooling sind teils noch nicht ganz kompatibel] → Sollten typescript-eslint oder Vite mit TS 7 Probleme machen, auf die letzte 5.x/6.x-Version gehen und die Entscheidung im PR dokumentieren. **Eingetreten:** typescript-eslint 8.74 unterstützt nur TypeScript `<6.1`. Umgesetzt mit TypeScript 6.0.x; Upgrade auf 7, sobald typescript-eslint es unterstützt.
- [Der Test-Hook `window.__VQUEST__` landet im Produktions-Build] → Er enthält nur unkritische Anzeigetexte. Später lässt er sich per Build-Flag entfernen.
- [Feste 9:16-Auflösung erzeugt auf dem Desktop breite Ränder] → Bewusst in Kauf genommen. Die Entscheidung wird nach dem ersten Playtest überprüft.

## Migration Plan

Einmalig: In den Repo-Einstellungen unter Pages die Quelle auf „GitHub Actions“ stellen (per `gh api` beim Umsetzen). Rollback: Den letzten grünen Commit erneut auf `main` bringen, das Deployment folgt automatisch.

## Open Questions

- Soll für `main` eine Branch-Protection mit Pflicht-Check eingerichtet werden? Für die Specs ist das nicht entscheidend (das Deployment hängt ohnehin am grünen Check). Das kann nach dem MVP entschieden werden.
