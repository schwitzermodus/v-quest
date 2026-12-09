## 1. Hook absichern

- [x] 1.1 In `.claude/hooks/check-edited.mjs` vor den Prüfläufen `existsSync` für `node_modules/eslint/bin/eslint.js` und `node_modules/typescript/bin/tsc` prüfen; fehlt eines, eine Zeile auf stderr schreiben und mit `process.exit(0)` enden
- [x] 1.2 Unit-Test `tests/unit/checkEditedHook.test.ts`: Skript per `execFileSync` mit JSON auf stdin (`cwd` = leeres Temp-Verzeichnis, `file_path` = dort angelegte `.ts`-Datei) aufrufen und Exitcode 0 erwarten. Prüfung: `bash .claude/skills/vq/scripts/check.sh`

## 2. Doku

- [x] 2.1 `docs/workflow.md` Abschnitt 3: ergänzen, dass der Hook ohne installierte Werkzeuge ohne Prüfung mit Exitcode 0 endet und daher gefahrlos in die eingecheckte `settings.json` passt; Eintragen macht der PO. Prüfung: `npx -y @fission-ai/openspec@2.2.0 validate hook-ohne-abhaengigkeiten --strict`
