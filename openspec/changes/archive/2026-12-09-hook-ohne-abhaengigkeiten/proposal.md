# Proposal

## Why

Das Hook-Skript `.claude/hooks/check-edited.mjs` endet mit Exitcode 2, wenn ESLint oder TypeScript fehlen (z. B. frische Cloud-Kopie vor `npm ci`), und blockiert dann jede Bearbeitung. Solange das so ist, kann der Hook nicht gefahrlos in die eingecheckte `.claude/settings.json`. Der PO hat in Issue #31 die Absicherung freigegeben.

## What Changes

- Fehlt `node_modules/eslint/bin/eslint.js` oder `node_modules/typescript/bin/tsc`, endet der Hook mit Exitcode 0 und schreibt höchstens eine kurze Notiz auf stderr.
- Echte Lint- und Typfehler bleiben Exitcode 2.
- Unit-Test ruft das Skript mit einem Root ohne `node_modules` auf.
- `docs/workflow.md` Abschnitt 3: Hinweis, dass der Hook ohne installierte Werkzeuge still durchläuft und daher gefahrlos in die eingecheckte `settings.json` passt. Eintragen macht weiter der PO.

**Nicht im Scope:** Eintrag in `.claude/settings.json` (macht der PO), weitere Hook-Prüfungen.

## Annahmen

1. Die stderr-Notiz bleibt kurz (eine Zeile); Exitcode 0 mit stderr blockiert Claude Code nicht.
2. Die Spec `dev-workflow` beschreibt den Hook noch nicht, daher kommt ein neues Requirement dazu.

## Capabilities

### New Capabilities
- keine

### Modified Capabilities
- `dev-workflow`: Sofort-Prüfung per Hook blockiert nicht ohne installierte Werkzeuge

## Impact

`.claude/hooks/check-edited.mjs`, `tests/unit/checkEditedHook.test.ts`, `docs/workflow.md`.
