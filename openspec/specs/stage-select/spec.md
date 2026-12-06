# stage-select Specification

## Purpose

Die Stufenwahl auf der Startszene zeigt alle fünf Figuren des Freundeskreises und führt zur Figur, die spielbar ist. Nicht verfügbare Figuren bleiben sichtbar und antworten freundlich, statt in eine Sackgasse zu führen.

## Requirements

### Requirement: Fünf Figuren auf der Stufenwahl
Die Startszene SHALL alle fünf Figuren als Karten in aufsteigender Stufenreihenfolge zeigen. Jede Karte MUST Name, Stufe mit Stufenbezeichnung und Kurzbeschreibung der Figur aus `locales/de.json` sowie die Farbe der Figur zeigen. Alle fünf Karten MUST ohne Scrollen vollständig sichtbar sein.

#### Scenario: Reihenfolge und Inhalt
- **WHEN** die Startszene erscheint
- **THEN** zeigt sie die Karten von Tom, Mia, Jonas, Aylin und Helga in dieser Reihenfolge von oben nach unten
- **AND** zeigt die Karte von Jonas „Jonas“, „Stufe 3 · Im Umstieg“ und „31, IT-Berater, plant alles in Listen“

#### Scenario: Alles sichtbar auf dem Smartphone
- **WHEN** die Startszene in einem Fenster von 375 × 812 Pixeln läuft
- **THEN** liegen alle fünf Karten vollständig innerhalb des Spielfelds und die Seite scrollt nicht

### Requirement: Verfügbarkeit erkennbar
Die Karte jeder nicht verfügbaren Figur SHALL gedämpft dargestellt und mit dem Text „Bald verfügbar“ gekennzeichnet sein. Die Karte der verfügbaren Figur MUST hervorgehoben sein und einen Hinweis zum Losspielen tragen.

#### Scenario: Nur Jonas spielbar
- **WHEN** die Startszene erscheint
- **THEN** tragen die Karten von Tom, Mia, Aylin und Helga „Bald verfügbar“
- **AND** trägt die Karte von Jonas „Los geht’s“ und keine Kennzeichnung „Bald verfügbar“

### Requirement: Hinweis bei nicht verfügbarer Figur
Das Antippen einer nicht verfügbaren Figur SHALL einen kurzen, freundlichen Hinweis mit dem Namen der Figur zeigen und auf der Startszene bleiben. Der Hinweis MUST nach spätestens 3 Sekunden oder beim nächsten Antippen verschwinden.

#### Scenario: Tom antippen
- **WHEN** jemand auf die Karte von Tom tippt
- **THEN** erscheint ein Hinweis, der „Tom“ enthält
- **AND** bleibt die Startszene angezeigt

#### Scenario: Hinweis verschwindet
- **WHEN** der Hinweis zu Tom erscheint und niemand weiter tippt
- **THEN** ist er nach spätestens 3 Sekunden nicht mehr sichtbar

#### Scenario: Andere Figur antippen
- **WHEN** der Hinweis zu Tom sichtbar ist und jemand auf die Karte von Helga tippt
- **THEN** ist genau ein Hinweis sichtbar, und er enthält „Helga“

### Requirement: Wechsel zum Pfad der verfügbaren Figur
Das Antippen der verfügbaren Figur SHALL innerhalb von 1 Sekunde den Level-Pfad dieser Figur zeigen. Mehrfaches schnelles Antippen MUST genau einen Wechsel auslösen.

#### Scenario: Jonas antippen
- **WHEN** jemand auf die Karte von Jonas tippt
- **THEN** erscheint innerhalb von 1 Sekunde der Level-Pfad von Jonas

#### Scenario: Doppeltes Antippen
- **WHEN** jemand zweimal schnell hintereinander auf die Karte von Jonas tippt und danach einmal Zurück wählt
- **THEN** erscheint wieder die Stufenwahl
