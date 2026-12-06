# Spec Delta

## ADDED Requirements

### Requirement: Gesehene Karten speichern
Der Spielstand SHALL die IDs der gesehenen Wissenskarten in der Reihenfolge des ersten Sehens zusammen mit dem übrigen Spielstand automatisch speichern und beim Start laden. Das Speicherformat MUST dabei seine Version behalten; ein Spielstand ohne dieses Feld MUST wie ein Spielstand ohne gesehene Karten laden. Ist das Feld kein Array aus nicht leeren, voneinander verschiedenen Zeichenketten, SHALL der Spielstand als beschädigt gelten.

#### Scenario: Karten überleben das Neuladen
- **WHEN** `whey-is-milk` gesehen wurde und die Seite neu geladen wird
- **THEN** gilt `whey-is-milk` nach dem Laden weiter als gesehen

#### Scenario: Alter Spielstand
- **WHEN** der gespeicherte Spielstand aus der Zeit vor den Wissenskarten stammt und kein Feld für Karten hat
- **THEN** lädt er unverändert, mit Sternen und Lebenswerten, und ohne gesehene Karten

#### Scenario: Ungültige Karten im Spielstand
- **WHEN** der gespeicherte Spielstand als Karten eine Zahl, eine leere Zeichenkette oder eine Wiederholung enthält
- **THEN** beginnt das Spiel mit einem neuen Spielstand, ohne Konsolenfehler

#### Scenario: Vorschau speichert keine Karten
- **WHEN** im Vorschau-Modus Karten gesehen werden
- **THEN** enthält der lokale Speicher unverändert dieselben Einträge wie vorher
