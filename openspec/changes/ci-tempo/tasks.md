# Tasks

## 1. CI

- [x] 1.1 Job `playwright-version` liest die Version aus `package-lock.json`; `e2e` und `live-smoke` laufen im passenden Playwright-Image mit `--user 1001`, ohne `playwright install --with-deps`; prüfen: Lauf auf dem PR zeigt keinen Installationsschritt mehr
- [x] 1.2 Matrix: `mobil-hochkant` 1–4/4, `desktop` 1–2/2 mit `--project` und `--shard`; prüfen: lokal `--list` je Teil ergibt zusammen alle Tests, im PR-Lauf liegen alle Teile unter 6 Minuten
- [x] 1.3 `tests/e2e/CLAUDE.md` und `docs/workflow.md` nennen die neue Aufteilung; prüfen: kein Verweis auf „vier parallele Teile“ mehr
