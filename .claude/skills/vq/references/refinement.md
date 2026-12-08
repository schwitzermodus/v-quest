# Phase 3: Refinement (höchstens 3 Kritikrunden)

1. `vq-produkt`: Change anlegen oder überarbeiten. Briefing: Change-Name, Issue-Text, ggf. Befunde des Kritikers (wörtlich, ohne Kommentar).
2. `vq-kritiker`: prüfen. Briefing: Change-Name, Issue-Nummer.
3. `URTEIL: REVISE` → Befunde an `vq-produkt` (gleichen Agenten per SendMessage fortsetzen, wenn möglich; das spart das erneute Einlesen), zurück zu 2. Nach der 3. Runde ohne APPROVE → Eskalation.
4. Commit: `Proposal <name>: <Kurzbeschreibung>`.
