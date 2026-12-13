## Why

Der PO hat Stilrichtung B „Pop-Comic“ gewählt (#45). Ihre Schriften Lilita One und Nunito stehen, wie fast alle guten freien Schriften, unter der SIL Open Font License; die Projektregel erlaubte bisher nur CC0 und CC-BY. Der PO hat am 13.12.2026 im Chat entschieden: OFL für Schriften erlauben.

## What Changes

- Die Credits-Prüfung erlaubt `OFL-1.1` ausschließlich für Schriftdateien (`.woff2`, `.woff`, `.ttf`, `.otf`) und deren Lizenztext; Bilder und Ton bleiben bei CC0/CC-BY.
- Jede ausgelieferte OFL-Schrift braucht den Lizenztext `OFL*.txt` im selben Ordner (Bedingung der OFL).
- Regeln in `CLAUDE.md` und bei Entwickler- und Inhalts-Agent angepasst; Schriften werden selbst ausgeliefert, nicht von Google geladen.

## Capabilities

### New Capabilities

### Modified Capabilities
- `asset-credits`: Lizenzregel um OFL für Schriften erweitert.

## Impact

`scripts/content/checkCredits.ts`, `tests/unit/content/checkCredits.test.ts`, `CLAUDE.md`, `.claude/agents/vq-entwickler.md`, `.claude/agents/vq-inhalt.md`. Noch keine Schriftdateien; die kommen mit dem Gestaltungs-Change.

## Annahmen

- Schnellspur: Regeländerung auf Entscheidung des PO, ohne Produkt-Agent und Kritiker.
