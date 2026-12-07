# Spec Delta

## MODIFIED Requirements

### Requirement: Gemeinsame Minispiel-Schnittstelle
Jedes Minispiel SHALL Leveldaten, die aktuellen Lebenswerte der Figur und einen Startwert für Zufall als Eingabe erhalten und genau ein Ergebnis liefern, bestehend aus Sternen (0 bis 3), Lebenswert-Änderungen und den IDs der ausgelösten Wissenskarten (leer erlaubt). Ein Minispiel MUST NOT Spielstand, Speicher oder Navigation selbst ändern; es meldet sein Ergebnis nur an den Rahmen. Zufall MUST ausschließlich aus dem Startwert der Eingabe kommen.

#### Scenario: Eingabe
- **WHEN** der Rahmen ein Minispiel für `jonas-01` startet und Jonas Beziehungen 70, Budget 45 und Gelassenheit 0 hat
- **THEN** erhält das Minispiel das Level `jonas-01`, die Lebenswerte 70, 45 und 0 und einen Startwert

#### Scenario: Startwert aus der Adresse
- **WHEN** die Adresse `seed=7` enthält und der Rahmen ein Minispiel zweimal hintereinander startet (auch über „Nochmal“)
- **THEN** erhält das Minispiel beide Male den Startwert 7

#### Scenario: Zufälliger Startwert
- **WHEN** die Adresse keinen gültigen `seed` enthält
- **THEN** erhält das Minispiel je Start einen zufälligen Startwert, eine ganze Zahl von 0 bis 4294967295

#### Scenario: Ergebnis ohne Fehler
- **WHEN** ein Minispiel mit 3 Sternen, Budget −5 und ohne Karten endet
- **THEN** erhält der Rahmen genau dieses Ergebnis mit leerer Kartenliste

#### Scenario: Minispiel bucht nicht selbst
- **WHEN** der Quelltext von `src/minigames` einschließlich aller Unterordner geprüft wird
- **THEN** importiert er weder `src/session` noch `bookResult` noch den lokalen Speicher, und er nutzt kein `Math.random`

### Requirement: Registry der Minispiele
Das Spiel SHALL jeder Mechanik höchstens ein Minispiel zuordnen. Das Antippen einer offenen Station, deren Mechanik ein Minispiel hat, MUST dieses Minispiel direkt starten (Ausnahme: Vorschau-Modus, siehe `preview-mode`). Hat die Mechanik keines, MUST das „Kommt bald!“-Overlay erscheinen. Registriert ist das Minispiel für Reaktion & Geschick; Such- & Wimmelbild, Puzzle & Kombinieren, Dialog-Duell und Quiz haben noch keines.

#### Scenario: Station mit Minispiel
- **WHEN** für die Mechanik Reaktion & Geschick ein Minispiel registriert ist und jemand ohne Vorschau-Modus auf die offene Station 1 tippt
- **THEN** startet das Minispiel für `jonas-01` ohne Overlay

#### Scenario: Registrierte Mechaniken
- **WHEN** das Spiel die Registry für alle Mechaniken abfragt
- **THEN** liefert sie für Reaktion & Geschick das Wocheneinkauf-Minispiel und für alle anderen Mechaniken keines

#### Scenario: Station ohne Minispiel
- **WHEN** für die Mechanik kein Minispiel registriert ist und jemand auf die offene Station tippt
- **THEN** erscheint das „Kommt bald!“-Overlay

#### Scenario: Quiz-Station
- **WHEN** jemand auf die offene Quiz-Station tippt, solange keine Quiz-Station gebaut ist
- **THEN** erscheint das „Kommt bald!“-Overlay mit dem Quiz-Text

### Requirement: Navigation im Spiel
Das Starten eines Minispiels SHALL einen Verlaufseintrag synchron im Tipp anlegen; beim Start aus einem Overlay („Rahmen ausprobieren“, „Spiel starten“) MUST er den Overlay-Eintrag ersetzen. Zurück-Schaltfläche, -Taste und -Wischgeste MUST aus Spiel, Wissenskarte und Ergebnis-Screen genau einen Schritt zum Pfad führen, ohne wirkungslose Zwischenschritte. Nach einem Neuladen im Spiel SHALL das Spiel auf der Stufenwahl starten.

#### Scenario: Wischgeste auf dem Ergebnis
- **WHEN** der Ergebnis-Screen angezeigt wird und jemand im Browser Zurück wählt
- **THEN** zeigt das Spiel den Pfad und das Ergebnis bleibt verbucht

#### Scenario: Zurück aus dem Platzhalter
- **WHEN** jemand in der Vorschau über „Rahmen ausprobieren“ das Platzhalter-Spiel startet und im Browser einmal Zurück wählt
- **THEN** zeigt das Spiel den Pfad, nicht das Overlay
- **AND** führt ein zweites Zurück wie gewohnt vom Pfad zur Stufenwahl

#### Scenario: Zurück aus dem echten Spiel in der Vorschau
- **WHEN** jemand in der Vorschau über „Spiel starten“ den Wocheneinkauf startet und im Browser einmal Zurück wählt
- **THEN** zeigt das Spiel den Pfad, nicht das Overlay
- **AND** führt ein zweites Zurück vom Pfad zur Stufenwahl

#### Scenario: Neuladen im Spiel
- **WHEN** jemand im laufenden Minispiel die Seite neu lädt und danach im Browser Zurück wählt
- **THEN** zeigt das Spiel nach dem Neuladen die Stufenwahl
- **AND** verlässt das erste Zurück das Spiel zur vorher besuchten Seite

#### Scenario: Doppeltes Tippen
- **WHEN** jemand zweimal schnell auf „Weiter“ des Ergebnis-Screens tippt
- **THEN** zeigt das Spiel den Pfad, nicht die Stufenwahl
