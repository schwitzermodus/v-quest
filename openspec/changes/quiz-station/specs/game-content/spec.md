## ADDED Requirements

### Requirement: Daten der Quiz-Station
Das Level `jonas-05` SHALL mit `quizId` auf das Quiz `jonas-05-first-week` zeigen. Das Quiz MUST fünf Fragen haben, die Level 1 bis 4 abdecken (mindestens eine Frage je Level), mindestens je eine Frage in den Formaten Multiple Choice, Richtig/Falsch und Zuordnen, jede mit `cardId` einer Karte aus Level 1 bis 4 und mit `source`. Es MUST Wortlaut aus `locales/de.json` haben, freundlich und ohne Tierleid.

#### Scenario: Quiz abfragen
- **WHEN** das Spiel das Quiz zu `jonas-05` abfragt
- **THEN** erhält es fünf Fragen mit mindestens einer je Format, und jede Frage hat Quelle und existierende Karte

#### Scenario: Abdeckung der Level
- **WHEN** die Karten der fünf Fragen den Leveln zugeordnet werden (Level 1: `whey-is-milk`, `vegan-label`; Level 2: `gelatine`, `carmine`, `glazing-agents`; Level 3: `egg-substitutes`, `butter-substitutes`, `milk-substitutes`; Level 4: `plant-protein`, `b12-supplement`)
- **THEN** kommt aus jedem der Level 1 bis 4 mindestens eine Karte vor

#### Scenario: Unbekanntes Quiz
- **WHEN** das Spiel ein Quiz mit der ID `gibt-es-nicht` abfragt
- **THEN** erhält es keinen Datensatz
