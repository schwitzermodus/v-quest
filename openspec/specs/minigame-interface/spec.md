# minigame-interface Specification

## Purpose

Alle Minispiele teilen eine Schnittstelle: Sie bekommen Leveldaten und Lebenswerte und liefern ein Ergebnis aus Sternen, Lebenswert-Änderungen und Wissenskarten. Prüfen, Verbuchen und Navigation übernimmt der Rahmen, nie das Minispiel selbst.

## Requirements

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

### Requirement: Rahmen prüft und verbucht das Ergebnis
Der Rahmen SHALL ein gemeldetes Ergebnis vor dem Verbuchen prüfen: gültige Sterne, gültige Lebenswert-Änderungen und nur Karten-IDs, zu denen es einen Datensatz gibt. Ein gültiges Ergebnis MUST über das `bookResult` des Spielkerns mit Sternen, Lebenswert-Änderungen und Karten gemeinsam verbucht werden, sobald das Minispiel endet. Ein ungültiges oder abgelehntes Ergebnis MUST als Ganzes verworfen werden, ohne dass sich Spielstand oder Speicher ändern.

#### Scenario: Verbuchen beim Spielende
- **WHEN** ein Minispiel für `jonas-01` mit 2 Sternen, Budget −5 und der Karte `whey-is-milk` endet
- **THEN** hat Jonas an Station 1 2 Sterne und Budget 45
- **AND** steht `whey-is-milk` im gespeicherten Spielstand unter den gesehenen Karten
- **AND** das alles, bevor die Karte oder das Ergebnis angezeigt wird

#### Scenario: Unbekannte Karte
- **WHEN** ein Minispiel mit der Karten-ID `gibt-es-nicht` endet
- **THEN** wird nichts verbucht und nichts gespeichert
- **AND** erscheint ein freundlicher Hinweis mit einem Weg zurück zum Pfad
- **AND** erscheint kein Konsolenfehler, nur eine Warnung für die Entwicklung

#### Scenario: Ungültige Sterne
- **WHEN** ein Minispiel mit 4 Sternen endet
- **THEN** wird nichts verbucht und nichts gespeichert, und der freundliche Hinweis erscheint

#### Scenario: Vom Spielkern abgelehnt
- **WHEN** der Spielkern das Ergebnis ablehnt, etwa weil die Station gesperrt ist
- **THEN** ändert sich der Spielstand nicht und der freundliche Hinweis erscheint

### Requirement: Abbruch verbucht nichts
Verlässt jemand ein laufendes Minispiel über die Zurück-Schaltfläche, die Zurück-Taste oder die Zurück-Wischgeste des Browsers, SHALL das Spiel zum Pfad zurückkehren, ohne Sterne, Lebenswerte oder Karten zu verbuchen.

#### Scenario: Zurück im Spiel
- **WHEN** ein Minispiel läuft und jemand im Browser Zurück wählt
- **THEN** zeigt das Spiel den Pfad und Sterne, Lebenswerte, gesehene Karten und gespeicherter Spielstand sind unverändert

### Requirement: Registry der Minispiele
Das Spiel SHALL jeder Mechanik höchstens ein Minispiel zuordnen. Das Antippen einer offenen Station, deren Mechanik ein Minispiel hat, MUST dieses Minispiel direkt starten (Ausnahme: Vorschau-Modus, siehe `preview-mode`). Hat die Mechanik keines, MUST das „Kommt bald!“-Overlay erscheinen. Registriert sind die Minispiele für Reaktion & Geschick, Such- & Wimmelbild, Puzzle & Kombinieren, Dialog-Duell und Quiz.

#### Scenario: Station mit Minispiel
- **WHEN** für die Mechanik Reaktion & Geschick ein Minispiel registriert ist und jemand ohne Vorschau-Modus auf die offene Station 1 tippt
- **THEN** startet das Minispiel für `jonas-01` ohne Overlay

#### Scenario: Station 2 mit Minispiel
- **WHEN** Jonas an Station 1 1 Stern hat und jemand ohne Vorschau-Modus auf die offene Station 2 tippt
- **THEN** startet das Such-Minispiel für `jonas-02` ohne Overlay

