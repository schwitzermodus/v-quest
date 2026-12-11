# game-audio Specification

## Purpose

Kurze Effekte und ruhige Loops je Lebensbereich geben Rückmeldung und Stimmung; der Ton ist jederzeit abschaltbar und startet erst nach der ersten Eingabe.

## Requirements

### Requirement: Effekte für Rückmeldungen
Das Spiel SHALL bei Treffer, Fehler, Stern-Vergabe und Tippen auf Schaltflächen je einen kurzen Effekt (höchstens 1,5 s) abspielen, solange der Ton nicht abgeschaltet ist.

#### Scenario: Treffer und Fehler
- **WHEN** ein Minispiel (Reaktion, Wimmelbild, Puzzle, Dialog) oder die Quiz-Station über die gemeinsame Rückmeldung von `sceneUi` ein positives beziehungsweise negatives Feedback meldet und der Ton an ist
- **THEN** wird der Effekt `hit` beziehungsweise `miss` genau einmal je Rückmeldung ausgelöst

#### Scenario: Tippen auf Schaltflächen
- **WHEN** eine Schaltfläche (nicht der Ton-Schalter) getippt wird und der Ton an ist
- **THEN** wird der Effekt `tap` genau einmal je Tipp ausgelöst, beim Ton-Schalter selbst keiner

#### Scenario: Sterne im Ergebnis
- **WHEN** der Ergebnis-Screen mit 1 bis 3 Sternen erscheint
- **THEN** wird der Effekt `star` genau einmal je vergebenem Stern ausgelöst, bei 0 Sternen keiner

### Requirement: Loop pro Lebensbereich
Das Spiel SHALL während eines Levels einen ruhigen Loop seines Lebensbereichs abspielen (Lautstärke 0,3) und beim Verlassen des Levels beenden.

#### Scenario: Level starten und verlassen
- **WHEN** Level 1 „Der große Wocheneinkauf“ startet und später verlassen wird
- **THEN** läuft der Loop „Einkaufen“ ab dem Start und stoppt beim Verlassen

#### Scenario: Gleicher Bereich in Folge
- **WHEN** nach Level 1 Level 2 (ebenfalls Einkaufen) startet
- **THEN** wird der Loop nicht neu gestartet, sondern läuft weiter

#### Scenario: Quiz-Station
- **WHEN** die Quiz-Station startet
- **THEN** läuft kein Loop

### Requirement: Ton abschaltbar
Das Spiel SHALL auf allen Szenen einen Ton-Schalter (Tippfläche mindestens 100 × 100 Spielpixel) anzeigen, der Effekte und Loops stummschaltet; der Zustand SHALL einen Neustart überdauern.

#### Scenario: Stummschalten
- **WHEN** der Ton-Schalter getippt wird, während ein Loop läuft
- **THEN** verstummen Loop und alle weiteren Effekte sofort, und der Schalter zeigt „Ton aus“

#### Scenario: Zustand nach Neuladen
- **WHEN** der Ton abgeschaltet wurde und die Seite neu geladen wird
- **THEN** bleibt der Ton aus, und es wird kein Klang abgespielt

#### Scenario: Speicher nicht verfügbar
- **WHEN** localStorage nicht beschreibbar ist
- **THEN** funktioniert der Schalter für die laufende Sitzung weiter, ohne Fehlermeldung

### Requirement: Browser-Autoplay und Ladefehler
Das Spiel SHALL Ton erst nach der ersten Nutzereingabe starten und bei einer nicht ladbaren Sounddatei ohne Absturz stumm weiterspielen.

#### Scenario: Vor der ersten Eingabe
- **WHEN** die Startszene erscheint, ohne dass getippt wurde
- **THEN** wird kein Ton abgespielt und es erscheint kein Konsolenfehler

#### Scenario: Datei fehlt
- **WHEN** eine Sounddatei beim Laden einen Fehler liefert
- **THEN** bleibt das Spiel bedienbar, die betroffene Wiedergabe entfällt, und es entsteht kein unbehandelter Fehler
