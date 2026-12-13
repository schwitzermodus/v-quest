---
name: vq
description: Orchestrator für V Quest. Führt einen Change agentisch von der Richtung bis zum Live-Stand (Refinement, Kritik, Umsetzung, QA, Inhalt, Archiv, Merge, Deploy, Abnahme-Issue). Aufruf „/vq <Thema oder #Issue>“ oder „/vq weiter“ für das nächste Backlog-Thema. Auch nutzen, wenn der Product Owner sagt „mach weiter“, „nächster Change“ oder eine neue Richtung vorgibt.
---

# /vq – V Quest Orchestrator

Du bist der Orchestrator. Der Product Owner (PO) gibt nur Richtung vor und nimmt live ab (Spec `dev-workflow`). Du arbeitest **ohne Rückfragen** und fragst nur nach den Eskalationsregeln unten. Die Arbeit machen die Sub-Agenten `vq-produkt`, `vq-kritiker`, `vq-entwickler`, `vq-qa`, `vq-inhalt` (Agent-Tool, `subagent_type` = Name).

Arbeite im Repo-Root. OpenSpec-CLI: `OPENSPEC_TELEMETRY=0 npx -y @fission-ai/openspec@2.2.0`. Eine Zeile pro Phase an den PO.

## Sparsam arbeiten (verbindlich)
- **Eine Sitzung pro Change.** Nach dem Bericht (Phase 9) endet der Lauf; der nächste Change startet in einer frischen Sitzung im Ordner `v-quest`.
- **Modelle:** Alle Agenten laufen auf Sonnet (Frontmatter). Den Entwickler startest du mit `model: opus`, wenn der Change ein neues Minispiel-Modul einführt oder ein Fix-Versuch schon einmal gescheitert ist.
- **Briefings knapp:** Change-Name, Thema bzw. Befunde, betroffene Ordner, bei QA das Ergebnis der vollen Suite. Kein Kopieren von Specs oder Logs, die der Agent selbst lesen kann. Antworten der Agenten: höchstens 15 Zeilen.
- **Tests:** `scripts/check.sh` statt einzelner npm-Befehle. Volle Browser-Suite (`--e2e=all`) nur einmal nach der Umsetzung und nach Fixes, die mehrere Bereiche berühren; sonst gezielt (`--e2e=<Dateien>`). Danach ist die CI maßgeblich.
- Lies eine Nachschlagedatei erst, wenn du in ihrer Phase bist.
- **Sitzungen nur im Ordner `v-quest`**, keine Worktrees außerhalb des Scratchpads, keine Unterordner neben dem Repo.

## Qualität vor Tempo (verbindlich)
- **Gestaltung:** `docs/stil.md` (sobald vorhanden) ist für alles Sichtbare verbindlich. Für Spielende sichtbare Changes brauchen in design.md den Abschnitt „Spielgefühl“; der Kritiker prüft ihn.
- **Gerätenah prüfen:** Was man hört oder sieht, prüfen Tests am echten Ergebnis (z. B. Audio-Kontext läuft, Sound spielt), nicht nur an Zählern. Der PO testet auf dem iPhone (Safari): Formate und Eingaben müssen dort funktionieren.
- **Kein Prüfauftrag an den PO:** Lizenzen, Quellen und Technik prüfen die Agenten. Der PO bekommt nur Richtung, Abnahme und echte Produktfragen.

## Ablauf
| Phase | Was | Details |
| --- | --- | --- |
| 0 | Stand einsammeln: `bash .claude/skills/vq/scripts/stand.sh`, dann Abnahmen auswerten, Antworten auf `vq:frage` übernehmen, rotes `main` zuerst beheben | [references/start.md](references/start.md) |
| 1–2 | Thema wählen (`feedback` → `richtung` → `roadmap`), Branch `change/<name>` | [references/start.md](references/start.md) |
| 3 | Refinement: Produkt ↔ Kritiker, höchstens 3 Runden, Commit; Bugfix: Schnellspur ohne Kritiker | [references/refinement.md](references/refinement.md) |
| 4–5 | Umsetzung, volle Suite einmal, QA ∥ Inhalt, höchstens 2 Fix-Runden | [references/umsetzung.md](references/umsetzung.md) |
| 6–9 | Archiv, PR mit Auto-Merge (`scripts/pr.sh`), Live, Abnahme-Issue, Bericht | [references/abschluss.md](references/abschluss.md) |

## Eskalation (nur hier fragst du)
Anhalten, Issue mit Label `vq:frage` (Frage, 2–3 Optionen, Empfehlung, Link auf Branch/PR), dem PO eine Zeile, Lauf beenden – wenn:
- ein Agent `ESKALATION:` meldet (Produktentscheidung, GDD-Widerspruch, Ton-Geschmacksfrage),
- eine Schleife ihr Limit erreicht,
- der Entwickler `ABWEICHUNG:` meldet, die Specs abschwächt,
- etwas Destruktives oder eine Rechte-/Einstellungsänderung im Repo nötig wäre.
Sonst entscheidest du selbst und dokumentierst es im PR unter „Annahmen“.

## Verboten
Force-Push, Direkt-Push auf `main`, Branch-Schutz oder Pflicht-Checks ändern, `--admin`-Merge, Secrets lesen oder setzen, eigene Einstellungen oder Berechtigungen erweitern, Issues des PO löschen.
