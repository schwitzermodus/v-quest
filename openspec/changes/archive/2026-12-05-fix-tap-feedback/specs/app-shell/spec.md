# Spec Delta

## ADDED Requirements

### Requirement: Rückmeldung auf jedes Antippen
Jedes Antippen oder Anklicken eines Elements mit Tipp-Rückmeldung SHALL eine sichtbare Rückmeldung auslösen, auch wenn schnell hintereinander getippt wird. Nach jeder Rückmeldung MUST das Element zu seiner Ausgangsgröße zurückkehren.

#### Scenario: Schnelles mehrfaches Tippen auf der Startszene
- **WHEN** jemand innerhalb einer Sekunde zehnmal auf die Startszene tippt
- **THEN** hüpft der Titel bei jedem Tippen sichtbar
- **AND** hat der Titel eine Sekunde nach dem letzten Tippen wieder genau seine Ausgangsgröße

#### Scenario: Tippen nach einer Pause
- **WHEN** jemand nach mehrfachem schnellem Tippen eine Weile wartet und erneut tippt
- **THEN** hüpft der Titel genauso deutlich wie beim allerersten Tippen

## MODIFIED Requirements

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
