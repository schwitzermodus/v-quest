# app-shell Specification

## Purpose

Das Spiel startet im Browser, zeigt einen Einstieg und passt sich an Bildschirmgröße und Eingabegerät an. Alle Szenen und Minispiele setzen später auf diesem Fundament auf.

## Requirements

### Requirement: Startszene beim Aufruf
Das Spiel SHALL beim Aufruf der Seite ohne weitere Interaktion eine Startszene mit dem Spieltitel, einem Untertitel und einem Hinweis auf den kommenden Spielstart anzeigen.

#### Scenario: Erster Aufruf
- **WHEN** jemand die Seite des Spiels in einem aktuellen Browser öffnet
- **THEN** erscheint innerhalb von 5 Sekunden die Startszene mit Titel, Untertitel und Hinweis
- **AND** in der Browser-Konsole erscheinen keine Fehler

#### Scenario: Neuladen
- **WHEN** die Seite neu geladen wird
- **THEN** erscheint die Startszene erneut unverändert

### Requirement: Anpassung an die Bildschirmgröße
Das Spielfeld SHALL sich an die verfügbare Fläche anpassen, das Seitenverhältnis wahren und vollständig sichtbar bleiben, auf Smartphones im Hoch- und Querformat ebenso wie auf dem Desktop.

#### Scenario: Smartphone hochkant
- **WHEN** das Spiel in einem Fenster von 375 × 812 Pixeln läuft
- **THEN** ist das gesamte Spielfeld ohne Scrollen sichtbar und nicht verzerrt

#### Scenario: Desktop
- **WHEN** das Spiel in einem Fenster von 1440 × 900 Pixeln läuft
- **THEN** ist das gesamte Spielfeld zentriert und unverzerrt sichtbar

#### Scenario: Größenänderung
- **WHEN** das Fenster während des Spiels vergrößert, verkleinert oder das Gerät gedreht wird
- **THEN** passt sich das Spielfeld ohne Neuladen an die neue Fläche an

#### Scenario: Smartphone im Querformat
- **WHEN** ein Smartphone ins Querformat gedreht wird
- **THEN** bleibt das Spielfeld im Hochformat, zentriert und vollständig sichtbar, mit Rändern links und rechts
- **AND** erscheint kein Hinweis zum Zurückdrehen (PO-Entscheidung vom 2026-12-05)

### Requirement: Touch- und Mauseingabe
Das Spiel SHALL Eingaben per Touch und per Maus gleichwertig verarbeiten. Touch-Gesten auf dem Spielfeld MUST NOT die Seite scrollen oder zoomen.

#### Scenario: Tippen auf dem Smartphone
- **WHEN** jemand auf einem Touch-Gerät auf das Spielfeld tippt oder wischt
- **THEN** verarbeitet das Spiel die Eingabe und die Seite scrollt oder zoomt nicht

#### Scenario: Klick am Desktop
- **WHEN** jemand am Desktop mit der Maus auf das Spielfeld klickt
- **THEN** verarbeitet das Spiel die Eingabe wie ein Tippen

### Requirement: Seitentitel und Sprache
Die Seite SHALL als Dokumentsprache Deutsch angeben und einen Seitentitel tragen, der den Spielnamen enthält.

#### Scenario: Browser-Tab
- **WHEN** die Seite geladen ist
- **THEN** zeigt der Browser-Tab einen Titel mit „V Quest“ und das Dokument ist als Deutsch ausgezeichnet

### Requirement: Rückmeldung auf jedes Antippen
Jedes Antippen oder Anklicken eines Elements mit Tipp-Rückmeldung SHALL eine sichtbare Rückmeldung auslösen, auch wenn schnell hintereinander getippt wird. Nach jeder Rückmeldung MUST das Element zu seiner Ausgangsgröße zurückkehren.

#### Scenario: Schnelles mehrfaches Tippen auf der Startszene
- **WHEN** jemand innerhalb einer Sekunde zehnmal auf die Startszene tippt
- **THEN** hüpft der Titel bei jedem Tippen sichtbar
- **AND** hat der Titel eine Sekunde nach dem letzten Tippen wieder genau seine Ausgangsgröße

#### Scenario: Tippen nach einer Pause
- **WHEN** jemand nach mehrfachem schnellem Tippen eine Weile wartet und erneut tippt
- **THEN** hüpft der Titel genauso deutlich wie beim allerersten Tippen
