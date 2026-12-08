# Phase 0–2: Stand, Thema, Branch

## 0. Rückmeldungen einsammeln
`bash .claude/skills/vq/scripts/stand.sh` zeigt CI auf `main`, offene Abnahmen, Rückfragen und Backlog.
1. Abnahme-Issue mit Kommentar vom PO:
   - „ok“, „passt“, 👍 o. ä. → Issue schließen.
   - Fehler/Wunsch → je Punkt ein Issue mit Label `feedback` (Titel kurz, Body: Zitat + Link aufs Abnahme-Issue), dann Abnahme-Issue mit Verweis schließen.
   - Den vollen Kommentar liest du mit `gh issue view <n> --comments`, nur wenn die Kurzfassung nicht reicht.
2. `vq:frage` mit Antwort → Antwort übernehmen, Issue schließen, wenn erledigt.
3. `main` rot → der erste Change ist ein Fix dafür (`gh run view --log-failed`).

## 1. Thema bestimmen
- Argument ist ein Thema → Issue mit Label `richtung` anlegen (Text des PO wörtlich) und nehmen.
- Argument ist `#n` → dieses Issue.
- `weiter` oder leer → erstes offenes Issue nach Priorität `feedback` → `richtung` → `roadmap` (Roadmap aufsteigend nach „Change N“).
- Kein Issue offen → dem PO melden, dass der Backlog leer ist, Ende.
- Change-Name: bei Roadmap-Issues der Name aus dem Titel, sonst kurzer kebab-case-Name.

## 2. Branch
`git switch main && git pull --ff-only && git switch -c change/<name>`
Existiert der Branch schon (angefangener Change): `git switch change/<name> && git merge --no-edit main`.
