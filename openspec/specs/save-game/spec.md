# save-game Specification

## Purpose

Der Spielstand (Lebenswerte, Sterne und Fortschritt aller Figuren) wird lokal im Browser gespeichert, damit Neuladen, Schließen des Tabs und neue Spielversionen ihn nicht verlieren.

## Requirements

### Requirement: Automatisch speichern
Nach jedem verbuchten Ergebnis SHALL der vollständige Spielstand automatisch lokal im Browser gespeichert werden, ohne dass Spielende etwas tun müssen. Ein abgelehntes Ergebnis MUST NOT einen Speichervorgang auslösen.

#### Scenario: Speichern nach Ergebnis
- **WHEN** für Jonas ein Ergebnis mit 2 Sternen an Station 1 verbucht wird
- **THEN** enthält der gespeicherte Spielstand unmittelbar danach die 2 Sterne und die neuen Lebenswerte

#### Scenario: Kein Speichern bei Ablehnung
- **WHEN** ein Ergebnis abgelehnt wird
- **THEN** bleibt der gespeicherte Spielstand unverändert

### Requirement: Spielstand überlebt Neuladen
Beim Start des Spiels SHALL ein vorhandener gültiger Spielstand geladen werden, sodass alle Lebenswerte, Sterne und freigeschalteten Stationen genau wie vor dem Neuladen sind.

#### Scenario: Neuladen
- **WHEN** Jonas an Station 1 3 Sterne und Budget 45 hat und die Seite neu geladen wird
- **THEN** hat Jonas nach dem Laden an Station 1 3 Sterne, Budget 45 und Station 2 ist offen

#### Scenario: Neue Spielversion
- **WHEN** eine neue Version des Spiels veröffentlicht wird, die das Spielstandformat nicht ändert
- **THEN** ist der bisherige Spielstand nach dem nächsten Aufruf unverändert vorhanden

#### Scenario: Erster Aufruf
- **WHEN** das Spiel in einem Browser ohne gespeicherten Spielstand gestartet wird
- **THEN** beginnt ein neuer Spielstand ohne Sterne und mit Lebenswerten 50 für jede Figur

### Requirement: Beschädigter Spielstand
Ist der gespeicherte Spielstand nicht lesbar, hat er eine unbekannte Formatversion oder enthält er ungültige Werte, SHALL das Spiel mit einem neuen Spielstand starten. Das Spiel MUST dabei ohne Absturz und ohne Fehler in der Browser-Konsole laden.

#### Scenario: Kein gültiges Format
- **WHEN** der gespeicherte Spielstand kein lesbares Format hat
- **THEN** zeigt das Spiel die Startszene ohne Konsolenfehler und beginnt mit einem neuen Spielstand

#### Scenario: Ungültige Werte
- **WHEN** der gespeicherte Spielstand einen Lebenswert von 150 oder eine Sternzahl von 7 enthält
- **THEN** beginnt das Spiel mit einem neuen Spielstand

#### Scenario: Unbekannte Version
- **WHEN** der gespeicherte Spielstand eine Formatversion trägt, die das Spiel nicht kennt
- **THEN** beginnt das Spiel mit einem neuen Spielstand

### Requirement: Speicher nicht verfügbar
Ist lokaler Speicher im Browser nicht verfügbar oder schlägt das Speichern fehl, etwa im privaten Modus oder bei vollem Speicher, SHALL das Spiel ohne Absturz weiterlaufen und den Spielstand für die laufende Sitzung im Arbeitsspeicher halten.

#### Scenario: Kein Zugriff auf den Speicher
- **WHEN** der Browser den Zugriff auf den lokalen Speicher verweigert
- **THEN** lädt das Spiel ohne Konsolenfehler und Ergebnisse lassen sich in der laufenden Sitzung verbuchen

#### Scenario: Speichern schlägt fehl
- **WHEN** das Speichern nach einem verbuchten Ergebnis fehlschlägt
- **THEN** bleibt das Ergebnis in der laufenden Sitzung verbucht und das Spiel läuft weiter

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
