## ADDED Requirements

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
