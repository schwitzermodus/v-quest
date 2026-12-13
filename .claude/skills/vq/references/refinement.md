# Phase 3: Refinement

## Normale Spur (höchstens 3 Kritikrunden)
1. `vq-produkt`: Change anlegen oder überarbeiten. Briefing: Change-Name, Issue-Text, ggf. Befunde des Kritikers (wörtlich, ohne Kommentar).
2. `vq-kritiker`: prüfen. Briefing: Change-Name, Issue-Nummer.
3. `URTEIL: REVISE` → Befunde an `vq-produkt` (gleichen Agenten per SendMessage fortsetzen, wenn möglich; das spart das erneute Einlesen), zurück zu 2. Nach der 3. Runde ohne APPROVE → Eskalation.
4. Commit: `Proposal <name>: <Kurzbeschreibung>`.

Für Spielende sichtbare Changes brauchen in design.md den Abschnitt **Spielgefühl** (Rückmeldung je Aktion, Animation, Belohnung, Bezug auf `docs/stil.md`). Fehlt er, ist das ein REVISE-Befund.

## Schnellspur (Bugfix ohne neue Spielregel, Texte oder Gestaltung)
1. Du schreibst den Change selbst: proposal.md (Why mit Issue-Bezug und vermuteter Ursache, What Changes, Annahmen), ein Spec-Delta mit Szenario für das korrigierte Verhalten, tasks.md (höchstens 10 Tasks, je mit Prüfung).
2. `openspec validate <name> --strict`, Commit `Proposal <name>: …`. Kein Produkt-Agent, kein Kritiker.
3. Weiter mit Phase 4. QA, Inhalt (falls Texte) und alle Merge-Gates bleiben unverändert.
4. Merkt der Entwickler, dass der Fix eine Spielregel oder Gestaltung ändern müsste: zurück in die normale Spur.
