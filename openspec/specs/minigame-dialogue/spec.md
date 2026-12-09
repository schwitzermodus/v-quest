# minigame-dialogue Specification

## Purpose

Das Dialog-Duell „Sonntagsessen bei Mias Eltern“: Jonas pariert in mehreren Runden Fragen und Sprüche am Familientisch mit einer von drei Antworten; ein Stimmungsbalken, eine Bedenkzeit und die Lebenswerte Beziehungen und Gelassenheit bestimmen Verlauf, Sterne und Wissenskarten.

## Requirements

### Requirement: Ablauf einer Tisch-Runde
Eine Runde SHALL mit einer Einführung beginnen (Stationstitel, Spielregel, Schaltfläche „Los geht’s!“). Erst der Tipp darauf MUST die erste von 5 Runden zeigen (Sprecher, Spruch, drei Antwortfelder, Balken, „Runde x von 5“). Ein Tipp auf ein Feld MUST die Antwort werten, die Reaktion zeigen und die Felder sperren; erst „Weiter“ führt zur nächsten Runde. Nach der fünften Runde MUST ein Banner etwa 1 Sekunde stehen, danach meldet das Spiel genau ein Ergebnis. Ein Doppeltipp MUST nur einmal zählen.

#### Scenario: Einführung
- **WHEN** jemand Station 4 von Jonas startet
- **THEN** zeigt das Spiel „Sonntagsessen bei Mias Eltern“, die Regel und „Los geht’s!“
- **AND** sind noch kein Spruch und keine Antwort sichtbar

#### Scenario: Start
- **WHEN** jemand auf „Los geht’s!“ tippt
- **THEN** zeigt das Spiel „Runde 1 von 5“, den Sprecher und Spruch der ersten Runde, drei Antwortfelder und den Stimmungsbalken

#### Scenario: Antwort und Reaktion
- **WHEN** jemand in Runde 1 auf ein Antwortfeld tippt
- **THEN** steht die Reaktion der Runde auf diese Antwort, der Balken hat sich geändert, kein Antwortfeld ist mehr antippbar und „Weiter“ erscheint

#### Scenario: Weiter
- **WHEN** jemand nach der Reaktion von Runde 1 auf „Weiter“ tippt
- **THEN** zeigt das Spiel „Runde 2 von 5“ mit neuem Sprecher und Spruch, die Reaktion ist weg

#### Scenario: Doppeltipp
- **WHEN** jemand zweimal schnell auf dasselbe Antwortfeld tippt
- **THEN** ändert sich der Balken genau einmal

#### Scenario: Ende mit Banner
- **WHEN** nach der Reaktion von Runde 5 „Weiter“ angetippt wird
- **THEN** erscheint ein Abschluss-Banner, danach meldet das Spiel genau ein Ergebnis, und der Rahmen zeigt Karten bzw. Ergebnis

#### Scenario: Nochmal
- **WHEN** auf dem Ergebnis-Screen „Nochmal“ gewählt wird
- **THEN** beginnt eine neue Runde mit Einführung und der Startstimmung nach den aktuellen Lebenswerten

### Requirement: Stimmungsbalken
Der Stimmungsbalken SHALL eine ganze Zahl von 0 bis 100 zeigen. Die Startstimmung MUST 40 plus 1 je volle 10 Punkte Beziehungen von Jonas betragen. Eine gewertete Antwort MUST die Stimmung um den `moodChange` der Antwort ändern, jede Änderung MUST auf 0 bis 100 begrenzt werden. Der Balken MUST die Zahl auch als Text zeigen und ohne Farbe allein lesbar sein.

#### Scenario: Startstimmung
- **WHEN** Jonas mit Beziehungen 0, 9, 50 oder 100 die Runde startet
- **THEN** beträgt die Startstimmung 40, 40, 45 bzw. 50

#### Scenario: Antwort mit +20
- **WHEN** bei Stimmung 45 eine Antwort mit `moodChange` +20 gewählt wird
- **THEN** zeigt der Balken 65

#### Scenario: Begrenzung
- **WHEN** bei Stimmung 95 eine Antwort mit +20 gewählt wird und bei Stimmung 10 eine mit −15
- **THEN** zeigt der Balken 100 bzw. 0

### Requirement: Bedenkzeit
Jede Runde SHALL eine Bedenkzeit von 20 Sekunden plus 1 Sekunde je volle 10 Punkte Gelassenheit haben, sichtbar als Restzeit und Streifen. Die Uhr MUST nur laufen, solange die Runde auf eine Antwort wartet. Läuft sie ab, MUST die Stimmung um 10 sinken (Stille), die Reaktion „Stille am Tisch“ erscheinen und weder eine Antwort gewertet noch eine Karte ausgelöst werden. Das Spiel MUST nie enden, bevor alle 5 Runden gespielt sind.

#### Scenario: Zeit nach Gelassenheit
- **WHEN** Jonas mit Gelassenheit 0, 50 oder 100 eine Runde beginnt
- **THEN** beträgt die Bedenkzeit 20, 25 bzw. 30 Sekunden

