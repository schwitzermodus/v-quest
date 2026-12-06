# Spec Delta

## ADDED Requirements

### Requirement: Wissenskarten abfragbar
Das Spiel SHALL alle Wissenskarten aus dem Kartenordner nach ID und als Liste abfragen können, ohne handgepflegte Liste im Code. Jede Karte MUST Thema, Titelschlüssel, Textschlüssel und Quelle liefern. Eine unbekannte ID MUST „nicht vorhanden“ ergeben.

#### Scenario: Kartenordner bestimmt die Karten
- **WHEN** der Kartenordner N gültige Karten-Dateien enthält
- **THEN** liefert der Spielzugriff genau diese N Karten mit den IDs der Dateinamen

#### Scenario: Texte der Karte
- **WHEN** Titel und Text von `whey-is-milk` über ihre Schlüssel aus `locales/de.json` geladen werden
- **THEN** sind beide nicht leer und der Text hat höchstens 40 Wörter

#### Scenario: Unbekannte Karte
- **WHEN** das Spiel eine Karte mit unbekannter ID abfragt
- **THEN** erhält es „nicht vorhanden“ statt eines Fehlers
