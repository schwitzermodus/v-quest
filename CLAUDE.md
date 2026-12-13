# V Quest – Projektkarte für Claude Code

Browser-Spiel aus Minispielen (Phaser 4, TypeScript strict, Vite, i18next, Vitest, Playwright). Produktvision: [docs/game-design.md](docs/game-design.md) (nur die Abschnitte zum Thema lesen). Verbindliche Details: `openspec/specs/`.

## Arbeitsweise

- Jede Änderung läuft über den Orchestrator `/vq` als OpenSpec-Change, ein Change pro PR auf `change/<name>`, inklusive Archivierung. Ablauf: [docs/workflow.md](docs/workflow.md), Spec `dev-workflow`.
- Der Product Owner (Sascha) gibt nur Richtung vor und nimmt live ab. Rückfragen nur per Issue `vq:frage`; sonst entscheiden die Agenten und notieren es im PR unter „Annahmen“.
- Merge nur per Auto-Merge mit grünen Pflicht-Checks „Prüfen und bauen“ und „Agenten-Review“. Nie Force-Push, nie direkt auf `main`, nie `--admin`.
- Prüfen mit `bash .claude/skills/vq/scripts/check.sh` (`--e2e=<Dateien>` gezielt, `--e2e=all` nur einmal pro Change).
- Deutsch für Kommunikation, Specs, Commits und Kommentare; Bezeichner auf Englisch. Commit-Messages ohne gerade Anführungszeichen (`"`).

## Wo was liegt

| Ordner | Inhalt | Eigene Regeln |
| --- | --- | --- |
| `src/core/` | Spiellogik ohne Phaser: Lebenswerte, Sterne, Spielstand (`SaveRepository`) | `src/core/CLAUDE.md` |
| `src/minigames/` | Minispiel-Module hinter gemeinsamer Schnittstelle, Registry, Host | `src/minigames/CLAUDE.md` |
| `src/content/` | Level, Karten, Figuren als JSON mit Schema, Inhaltsprüfung | `src/content/CLAUDE.md` |
| `src/ui/`, `src/scenes/` | Szenen, Bausteine, Navigation (`navigation.ts`), Test-Hook | `src/ui/README.md` |
| `locales/de.json` | alle sichtbaren Texte | Ton: `src/content/CLAUDE.md` |
| `tests/unit/`, `tests/e2e/` | Vitest, Playwright (Projekte `mobil-hochkant`, `desktop`) | `tests/e2e/CLAUDE.md` |
| `docs/faktencheck.md` | geprüfte Wissensaussagen | nur `vq-inhalt` |

## Übergreifende Regeln

- **Keine sichtbaren Texte im Code**, alles über `t('…')` aus `locales/de.json`, auch Fallbacks und Fehlermeldungen. ESLint-Regel `no-literal-ui-text` prüft das.
- Inhalte (Level, Dialoge, Karten, Quiz, Figuren) sind JSON-Daten mit Schema. Ein neues Level ist ein Datensatz, kein Code.
- TypeScript strict, kein `any` ohne Begründung. Mobile-first: große Touch-Ziele, Maus funktioniert ebenso.
- Ton in Kürze: humorvoll und warmherzig, nie belehrend, niemand wird vorgeführt, kein Tierleid. Details und Quellenpflicht: `src/content/CLAUDE.md`.
- Assets nur CC0 oder CC-BY, Schriften zusätzlich SIL OFL (Lizenztext `OFL*.txt` neben der Schrift mitliefern), jede Datei mit Quelle und Lizenz in `assets/CREDITS.md`, Lizenzdatei des Pakets unter `assets/licenses/`, klein halten. Ton als `.m4a` plus `.ogg` (iPhone).
- Gestaltung: `docs/stil.md` (sobald vorhanden) ist verbindlich; jedes sichtbare Element bekommt Rückmeldung und Bewegung, keine Platzhalter-Optik.
- Feedback des PO darf im Chat kommen; der Orchestrator legt daraus Issues an. Der PO prüft keine Lizenzen oder Technik.
