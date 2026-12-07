# Spec Delta

## ADDED Requirements

### Requirement: Aufbau von Reaktions-Leveln
Ein Level mit der Mechanik Reaktion & Geschick MUST einen Reaktions-Block haben, jedes andere Level MUST NOT einen haben. Der Block MUST Listenziel, Dauer, Grundgeld, Temposteigerung (0 bis 50 %) und Produkte enthalten und keine Karte für durchgerutschte Produkte; Produkt-IDs MUST im Level eindeutig sein, Namen als Textschlüssel vorliegen, Preise ganze Euro von 1 bis 9 sein. Es MUST mindestens ein veganes und ein nicht veganes Produkt geben, und Kartenverweise MUST auf vorhandene Karten zeigen.

#### Scenario: Reaktions-Level ohne Block
- **WHEN** ein Level mit Mechanik Reaktion & Geschick keinen Reaktions-Block hat
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und fehlendem Feld

#### Scenario: Block im falschen Level
- **WHEN** ein Level mit der Mechanik Puzzle & Kombinieren einen Reaktions-Block hat
- **THEN** meldet die Inhaltsprüfung einen Fehler

#### Scenario: Doppelte Produkt-ID
- **WHEN** zwei Produkte eines Levels dieselbe ID haben
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und Produkt-ID

#### Scenario: Unbekannte Karte am Produkt
- **WHEN** ein Produkt auf die Karte `gibt-es-nicht` verweist
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und Karten-ID

#### Scenario: Fehlender Produktname
- **WHEN** der Namensschlüssel eines Produkts in `locales/de.json` fehlt
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und Schlüssel

### Requirement: Kein Erkennungsmerkmal für vegan
Für jedes nicht vegane Produkt eines Reaktions-Levels MUST es ein veganes Produkt im selben Level mit derselben Form und derselben Farbe geben, und jeder Preis eines nicht veganen Produkts MUST auch bei einem veganen Produkt vorkommen, damit weder Aussehen noch Preis verraten, ob etwas vegan ist.

#### Scenario: Zwilling fehlt
- **WHEN** ein Level „Kuhmilch“ als Flasche in Hellblau enthält, aber kein veganes Produkt als Flasche in Hellblau
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und Produkt-ID

#### Scenario: Preis nur bei nicht veganen Produkten
- **WHEN** „Gouda“ als einziges Produkt des Levels 3 € kostet
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und Produkt-ID

#### Scenario: Zwillinge vorhanden
- **WHEN** jedes nicht vegane Produkt ein veganes Gegenstück gleicher Form und Farbe hat und jeder seiner Preise auch bei einem veganen Produkt vorkommt
- **THEN** besteht diese Prüfung
