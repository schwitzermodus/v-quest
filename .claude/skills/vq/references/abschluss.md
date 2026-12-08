# Phase 6–9: Archiv, Merge, Live, Abnahme, Bericht

## 6. Archivieren im selben PR
Alle Tasks abgehakt (`openspec list --json` → completedTasks == totalTasks)? Sonst zurück zu Phase 4.
`openspec archive <name> --yes`, dann `openspec validate --specs --strict`. Neue Haupt-Specs mit „Purpose: TBD“ bekommen einen echten Zweck-Satz. Commit `Change <name> archivieren`.

## 7. Pull Request und Merge
1. PR-Text in eine Datei im Scratchpad schreiben: Was der Spieler merkt (2–4 Punkte), Specs, QA-Abdeckung (aus dem QA-Urteil), Faktencheck-Zahlen, neue Texte und Karten, Annahmen, `Closes #<issue>`, Footer `🤖 Generated with [Claude Code](https://claude.com/claude-code)`.
2. `bash .claude/skills/vq/scripts/pr.sh "<name>: <Kurzbeschreibung>" <Datei>` – pusht, legt den PR an und schaltet Auto-Merge ein. GitHub mergt, sobald „Prüfen und bauen“ und „Agenten-Review“ grün sind.
3. Warten im Hintergrund: `gh pr checks <n> --watch`.
   - „Agenten-Review“ BLOCK → `gh pr view <n> --comments`, Befunde an `vq-entwickler`, Commit, Push (höchstens 2 Runden, dann Eskalation).
   - CI rot → `gh run view --log-failed | tail -80`, beheben lassen. Ein Teil der Browser-Tests rot: nur diese Datei lokal gezielt prüfen.

## 8. Live und Abnahme
1. Warten auf den Lauf auf `main` (Deploy + Live-Smoke mit den `@smoke`-Tests). Rot → Fix-Change (zurück zu Phase 2, Thema „Fix: …“).
2. Issue mit Label `abnahme`: Titel `Abnahme: <name>`, Body: Link https://schwitzermodus.github.io/v-quest/, 3–6 Punkte, was der PO am Handy ausprobieren soll, und „Antworte hier mit ok oder beschreibe, was nicht passt.“
3. Meilenstein (Roadmap-Change 5, 10, 11 abgeschlossen) → im Abnahme-Issue auf neue Einträge in `docs/faktencheck.md` seit dem letzten Meilenstein verweisen.

## 9. Bericht an den PO
3–6 Zeilen: was jetzt live ist, Link auf das Abnahme-Issue, was als Nächstes im Backlog steht. Danach endet der Lauf; der PO startet den nächsten Change in einer frischen Sitzung (`/clear` oder neue Sitzung im Ordner `v-quest`, dann `/vq weiter`).
