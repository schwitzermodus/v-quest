# Design

## Context

Motivation siehe proposal.md. Bisher liefen alle Schritte in einer Claude-Code-Session mit dem PO als Freigabeinstanz. OpenSpec bringt die Workflows propose, apply und archive als Skills mit. Claude Code unterstützt projektlokale Sub-Agenten (`.claude/agents/`) und Skills (`.claude/skills/`). Für GitHub gibt es die offizielle `anthropics/claude-code-action@v1`, die sich über ein Claude-Abo-Token (`CLAUDE_CODE_OAUTH_TOKEN`) authentifizieren kann.

## Goals / Non-Goals

**Goals:**
- Ein Befehl bringt einen Change von der Richtung bis live, ohne PO-Rückfragen im Normalfall.
- Prüfungen durch Rollen mit getrenntem Kontext: Der Verfasser bewertet sich nie selbst.
- Harte Gates technisch erzwingen statt nur per Anweisung: Branch-Schutz, Pflicht-Checks.
- Der PO erreicht alles vom Handy aus über GitHub Issues.

**Non-Goals:**
- Kein vollautonomer Cloud-Betrieb ohne gestartete Session.
- Keine Vorschau-Deployments pro PR (GitHub Pages bietet nur eine Seite).

## Decisions

**1. Rollen als Sub-Agenten, Orchestrierung als Skill**

| Agent | Aufgabe | Darf |
| --- | --- | --- |
| `vq-produkt` | Thema → OpenSpec-Change (proposal, specs, design, tasks) | schreibt nur unter `openspec/changes/<name>/` |
| `vq-kritiker` | prüft das Proposal gegen GDD, Specs, Leitplanken, Testbarkeit, Scope → APPROVE/REVISE | nur lesen |
| `vq-entwickler` | setzt tasks.md um, schreibt Tests, hält Checks grün | Code, Tests |
| `vq-qa` | ordnet jedes Spec-Szenario einem Beleg zu (Test, Browserlauf), prüft das Diff auf Fehler → APPROVE/BLOCK | lesen, Tests ausführen |
| `vq-inhalt` | prüft sichtbare Texte auf die Ton-Leitplanken und Wissensaussagen gegen geöffnete Quellen → APPROVE/BLOCK, pflegt `docs/faktencheck.md` | lesen, Web, Faktenliste |

Der Skill `/vq` ist der Orchestrator. Er läuft in der Hauptsession, startet die Agenten nacheinander bzw. QA und Inhalt parallel und führt die Schleifen (höchstens 2 Runden). Jeder Agent bekommt frischen Kontext. Das verhindert, dass der Prüfer die Annahmen des Verfassers erbt.
*Alternative:* ein einziger Agent mit Checkliste. Abgelehnt, weil Selbstprüfung blinde Flecken hat.

**2. Archivierung im selben PR**
Nach bestandener QA archiviert der Orchestrator den Change noch auf dem Branch. So gibt es pro Change einen PR, und es gibt keine gestapelten PRs mehr. Die Stolperfalle beim gestapelten Merge entfällt damit. Feedback aus der Abnahme wird ein neuer Change.

**3. Unabhängiges Review in GitHub Actions**
`agent-review.yml` startet bei jedem PR claude-code-action mit Lesewerkzeugen. Der Agent prüft das Diff gegen die Specs, CLAUDE.md und die Leitplanken, kommentiert den PR und schreibt sein Urteil in eine Datei. Ein nachfolgender Schritt lässt den Job bei BLOCK oder fehlendem Urteil fehlschlagen. Fehlt das Secret, schlägt der Job mit klarer Meldung fehl (fail-closed).
*Alternative:* nur lokale Agenten. Abgelehnt, weil sie im selben Rechner- und Sessionkontext laufen wie der Autor.

**4. Merge per Auto-Merge**
Repo-Einstellungen: `allow_auto_merge`, `delete_branch_on_merge`. Branch-Schutz auf `main`: Pflicht-Checks „Prüfen und bauen“ und „Agenten-Review“, gilt auch für Admins. Der Orchestrator setzt `gh pr merge --auto --merge` erst, wenn QA und Inhalt lokal APPROVE gegeben haben. GitHub mergt, sobald die Pflicht-Checks grün sind.

**5. Backlog in GitHub Issues**
Labels: `richtung` (Vorgabe vom PO), `feedback` (Rückmeldung vom PO), `roadmap` (geplante MVP-Changes), `abnahme` (Prüfauftrag an den PO), `vq:frage` (Eskalation). Reihenfolge für `/vq weiter`: `feedback` → `richtung` → `roadmap` (nach Nummer im Titel). Ein Change-PR schließt sein Issue per „Closes #n“.

**6. Deploy-Robustheit**
Der Deploy-Schritt läuft mit `continue-on-error`. Danach folgt ein zweiter Versuch nur bei Fehlschlag. Ein weiterer Job `live-smoke` führt den Playwright-Smoke-Test gegen die öffentliche URL aus. Playwright verzichtet auf den lokalen Webserver, wenn `PLAYWRIGHT_BASE_URL` gesetzt ist.

**7. Rechte der lokalen Agenten**
`.claude/settings.json` erlaubt die Routinebefehle (npm-Skripte, git, gh, openspec), damit Läufe nicht an Rückfragen hängen. Destruktives (`git push --force`, `gh repo delete`, Löschen von Branch-Schutz) bleibt verboten.

## Risks / Trade-offs

- [Agenten bestätigen sich gegenseitig fehlerhaft] → Getrennter Kontext, GitHub-Review als dritte Instanz, Live-Smoke-Test, PO-Abnahme am Gerät.
- [Faktencheck ohne Mensch] → Nur Quellen aus der GDD-Liste. Nicht erreichbare Quellen blockieren. Der PO überfliegt die Sammelliste pro Meilenstein.
- [Kosten und Limits des Claude-Abos durch das GitHub-Review] → Das Review läuft nur bei PR-Ereignissen und nur mit Lesewerkzeugen.
- [Fail-closed-Review blockiert, solange das Secret fehlt] → Gewollt. Der PO hinterlegt es einmalig, dazu gibt es eine Anleitung in docs/workflow.md.
- [Branch-Schutz gilt auch für Admins und blockiert Notfall-Fixes] → Der PO kann ihn jederzeit in den Repo-Einstellungen lockern.

## Migration Plan

Bootstrap: Auto-Merge und Branch-Schutz werden schon vor dem Merge dieses Changes eingeschaltet. Damit durchläuft bereits dieser PR beide Pflicht-Checks; Voraussetzung ist, dass der PO das Secret hinterlegt. Ab dem nächsten Change gilt `/vq`. Rollback: Workflow-Datei und Branch-Schutz entfernen. Agenten und Skill schaden ungenutzt nicht.