#### Scenario: Uhr steht in der Reaktion
- **WHEN** nach einer Antwort 60 Sekunden vergehen, ohne dass jemand „Weiter“ tippt
- **THEN** bleibt die Reaktion stehen, die Stimmung unverändert, und es zählt kein Patzer mehr

#### Scenario: Zeit abgelaufen
- **WHEN** in einer Runde die Bedenkzeit ohne Antwort abläuft
- **THEN** sinkt die Stimmung um 10, die Reaktion „Stille am Tisch“ erscheint, die Felder sind gesperrt, und „Weiter“ führt zur nächsten Runde

#### Scenario: Pause
- **WHEN** jemand in einer Runde pausiert, 30 Sekunden wartet und fortsetzt
- **THEN** ist die Restzeit unverändert

### Requirement: Sterne aus der Endstimmung
Die Sterne SHALL aus der Stimmung nach Runde 5 folgen: ab 90 ergeben 3 Sterne, ab 65 2 Sterne, ab 40 1 Stern, darunter 0 Sterne.

#### Scenario: Gelungenes Essen
- **WHEN** die Runde mit Stimmung 90 oder höher endet
- **THEN** ergibt sie 3 Sterne

#### Scenario: Gut
- **WHEN** die Runde mit Stimmung 65 bis 89 endet
- **THEN** ergibt sie 2 Sterne

#### Scenario: Geht so
- **WHEN** die Runde mit Stimmung 40 bis 64 endet
- **THEN** ergibt sie 1 Stern

#### Scenario: Holprig
- **WHEN** die Runde mit Stimmung unter 40 endet
- **THEN** ergibt sie 0 Sterne

#### Scenario: Nur ausweichend
- **WHEN** Jonas mit Beziehungen 50 in allen 5 Runden die ausweichende Antwort (0) wählt
- **THEN** endet die Runde mit Stimmung 45 und 1 Stern

#### Scenario: Immer freundlich
- **WHEN** Jonas mit Beziehungen 50 in allen 5 Runden die freundlich-souveräne Antwort (+20) wählt
- **THEN** endet die Runde mit Stimmung 100 und 3 Sternen

### Requirement: Beziehungen und Gelassenheit im Ergebnis
Das Ergebnis SHALL nur Beziehungen und Gelassenheit ändern, um −5, 0 oder +5. Beziehungen: +5 bei 3 Sternen, −5 bei 0 Sternen, sonst 0. Gelassenheit: +5 bei 0 Patzern, −5 ab 2 Patzern, sonst 0; ein Patzer ist eine Antwort mit negativem `moodChange` oder eine abgelaufene Bedenkzeit. Budget MUST sich nie ändern. Eine Änderung 0 MUST im Ergebnis fehlen.

#### Scenario: Rundum gelungen
- **WHEN** die Runde mit 3 Sternen und 0 Patzern endet
- **THEN** meldet das Ergebnis Beziehungen +5 und Gelassenheit +5 und keine Änderung des Budgets

#### Scenario: Holpriger Abend
- **WHEN** die Runde mit 0 Sternen und 3 Patzern endet
- **THEN** meldet das Ergebnis Beziehungen −5 und Gelassenheit −5

#### Scenario: Ein Patzer
- **WHEN** die Runde mit 2 Sternen und 1 Patzer endet
- **THEN** meldet das Ergebnis keine Lebenswert-Änderung

#### Scenario: Stille zählt als Patzer
- **WHEN** die Bedenkzeit in zwei Runden abläuft und sonst die ausweichende Antwort gewählt wird
- **THEN** meldet das Ergebnis Gelassenheit −5

### Requirement: Wissenskarten nach negativen Antworten
Das Ergebnis SHALL genau die Karten der gewählten Antworten mit negativem `moodChange` enthalten, die in den Dialogdaten eine Karte haben, in der Reihenfolge des Auftretens und je Karte einmal. Freundliche und ausweichende Antworten und Stille MUST keine Karte auslösen.

#### Scenario: Proteinfrage verpatzt
- **WHEN** in der Runde des Onkels die belehrende Antwort gewählt wird und sonst keine negative
- **THEN** enthält das Ergebnis genau die Karte `plant-protein`

#### Scenario: Beide Wissensrunden verpatzt
- **WHEN** erst in der Runde des Onkels, dann in der Runde der Tante die belehrende Antwort gewählt wird
- **THEN** enthält das Ergebnis `plant-protein` und `b12-supplement` in dieser Reihenfolge

#### Scenario: Fehlerfrei
- **WHEN** die Runde ohne negative Antwort endet
- **THEN** ist die Kartenliste leer

### Requirement: Abbruch im Dialog-Duell
Zurück-Schaltfläche, Zurück-Taste und Zurück-Wischgeste SHALL in Einführung, jeder Runde, jeder Reaktion und Abschluss-Banner zum Pfad führen, ohne Sterne, Lebenswerte oder Karten zu verbuchen.

