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

### Requirement: Formate für alle Browser
Das Spiel SHALL jede Tondatei in einem Format anbieten, das Safari auf iOS abspielt (AAC in `.m4a`), und zusätzlich in `.ogg`; geladen wird das erste Format, das das Gerät unterstützt.

#### Scenario: Safari auf dem iPhone
- **WHEN** das Gerät kein Ogg Vorbis abspielen kann
- **THEN** lädt das Spiel die `.m4a`-Datei jedes Effekts und Loops, und kein Sound wird übersprungen

#### Scenario: Größe der Loops
- **WHEN** die Inhaltsprüfung läuft
- **THEN** ist jede Loop-Datei höchstens 200 KB groß und die Summe unter `public/assets/` höchstens 1,5 MB

### Requirement: Entsperren auf Mobilgeräten
Das Spiel SHALL den Audio-Kontext bei jeder Eingabe erneut zu starten versuchen, solange er nicht läuft, auch nach einer Unterbrechung durch das Betriebssystem.

#### Scenario: Erster Tipp am iPhone
- **WHEN** der Spieler zum ersten Mal tippt und der Ton an ist
- **THEN** läuft der Audio-Kontext danach (`running`), und ein gewünschter Loop spielt hörbar

#### Scenario: Erster Versuch scheitert
- **WHEN** der Kontext nach dem ersten Tipp noch nicht läuft
- **THEN** versucht das Spiel es beim nächsten Tipp erneut

#### Scenario: Rückkehr nach Unterbrechung
- **WHEN** der Kontext nach Anruf oder App-Wechsel `suspended` oder `interrupted` ist und der Spieler wieder tippt
- **THEN** läuft der Kontext wieder und der gewünschte Loop spielt weiter

### Requirement: Echter Zustand im Test-Hook
Der Test-Hook SHALL den Zustand des Audio-Kontexts und die tatsächliche Wiedergabe des Loops melden, nicht nur die gewünschte.

#### Scenario: Prüfung im Browser-Test
- **WHEN** ein Browser-Test ein Level startet und einmal tippt
- **THEN** meldet der Hook `contextState: running` und einen spielenden Loop des Lebensbereichs

### Requirement: Ton-Diagnose am Gerät
Das Spiel SHALL mit dem Parameter `?tondiagnose` eine kleine Zeile mit Kontext-Zustand, gewähltem Format und Zahl der geladenen Sounds anzeigen; ohne Parameter erscheint sie nie.

#### Scenario: Diagnose an
- **WHEN** die Seite mit `?tondiagnose` geöffnet wird
- **THEN** zeigt sie die Diagnosezeile mit Texten aus `de.json` und aktualisiert sie bei jeder Zustandsänderung
