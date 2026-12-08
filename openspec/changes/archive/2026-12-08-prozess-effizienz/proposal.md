# Proposal

## Why

Ein Change dauert heute mehrere Stunden und verbraucht etwa 1 bis 1,5 Millionen Tokens. Die Hauptursachen (gemessen in den Changes 4 bis 7): Alle Agenten laufen auf dem größten Modell, die volle Browser-Suite (≈ 10 min lokal, 13–15 min in der CI) läuft drei- bis viermal pro Change, der Live-Smoke-Test wiederholt die ganze Suite, und jeder Agent liest viele Regeln, die für seine Aufgabe nicht gelten. Der PO hat in Issue #25 die Pakete A (Modelle und Kontext) und B (Tests) samt Ordnerstruktur nach Anthropic-Konvention freigegeben.

## What Changes

- **Modell je Rolle:** `vq-produkt`, `vq-kritiker`, `vq-qa`, `vq-inhalt` und `vq-entwickler` laufen standardmäßig auf Sonnet. Der Orchestrator startet den Entwickler bei neuer Minispiel-Mechanik oder nach einem gescheiterten Fix-Versuch mit Opus. Das Agenten-Review in GitHub läuft auf Sonnet.
- **Testaufwand je Phase:** Entwickler und QA führen nur die betroffenen Browser-Tests aus. Die volle Suite läuft lokal genau einmal (Orchestrator nach der Umsetzung) und dann in der CI. Der Live-Smoke-Test nach dem Deploy führt nur die mit `@smoke` markierten Tests aus.
- **Parallele CI:** Die Browser-Suite läuft in vier parallelen Teilen. Der Pflicht-Check „Prüfen und bauen“ bleibt erhalten und ist nur grün, wenn die statischen Prüfungen und alle vier Teile grün sind.
- **Ordnerstruktur nach Anthropic-Konvention:** `CLAUDE.md` im Root wird zur kompakten Projektkarte; Regeln, die nur in einem Bereich gelten, stehen in `CLAUDE.md` der Ordner `src/minigames/`, `src/content/`, `src/core/` und `tests/e2e/` und werden erst geladen, wenn dort gearbeitet wird. Der Skill `vq` besteht aus einer kurzen `SKILL.md`, Nachschlagedateien je Phase unter `references/` und festen Skripten unter `scripts/` (Prüfkette mit knapper Ausgabe, Stand einsammeln, PR mit Auto-Merge).
- **Hook-Vorschlag:** Ein Skript prüft nach jeder Bearbeitung einer TypeScript-Datei Lint und Typen und meldet Fehler sofort an den Agenten. Eintragen in `.claude/settings.json` macht der PO (Claude erweitert seine eigenen Einstellungen nicht).
- **Arbeitsweise:** Jeder Change startet in einer frischen Sitzung im Ordner `v-quest`; Agenten bekommen knappe Briefings und antworten mit höchstens 15 Zeilen.

**Nicht im Scope:**
- Weniger Kritik-Runden, schlankere Designs, Inhalts-Agent nur bei Textänderungen, verkürzter Pfad für kleine Changes (Paket C)
- Änderungen an Branch-Schutz oder Pflicht-Checks (die Namen bleiben gleich)

## Annahmen

1. Vier Teile sind ein guter Startwert: Jeder Teil braucht etwa 1,5 min Einrichtung plus ein Viertel der Suite.
2. Ein Smoke-Test je Bereich (Start, Stufenwahl, Pfad, Overlay, Lexikon, Spielstand, jedes Minispiel) genügt nach dem Deploy, weil die volle Suite vorher gegen denselben Quellstand lief. Jedes neue Minispiel markiert einen Durchlauf-Test mit `@smoke`.
3. Sonnet genügt für Planung, Kritik, QA und Faktencheck; nach zwei bis drei Changes wird geprüft, ob CI oder Abnahme mehr Fehler finden als vorher.

## Capabilities

### New Capabilities
- keine

### Modified Capabilities
- `dev-workflow`: Modellwahl je Rolle, Testaufwand je Phase, Kontext je Ordner
- `delivery`: parallele Browser-Tests hinter dem Pflicht-Check, Live-Prüfung mit Smoke-Teilmenge

## Impact

`.claude/agents/*.md`, `.claude/skills/vq/**`, `CLAUDE.md` und neue `CLAUDE.md` in Unterordnern, `.claude/hooks/`, `.github/workflows/ci.yml`, `.github/workflows/agent-review.yml`, `package.json`, `tests/e2e/*` (Tag `@smoke`), `docs/workflow.md`.
