# Phase 4–5: Umsetzung und Prüfung

## 4. Umsetzung
1. `vq-entwickler` mit Change-Name und den betroffenen Ordnern. Neues Minispiel-Modul oder zweiter Fix-Versuch → `model: opus`.
2. Danach einmal die volle Prüfkette: `bash .claude/skills/vq/scripts/check.sh --e2e=all` (im Hintergrund starten, ≈ 15 min). Vorher den Rechner wach halten (Werkzeug `request_keep_awake` der App, sonst dem PO kurz sagen); ein Lauf mit `ERR_NETWORK_IO_SUSPENDED` zählt nicht, nur die betroffenen Dateien gezielt wiederholen.
3. Rot → nur die ausgegebenen Fehlzeilen an den Entwickler (fortsetzen per SendMessage), danach gezielt die fehlgeschlagenen Dateien prüfen; die volle Suite nur erneut, wenn der Fix mehrere Bereiche berührt.
4. Commit: `<name> umsetzen: …`.

## 5. Prüfung (parallel, höchstens 2 Fix-Runden)
Starte `vq-qa` und `vq-inhalt` gleichzeitig in einer Nachricht.
- QA-Briefing: Change-Name, Ergebnis der vollen Suite (Zahl der Tests, grün), Liste der neuen oder geänderten E2E-Dateien.
- Inhalt nur, wenn `locales/`, `src/content/data/`, sichtbare Texte oder Assets (`public/assets/`, `assets/`) geändert sind; sonst gilt Inhalt als APPROVE mit `GEPRÜFT: 0, 0`.
- Beide APPROVE → weiter. Ein QA-APPROVE, das Szenarien nur über Testnamen belegt („nicht gelesen“), gilt nicht: QA per SendMessage nachprüfen lassen.
- BLOCK → Befunde gesammelt an `vq-entwickler` (Texte und Daten passt der Entwickler an), Commit, dann nur die blockierenden Prüfer erneut (per SendMessage fortsetzen).
- Nach 2 Fix-Runden noch BLOCK → Eskalation. Lizenzfragen sind nie eine Eskalation an den PO: ohne prüfbaren Nachweis tauscht der Entwickler das Asset gegen eines mit Lizenzdatei.
