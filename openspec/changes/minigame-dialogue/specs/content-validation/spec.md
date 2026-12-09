# Spec Delta

## ADDED Requirements

### Requirement: Dialog-Verweis an Dialog-Leveln
Ein Level mit der Mechanik Dialog-Duell MUST ein Feld `dialogueId` haben, jedes andere Level MUST NOT eines haben. Die ID MUST auf einen vorhandenen Dialog im Ordner `dialogues` zeigen; der Dateiname eines Dialogs MUST seiner ID entsprechen.

#### Scenario: Dialog-Level ohne Verweis
- **WHEN** ein Level mit Mechanik Dialog-Duell kein `dialogueId` hat
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und fehlendem Feld

#### Scenario: Verweis im falschen Level
- **WHEN** ein Level mit der Mechanik Puzzle & Kombinieren ein `dialogueId` hat
- **THEN** meldet die Inhaltsprüfung einen Fehler

#### Scenario: Dialog fehlt
- **WHEN** `dialogueId` auf einen Dialog zeigt, den es nicht gibt
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei des Levels und Dialog-ID

### Requirement: Stimmige Dialoge
Jede Runde eines Dialogs MUST genau eine Antwort mit dem höchsten `moodChange` haben, und dieser MUST größer als 0 sein; mindestens eine Antwort MUST einen negativen `moodChange` haben. Beträge von `moodChange` MUST höchstens 30 betragen. Eine Karte MUST nur an negativen Antworten hängen und existieren.

#### Scenario: Zwei beste Antworten
- **WHEN** zwei Antworten einer Runde denselben höchsten `moodChange` haben
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und Runde

#### Scenario: Keine negative Antwort
- **WHEN** alle drei Antworten einer Runde einen `moodChange` von 0 oder mehr haben
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und Runde

#### Scenario: Karte an freundlicher Antwort
- **WHEN** eine Antwort mit positivem `moodChange` auf eine Karte verweist
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und Antwort

### Requirement: Texte von Dialogen
Alle Textschlüssel eines Dialogs MUST in `locales/de.json` existieren, und jede Antwort MUST eine Reaktion haben. Ein Spruch MUST höchstens 90, eine Antwort höchstens 60 und eine Reaktion höchstens 80 Zeichen lang sein; die drei Antworten einer Runde MUST sich um höchstens 30 % vom längsten Text unterscheiden.

#### Scenario: Reaktion fehlt
- **WHEN** eine Antwort keinen `reactionKey` oder einen Schlüssel ohne Text in `locales/de.json` hat
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und Schlüssel

#### Scenario: Antwort zu lang
- **WHEN** der Text einer Antwort 61 Zeichen lang ist
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und Schlüssel

#### Scenario: Gültiger Dialog
- **WHEN** jede Runde eine eindeutig beste, mindestens eine negative Antwort, vorhandene Texte, Reaktionen und Karten und ähnlich lange Antworten hat
- **THEN** meldet die Inhaltsprüfung für diesen Dialog keinen Fehler