#### Scenario: Station 3 mit Minispiel
- **WHEN** Jonas an Station 1 und Station 2 je 1 Stern hat und jemand ohne Vorschau-Modus auf die offene Station 3 tippt
- **THEN** startet das Puzzle-Minispiel für `jonas-03` ohne Overlay

#### Scenario: Station 4 mit Minispiel
- **WHEN** Jonas an Station 1 bis Station 3 je 1 Stern hat und jemand ohne Vorschau-Modus auf die offene Station 4 tippt
- **THEN** startet das Dialog-Minispiel für `jonas-04` ohne Overlay

#### Scenario: Quiz-Station
- **WHEN** Jonas an Station 1 bis Station 4 je 1 Stern hat und jemand ohne Vorschau-Modus auf die offene Station 5 tippt
- **THEN** startet das Quiz für `jonas-05` ohne Overlay

#### Scenario: Registrierte Mechaniken
- **WHEN** das Spiel die Registry für alle Mechaniken abfragt
- **THEN** liefert sie für Reaktion & Geschick das Wocheneinkauf-Minispiel, für Such- & Wimmelbild das Minispiel „Das Kleingedruckte“, für Puzzle & Kombinieren das Minispiel „Kuchen ohne Ei“, für Dialog-Duell das Minispiel „Sonntagsessen bei Mias Eltern“ und für Quiz die Quiz-Station „Die erste Woche“

#### Scenario: Station ohne Minispiel
- **WHEN** für die Mechanik kein Minispiel registriert ist (etwa in einem Test mit einer leeren Registry) und jemand auf die offene Station tippt
- **THEN** erscheint das „Kommt bald!“-Overlay

### Requirement: Platzhalter-Minispiel nur in der Vorschau
Das Spiel SHALL ein Platzhalter-Minispiel enthalten, das die echte Schnittstelle benutzt und nur im Vorschau-Modus erreichbar ist. Es MUST deutlich als Platzhalter gekennzeichnet sein und vier Knöpfe zeigen: 3 Sterne fehlerfrei, 2 Sterne mit einem Fehler, 1 Stern mit zwei Fehlern, 0 Sterne mit drei Fehlern.

#### Scenario: Nicht ohne Vorschau
- **WHEN** jemand das Spiel ohne `vorschau` in der Adresse öffnet und durch alle Ansichten spielt
- **THEN** erscheint nirgends ein Platzhalter-Minispiel oder ein Knopf dafür

#### Scenario: Kennzeichnung
- **WHEN** das Platzhalter-Minispiel läuft
- **THEN** zeigt es den Hinweis „Platzhalter: nur ein Test des Rahmens, kein echtes Spiel“ sowie das Abzeichen „Vorschau“

#### Scenario: Adresse mit Platzhalter ohne Vorschau
- **WHEN** ein Verlaufseintrag des Platzhalters im Browser erreicht wird (etwa per Vorwärts), obwohl `vorschau` nicht in der Adresse steht
- **THEN** zeigt das Spiel den Pfad und startet nichts

### Requirement: Ergebnis des Platzhalter-Minispiels
Ein Knopf des Platzhalters SHALL das Spiel mit dieser Sternzahl und den Lebenswert-Änderungen (Sterne − 1) × 5 für die betroffenen Lebenswerte der Station beenden. Je Fehler MUST es der Reihe nach eine der vorhandenen Beispielkarten auslösen (`whey-is-milk`, `vegan-label` und, falls vorhanden, `b12-supplement`), höchstens so viele, wie es Beispielkarten gibt.

#### Scenario: Zwei Fehler
- **WHEN** im Platzhalter für `jonas-01` bei neuem Spielstand „1 Stern, zwei Fehler“ gewählt wird
- **THEN** werden 1 Stern, Budget 50 und Gelassenheit 50 verbucht und die Karten `whey-is-milk` und `vegan-label` ausgelöst

#### Scenario: Weniger Beispielkarten als Fehler
- **WHEN** es nur zwei Beispielkarten gibt und im Platzhalter „0 Sterne, drei Fehler“ gewählt wird
- **THEN** werden genau diese zwei Karten ausgelöst

#### Scenario: Ohne Fehler
- **WHEN** im Platzhalter „3 Sterne, fehlerfrei“ gewählt wird
- **THEN** werden keine Karten ausgelöst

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
