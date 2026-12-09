## ADDED Requirements

### Requirement: Sofort-Prüfung ohne Abhängigkeiten
Der Hook `.claude/hooks/check-edited.mjs` SHALL nach der Bearbeitung einer TypeScript-Datei Lint und Typen prüfen und echte Fehler mit Exitcode 2 melden. Fehlen ESLint oder TypeScript in `node_modules`, MUST der Hook ohne Prüfung mit Exitcode 0 enden und DARF höchstens eine kurze Notiz auf stderr schreiben.

#### Scenario: Werkzeuge fehlen
- **WHEN** der Hook für eine `.ts`-Datei in einem Projektordner ohne `node_modules` läuft
- **THEN** endet er mit Exitcode 0, und die Bearbeitung wird nicht blockiert

#### Scenario: Echter Fehler
- **WHEN** ESLint und TypeScript installiert sind und die bearbeitete Datei einen Lint- oder Typfehler hat
- **THEN** endet der Hook mit Exitcode 2 und gibt die Fehlermeldung auf stderr aus
