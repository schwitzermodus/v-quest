# lexicon Specification

## Purpose

Das Lexikon sammelt alle Wissenskarten, die jemand im Spiel gesehen hat, in der Reihenfolge des ersten Sehens. Es ist vom Pfad aus erreichbar, blättert statt zu scrollen und zeigt jede Karte erneut mit ihrer Quelle.

## Requirements

### Requirement: Lexikon aller gesehenen Karten
Das Lexikon SHALL jede bisher gesehene Wissenskarte genau einmal zeigen, in der Reihenfolge des ersten Sehens, mit Titel und Thema. Es MUST nur Karten zeigen, zu denen es einen Datensatz gibt. Es MUST sich ohne Neuladen aktualisieren und nach einem Neuladen dieselben Karten zeigen. Die Gesamtzahl MUST sichtbar sein.

#### Scenario: Karten nach dem Spiel
- **WHEN** im Platzhalter-Spiel „2 Sterne, ein Fehler“ gespielt wurde und jemand das Lexikon öffnet
- **THEN** zeigt es genau die Karte `whey-is-milk`

#### Scenario: Reihenfolge
- **WHEN** zuerst `vegan-label` und danach `whey-is-milk` gesehen wurden
- **THEN** zeigt das Lexikon `vegan-label` vor `whey-is-milk`

#### Scenario: Nach dem Neuladen
- **WHEN** laut gespeichertem Spielstand `whey-is-milk` gesehen wurde, die Seite neu geladen und das Lexikon geöffnet wird
- **THEN** zeigt es `whey-is-milk`

#### Scenario: Unbekannte Karte im Spielstand
- **WHEN** der Spielstand `whey-is-milk` und eine Karte nennt, die es im Inhalt nicht gibt
- **THEN** zeigt das Lexikon sie nicht, ohne Fehler
- **AND** nennen die Zahl im Lexikon und die Zahl auf der Schaltfläche des Pfads beide „1 Karte“

### Requirement: Leeres Lexikon
Ist noch keine Karte gesehen, SHALL das Lexikon einen freundlichen Satz zeigen, der erklärt, dass hier die unterwegs entdeckten Karten landen, und sonst keine Einträge.

#### Scenario: Neuer Spielstand
- **WHEN** das Lexikon bei neuem Spielstand geöffnet wird
- **THEN** zeigt es den Satz für das leere Lexikon und die Zahl 0

### Requirement: Seiten statt Scrollen
Das Lexikon SHALL höchstens 6 Karten je Seite zeigen und bei mehr Karten die Schaltflächen „‹ Zurück“ und „Weiter ›“ zum Blättern anbieten, mit der Anzeige „Seite 1 von 3“. Nur sinnvolle Richtungen MUST bedienbar sein. Die Seite MUST nicht scrollen.

#### Scenario: Eine Seite
- **WHEN** 4 Karten gesehen wurden
- **THEN** zeigt das Lexikon alle vier ohne Blätter-Schaltflächen

#### Scenario: Mehrere Seiten
- **WHEN** 14 Karten gesehen wurden
- **THEN** zeigt die erste Seite 6 Karten und „Seite 1 von 3“, die dritte Seite 2 Karten
- **AND** ist „Weiter ›“ auf der letzten Seite und „‹ Zurück“ auf der ersten nicht bedienbar

### Requirement: Karte im Lexikon öffnen
Ein Tipp auf einen Eintrag SHALL die Karte als Vollbild öffnen, mit Titel, Text und Quellentitel. Schließen per „Alles klar“ oder Zurück des Browsers MUST zur selben Lexikon-Seite zurückführen. Die Anzeige „Neu im Lexikon“ MUST hier fehlen.

#### Scenario: Karte öffnen und schließen
- **WHEN** jemand im Lexikon auf einen Eintrag tippt und danach im Browser Zurück wählt
- **THEN** zeigt das Spiel wieder das Lexikon mit derselben Seite

### Requirement: Lexikon vom Pfad erreichbar
Der Level-Pfad SHALL eine Schaltfläche zum Lexikon mit der Zahl der gesehenen Karten zeigen. Zurück-Schaltfläche, Zurück-Taste und Zurück-Wischgeste MUST vom Lexikon zum Pfad führen. Ein Neuladen im Lexikon SHALL auf der Stufenwahl starten.

#### Scenario: Hin und zurück
- **WHEN** jemand auf dem Pfad auf die Lexikon-Schaltfläche tippt und im Browser Zurück wählt
- **THEN** erscheint der Pfad

#### Scenario: Zahl auf der Schaltfläche
- **WHEN** zwei Karten gesehen wurden
- **THEN** nennt die Schaltfläche „2 Karten“, bei einer Karte „1 Karte“

### Requirement: Lexikon lesbar auf dem Smartphone
Alle Texte des Lexikons und seiner Kartenansicht SHALL mindestens 32 Spielpixel groß sein, in ihrer Fläche liegen und nicht überlappen; alle Tippflächen MUST mindestens 100 × 100 Spielpixel groß sein, jeweils in einem Fenster von 375 × 635 Pixeln mit und ohne Vorschau-Modus, auch bei voller Seite.

#### Scenario: Alle vorhandenen Karten
- **WHEN** das Lexikon mit allen Karten des Spiels als gesehen in 375 × 635 Pixeln angezeigt wird, ebenso das leere Lexikon
- **THEN** bestehen die Layout-Prüfungen
- **AND** belegt ein Unit-Test der Seitenlogik, dass eine volle Seite mit 6 Einträgen samt Blätter-Schaltflächen in die Fläche passt
