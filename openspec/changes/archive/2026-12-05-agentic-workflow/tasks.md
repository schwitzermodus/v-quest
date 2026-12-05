# Tasks

## 1. Agenten und Orchestrator

- [x] 1.1 Sub-Agenten `vq-produkt`, `vq-kritiker`, `vq-entwickler`, `vq-qa`, `vq-inhalt` unter `.claude/agents/` anlegen; prüfen: Dateien haben gültiges Frontmatter (name, description, tools) und verweisen auf CLAUDE.md und die Specs
- [x] 1.2 Skill `/vq` unter `.claude/skills/vq/SKILL.md` mit dem vollständigen Ablauf, Schleifenlimits, Eskalationsregeln und Merge-Regel anlegen; prüfen: jeder Schritt der Spec `dev-workflow` ist einem Schritt im Skill zugeordnet
- [x] 1.3 Vorschlag für erlaubte Routinebefehle und Verbote destruktiver Befehle in `docs/workflow.md`; den Eintrag in `.claude/settings.json` macht der PO, weil Claude seine eigenen Rechte nicht erweitert; prüfen: der JSON-Block ist gültig

## 2. GitHub

- [x] 2.1 `.github/workflows/agent-review.yml` mit claude-code-action, Urteilsdatei und fail-closed-Auswertung; prüfen: Workflow läuft auf dem PR und schlägt ohne Secret mit klarer Meldung fehl
- [x] 2.2 `ci.yml`: Deploy mit zweitem Versuch und Job `live-smoke`; `playwright.config.ts` unterstützt `PLAYWRIGHT_BASE_URL`; prüfen: lokal `PLAYWRIGHT_BASE_URL=https://schwitzermodus.github.io/v-quest/ npm run test:e2e` grün
- [x] 2.3 Labels `richtung`, `feedback`, `roadmap`, `abnahme`, `vq:frage` und `roadmap`-Issues für die MVP-Changes 2–11 anlegen; prüfen: `gh issue list --label roadmap` zeigt 10 Issues
- [x] 2.4 Repo-Einstellungen Auto-Merge und Branch-Löschung, Branch-Schutz mit Pflicht-Checks; prüfen: `gh api repos/schwitzermodus/v-quest/branches/main/protection` zeigt beide Checks

## 3. Dokumentation

- [x] 3.1 `docs/workflow.md` (Ablauf, Rollen, Kontaktpunkte, Secret-Anleitung) und `docs/faktencheck.md` (leere Sammelliste mit Spalten) anlegen; `CLAUDE.md`, README und Prozessabschnitt der GDD-Kopie anpassen; prüfen: keine Stelle verweist mehr auf die PO-Freigabe pro Proposal

## Workflow follow-up

- Nach dem Hinterlegen des Secrets: Probe-Lauf `/vq weiter` mit dem nächsten Roadmap-Issue.
