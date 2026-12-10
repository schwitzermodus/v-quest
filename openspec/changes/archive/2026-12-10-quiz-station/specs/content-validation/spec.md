## ADDED Requirements

### Requirement: Quiz-Verweis an Quiz-Leveln
Ein Level mit der Mechanik Quiz MUST ein Feld `quizId` haben, jedes andere Level MUST NOT eines haben. Die ID MUST auf ein vorhandenes Quiz im Ordner `quizzes` zeigen; der Dateiname eines Quiz MUST seiner ID entsprechen.

#### Scenario: Quiz-Level ohne Verweis
- **WHEN** ein Level mit Mechanik Quiz kein `quizId` hat
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und fehlendem Feld

#### Scenario: Verweis im falschen Level
- **WHEN** ein Level mit der Mechanik Dialog-Duell ein `quizId` hat
- **THEN** meldet die Inhaltsprüfung einen Fehler

#### Scenario: Quiz fehlt
- **WHEN** `quizId` auf ein Quiz zeigt, das es nicht gibt
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei des Levels und Quiz-ID

### Requirement: Stimmige Quiz-Fragen
Jede Frage eines Quiz MUST einen Verweis `cardId` auf eine vorhandene Wissenskarte haben. Bei Zuordnen MUST jede linke und jede rechte Bezeichnung innerhalb der Frage eindeutig sein. Texte von Prompt, Optionen und Paaren MUST in `locales/de.json` vorhanden sein, ein Prompt höchstens 140 Zeichen, eine Option oder Paar-Bezeichnung höchstens 50 Zeichen.

#### Scenario: Frage ohne Karte
- **WHEN** eine Frage eines Quiz kein `cardId` hat
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und Frage

#### Scenario: Doppelte rechte Bezeichnung
- **WHEN** zwei Paare einer Zuordnen-Frage denselben rechten Schlüssel haben
- **THEN** meldet die Inhaltsprüfung einen Fehler

#### Scenario: Zu langer Prompt
- **WHEN** der Text einer Frage 141 Zeichen hat
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und Frage

#### Scenario: Gültiges Quiz-Level
- **WHEN** `jonas-05` auf das Quiz `jonas-05-first-week` verweist und dieses fünf stimmige Fragen hat
- **THEN** meldet die Inhaltsprüfung keinen Fehler
