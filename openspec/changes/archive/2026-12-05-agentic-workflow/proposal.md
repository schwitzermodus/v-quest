# Proposal

## Why

Bisher war der Product Owner (PO) an jedem Schritt beteiligt: Proposal freigeben, mergen, archivieren, einzelne Fragen beantworten. Das kostet Zeit und bremst das MVP. Der PO will nur noch die Richtung vorgeben und den Live-Stand abnehmen. Ideation, Refinement, Entwicklung, Test, QA, Merge und Archivierung sollen weitgehend Agenten übernehmen. Die Qualität darf dabei nicht sinken: Ton-Leitplanken, Quellenpflicht und grüne Tests bleiben harte Bedingungen.

## What Changes

- **Agenten-Rollen** als Claude-Code-Sub-Agenten im Repo:
  - Produkt-Agent: Ideation und Refinement zum OpenSpec-Proposal
  - Kritiker: ersetzt die Proposal-Freigabe durch den PO
  - Entwickler
  - QA-Agent: Specs gegen Umsetzung, Tests, Browser
  - Inhalts-Agent: Ton-Leitplanken und Faktencheck mit geöffneten Quellen
- **Orchestrator `/vq`:** Ein Befehl führt einen Change von der Richtung bis zum Live-Stand: Branch, Proposal, Kritik-Schleife, Umsetzung, QA- und Inhalts-Prüfung, Archivierung im selben PR, Merge, Deploy, Live-Prüfung, Abnahme-Issue. Mit `/vq weiter` holt er sich das nächste Thema selbst aus dem Backlog.
- **Backlog und Abnahme über GitHub Issues** (auch am Handy nutzbar):
  - Labels `richtung`, `feedback`, `roadmap`, `abnahme`, `vq:frage`
  - Die restlichen MVP-Changes werden als `roadmap`-Issues angelegt.
- **Unabhängiges Agenten-Review in GitHub Actions** (claude-code-action): prüft jeden PR gegen Specs, CLAUDE.md und Leitplanken und liefert ein Urteil als Status-Check.
- **Merge durch Agenten:**
  - Branch-Schutz auf `main` mit den Pflicht-Checks „Prüfen und bauen“ und „Agenten-Review“
  - Auto-Merge aktiv, Branches werden nach dem Merge gelöscht
- **Robusteres Deployment:**
  - automatischer zweiter Versuch bei Pages-Serverfehlern
  - Smoke-Test gegen die Live-URL nach jedem Deploy
- **Eskalation:** Agenten halten an und fragen den PO (Issue `vq:frage`) nur bei Produktentscheidungen, Konflikten mit dem GDD, Zweifeln an Ton oder Fakten oder Schleifen, die nicht konvergieren.
- **Faktencheck-Sammelliste** `docs/faktencheck.md`: Der PO überfliegt sie pro Meilenstein.
- `CLAUDE.md`, README und GDD-Kopie werden auf den neuen Ablauf umgestellt; Details stehen in `docs/workflow.md`.

**Nicht im Scope:** Agenten, die eigenständig per Zeitplan in der Cloud arbeiten; `@claude`-Aufträge aus Issues; Vorschau-Deployments pro PR. Diese Punkte können später als eigene Changes folgen.

## Capabilities

### New Capabilities

- `dev-workflow`: Wie Changes von der Richtung bis zur Abnahme laufen: Kontaktpunkte des PO, Gates, Merge-Regeln, Faktencheck, Eskalation, Abnahme.

### Modified Capabilities

- `delivery`: Deployment mit automatischem Wiederholversuch und Live-Smoke-Test; Merge nur bei Pflicht-Checks.

## Impact

- Neu: `.claude/agents/*.md`, `.claude/skills/vq/SKILL.md`, `.claude/settings.json`, `.github/workflows/agent-review.yml`, `docs/workflow.md`, `docs/faktencheck.md`
- Geändert: `.github/workflows/ci.yml`, `playwright.config.ts`, `CLAUDE.md`, `README.md`, `docs/game-design.md` (Abschnitt Prozess)
- GitHub: Labels, Issues für die MVP-Roadmap, Branch-Schutz, Auto-Merge, Repo-Secret `CLAUDE_CODE_OAUTH_TOKEN` (einmalig vom PO zu hinterlegen)
- Kosten: Das Agenten-Review in GitHub läuft über das Claude-Abo des PO.