#### Scenario: Abbruch nach negativer Antwort
- **WHEN** jemand in Runde 2 die belehrende Antwort wählt und im Browser Zurück wählt
- **THEN** zeigt das Spiel den Pfad, und Sterne, Lebenswerte, gesehene Karten und gespeicherter Spielstand sind unverändert

### Requirement: Pause im Dialog-Duell
Eine Pause-Schaltfläche und die Auto-Pause (Wechsel von Tab oder App) SHALL die Bedenkzeit in der Phase der offenen Antwort anhalten und die Felder ausblenden, damit die Antwort nicht in Ruhe gelesen werden kann; „Weiter geht’s“ MUST sie fortsetzen. In Einführung, Reaktion und Banner MUST es keine Pause geben.

#### Scenario: Pause blendet Felder aus
- **WHEN** jemand in einer offenen Runde pausiert
- **THEN** zeigt das Spiel das Pause-Panel, und Spruch und Antworten sind nicht mehr sichtbar und nicht antippbar

#### Scenario: Auto-Pause
- **WHEN** der Browser-Tab in einer offenen Runde in den Hintergrund wechselt
- **THEN** steht die Uhr, bis jemand „Weiter geht’s“ tippt

### Requirement: Darstellung der Runde
Jede Runde SHALL den Sprecher als Namens-Schild mit Farbpunkt, den Spruch in einer gezeichneten Karte und drei gleich große Antwortfelder untereinander zeigen. Farbe, Form, Größe und Lage eines offenen Feldes MUST NOT verraten, welche Antwort freundlich ist. Es MUST keine Emojis, Tiere, Marken oder Asset-Bilder geben.

#### Scenario: Gleiche Felder
- **WHEN** die erste Runde vor dem ersten Tipp angezeigt wird
- **THEN** sehen die drei Antwortfelder bis auf den Text gleich aus

### Requirement: Dialog-Duell lesbar auf dem Smartphone
Texte MUST mindestens 32 Spielpixel groß sein, in ihrer Fläche liegen, nicht überlappen und in Antworten höchstens drei Zeilen füllen. Felder und Schaltflächen MUST mindestens 100 × 100 Spielpixel Tippfläche und 20 Spielpixel Lücke haben; die Seite MUST nicht scrollen.

#### Scenario: Alle Runden bei 375 × 635
- **WHEN** jede Runde (offen, mit Reaktion, mit Stille, in Pause) in einem Fenster von 375 × 635 Pixeln angezeigt wird, mit und ohne Vorschau-Modus
- **THEN** bestehen die Layout-Prüfungen für Schrift (mindestens 15 Bildschirmpixel), Tippflächen (mindestens 44 Bildschirmpixel), Lage in der Fläche und Überlappung

#### Scenario: Feste Ansichten bei 375 × 635
- **WHEN** Einführung und Abschluss-Banner in einem Fenster von 375 × 635 Pixeln angezeigt werden, mit und ohne Vorschau-Modus
- **THEN** bestehen die Layout-Prüfungen

### Requirement: Feste Reihenfolge per Startwert
Die Reihenfolge der drei Antworten je Runde SHALL allein aus dem Startwert und den Dialogdaten folgen; die Reihenfolge der Runden MUST immer der der Dialogdaten entsprechen. Der Startwert MUST für Spielende unsichtbar sein und Regeln, Sterne und Speicher nicht ändern.

#### Scenario: Gleicher Startwert
- **WHEN** zwei Runden mit `seed=7` gestartet werden
- **THEN** erscheinen die Antworten in jeder Runde in derselben Reihenfolge

#### Scenario: Verschiedene Startwerte
- **WHEN** Runden mit den Startwerten 1 bis 20 gestartet werden
- **THEN** kommen in der ersten Runde mindestens zwei verschiedene Reihenfolgen vor, und jede Runde zeigt alle drei Antworten

### Requirement: Zustand des Dialog-Duells im Test-Hook
Der nur lesende Test-Hook SHALL Art `dialogue`, Phase, Startwert, aktuelle Runde (Nummer, ID, Anzahl, Sprecher), Stimmung, Restzeit in Millisekunden, Patzer, Endgrund, Art der Reaktion (Antwort oder Stille) und die Felder der Runde (Antwort-ID, `moodChange`, Fläche, Zustand) melden, bei jedem Ereignis. Spielende sehen davon nichts.

#### Scenario: Felder im Hook
- **WHEN** die zweite Runde angezeigt wird
- **THEN** nennt der Hook „Runde 2 von 5“, die ID der Runde und jedes seiner drei Felder mit Antwort-ID, `moodChange`, Fläche und Zustand

#### Scenario: Durchspielen nach Hook
- **WHEN** ein E2E-Test mit einem Spielstand mit 1 Stern an Station 1 bis 3 und Beziehungen und Gelassenheit 50 in jeder Runde die als freundlich gemeldete Antwort antippt und „Weiter“ tippt
- **THEN** endet das Spiel mit Stimmung 100, 3 Sternen, Beziehungen +5, Gelassenheit +5 und ohne Karte
