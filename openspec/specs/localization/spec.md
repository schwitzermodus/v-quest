# localization Specification

## Purpose

Alle Texte, die Spielende sehen, kommen aus Sprachdateien statt aus dem Code. So lassen sich Texte ohne Codeänderung pflegen und eine zweite Sprache ohne Umbau ergänzen.

## Requirements

### Requirement: Texte aus der Sprachdatei
Jeder für Spielende sichtbare Text SHALL über einen Schlüssel aus der deutschen Sprachdatei `locales/de.json` geladen werden. Deutsch ist die Standardsprache.

#### Scenario: Startszene zeigt Texte aus der Sprachdatei
- **WHEN** in `locales/de.json` der Wert für den Spieltitel-Schlüssel geändert und das Spiel neu gebaut wird
- **THEN** zeigt die Startszene den geänderten Titel, ohne dass Code geändert wurde

### Requirement: Fehlende Schlüssel werden sichtbar
Fehlt ein verwendeter Schlüssel in der Sprachdatei, SHALL das Spiel den Schlüsselnamen anzeigen statt eines leeren Textes und der automatische Test SHALL fehlschlagen.

#### Scenario: Schlüssel fehlt
- **WHEN** der Code einen Schlüssel verwendet, der in `locales/de.json` nicht existiert
- **THEN** schlagen die automatischen Tests mit einem Hinweis auf den fehlenden Schlüssel fehl

### Requirement: Keine fest einprogrammierten Texte
Die automatische Prüfung SHALL Szenen- und UI-Code ablehnen, der sichtbare Texte als feste Zeichenketten statt über Sprachschlüssel darstellt.

#### Scenario: Fester Text im Code
- **WHEN** eine Szene einen Text direkt als Zeichenkette anzeigt, etwa „Start“
- **THEN** schlägt die Lint-Prüfung fehl und nennt Datei und Zeile

#### Scenario: Text über Schlüssel
- **WHEN** eine Szene denselben Text über einen Sprachschlüssel anzeigt
- **THEN** besteht die Lint-Prüfung
