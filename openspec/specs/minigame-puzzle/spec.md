# minigame-puzzle Specification

## Purpose

Die Mechanik Puzzle & Kombinieren lässt Spielende tierische Zutaten durch passende pflanzliche ersetzen. Am Beispiel von Level 3 „Kuchen ohne Ei“ legt sie fest, wie Ei, Butter und Milch Schritt für Schritt mit begrenztem Geld ersetzt, Fehlgriffe und zu teure Wahl behandelt und Ergebnisse ohne Sackgasse bewertet werden.

## Requirements

### Requirement: Ablauf einer Back-Runde
Eine Runde SHALL mit einer Einführung beginnen (Stationstitel, Spielregel mit Geld in Euro, Schaltfläche „Los geht’s!“). Erst der Tipp darauf MUST das Rezept mit dem ersten Schritt zeigen. Die Runde hat ohne Zeitdruck genau einen Schritt je Zutat des Levels (Kuchen ohne Ei: Ei, Butter, Milch). Nach dem dritten passenden Tipp MUST ein Abschluss-Banner „Der Kuchen duftet!“ etwa 1 Sekunde stehen; danach meldet das Spiel genau ein Ergebnis an den Rahmen. Es MUST keine Uhr und keine Pause geben.

#### Scenario: Einführung
- **WHEN** jemand Station 3 von Jonas mit Budget 50 startet
- **THEN** zeigt das Spiel „Kuchen ohne Ei“, die Regel mit „9 €“ und „Los geht’s!“
- **AND** ist noch kein Rezept und keine Auswahl sichtbar

#### Scenario: Start
- **WHEN** jemand auf „Los geht’s!“ tippt
- **THEN** zeigt das Spiel das Rezept mit den drei leeren Zutaten Ei, Butter und Milch, „Schritt 1 von 3“, „Geld 9 €“, die Frage zum Ei und vier Auswahlfelder

#### Scenario: Ende mit Banner
- **WHEN** im dritten Schritt die passende Zutat gewählt ist
- **THEN** erscheint „Der Kuchen duftet!“, kein Feld ist mehr antippbar
- **AND** meldet das Spiel danach genau ein Ergebnis, und der Rahmen zeigt Karten bzw. Ergebnis

#### Scenario: Nochmal
- **WHEN** auf dem Ergebnis-Screen „Nochmal“ gewählt wird
- **THEN** beginnt eine neue Runde mit Einführung, leerem Rezept und dem Geld nach den aktuellen Lebenswerten

### Requirement: Geld nach Budget
Das Geld der Runde SHALL Grundgeld der Leveldaten (Kuchen ohne Ei: 4 €) plus 1 € je volle 10 Punkte Budget der Eingabe betragen und als „Geld … €“ sichtbar sein. Es MUST nur durch passende Tipps sinken, und zwar um den Preis der gewählten Zutat.

#### Scenario: Budget bestimmt das Geld
- **WHEN** Jonas mit Budget 0, 9, 50, 99 oder 100 die Runde startet
- **THEN** beträgt das Geld 4, 4, 9, 13 bzw. 14 €

#### Scenario: Wirkung der Level davor
- **WHEN** Jonas den Wocheneinkauf mit Budget +5 abgeschlossen hat (Budget 55) und danach Station 3 startet
- **THEN** zeigt die Einführung „9 €“, denn ⌊55 / 10⌋ = 5

### Requirement: Passende Zutat wählen
Jeder Schritt SHALL vier Auswahlfelder zeigen, jedes mit Zutatenname und Preis. Ein Tipp auf eine passende Zutat, die bezahlbar ist, MUST sie ins Rezept setzen, ihren Preis vom Geld abziehen, den Hinweis „Passt: …“ zeigen und zum nächsten Schritt führen. Mehrere Zutaten eines Schritts dürfen passen; sie MUST sich im Preis unterscheiden. Ein Doppeltipp MUST nur einmal zählen. Maus und Touch MUST gleich wirken.

#### Scenario: Apfelmus fürs Ei
- **WHEN** jemand im ersten Schritt bei Geld 9 € auf „Apfelmus“ (1 €) tippt
- **THEN** steht „Apfelmus“ im Rezept beim Ei, das Geld zeigt 8 €, und Schritt 2 „Butter“ erscheint

#### Scenario: Doppeltipp
- **WHEN** jemand zweimal schnell auf „Apfelmus“ tippt
- **THEN** sinkt das Geld genau einmal, und es ist Schritt 2 sichtbar, nicht Schritt 3

### Requirement: Nicht passende Zutat
Ein Tipp auf eine nicht passende Zutat (tierisch, z. B. Quark fürs Ei) SHALL als Fehlgriff zählen: Das Feld wackelt kurz, wird grau und ist danach nicht mehr antippbar, das Geld bleibt, und der freundliche Hinweis „Nicht ganz: … ist ein Milchprodukt. Such weiter, es gibt viele Möglichkeiten.“ steht bis zum nächsten Tipp. Der Schritt MUST derselbe bleiben. Der Hinweistext MUST ohne Schuldzuweisung sein.

#### Scenario: Quark fürs Ei
- **WHEN** jemand im ersten Schritt auf „Quark“ tippt
- **THEN** zählt ein Fehlgriff, das Feld ist grau, das Geld unverändert, und der Hinweis nennt „Quark“
- **AND** führt ein weiterer Tipp auf „Quark“ zu keinem zweiten Fehlgriff

#### Scenario: Schritt bleibt
- **WHEN** jemand im Schritt „Butter“ auf „Butterschmalz“ tippt
- **THEN** zeigt das Spiel weiter „Schritt 2 von 3“

### Requirement: Zu teuer
Eine passende Zutat SHALL nur wählbar sein, wenn danach für jeden noch offenen Schritt mindestens die billigste passende Zutat bezahlbar bleibt. Sonst MUST der Tipp den Hinweis „Zu teuer: … Dann reicht das Geld nicht für den Rest.“ zeigen, ohne Fehlgriff, ohne Preis abzuziehen, ohne Schrittwechsel. Die Runde MUST so nie in einer Sackgasse enden.

#### Scenario: Teures Ei bei knappem Geld
- **WHEN** Jonas mit Budget 0 (Geld 4 €) im ersten Schritt auf „Seidentofu“ (3 €) tippt
- **THEN** erscheint „Zu teuer: Seidentofu. Dann reicht das Geld nicht für den Rest.“, das Geld bleibt 4 €, und es zählt kein Fehlgriff

#### Scenario: Billigste Kombination reicht immer
- **WHEN** Jonas mit Budget 0 nacheinander „Apfelmus“, „Rapsöl“ und „Haferdrink“ wählt
- **THEN** endet die Runde mit Rest 0 €

#### Scenario: Grenzfall
- **WHEN** Jonas mit Budget 50 (Geld 9 €) „Seidentofu“ (3 €) und „Kokosöl“ (4 €) gewählt hat
- **THEN** ist „Mandeldrink“ (3 €) zu teuer und „Haferdrink“ (1 €) wählbar

### Requirement: Sterne aus Fehlgriffen
Die Sterne SHALL aus den Fehlgriffen folgen: 0 Fehlgriffe ergeben 3 Sterne, 1 Fehlgriff 2, 2 Fehlgriffe 1, 3 Fehlgriffe 0. „Zu teuer“-Tipps MUST die Sterne nicht ändern.

#### Scenario: Alles auf Anhieb
- **WHEN** die Runde mit 0 Fehlgriffen endet
- **THEN** ergibt sie 3 Sterne

#### Scenario: Ein Fehlgriff
- **WHEN** die Runde mit 1 Fehlgriff endet
- **THEN** ergibt sie 2 Sterne

#### Scenario: Zwei Fehlgriffe
- **WHEN** die Runde mit 2 Fehlgriffen endet
- **THEN** ergibt sie 1 Stern

#### Scenario: Drei Fehlgriffe
- **WHEN** die Runde mit 3 Fehlgriffen endet
- **THEN** ergibt sie 0 Sterne

#### Scenario: Nur zu teuer
- **WHEN** jemand dreimal „Zu teuer“ erhält und dann sparsam fertig backt
- **THEN** ergibt die Runde 3 Sterne

### Requirement: Beziehungen und Budget im Ergebnis
Das Ergebnis SHALL nur Beziehungen und Budget ändern, um −5, 0 oder +5. Beziehungen: +5 bei 0 Fehlgriffen, −5 bei 3 Fehlgriffen, sonst 0. Budget: +5, wenn mindestens 3 € Rest bleiben, −5, wenn 0 € Rest bleiben, sonst 0. Gelassenheit MUST sich nie ändern. Eine Änderung 0 MUST im Ergebnis fehlen.

#### Scenario: Gelungener Kuchen, gut gewirtschaftet
- **WHEN** Jonas mit Budget 50 (Geld 9 €) 0 Fehlgriffe macht und „Apfelmus“, „Rapsöl“, „Haferdrink“ wählt (Rest 5 €)
- **THEN** meldet das Ergebnis Beziehungen +5 und Budget +5 und keine Änderung der Gelassenheit

#### Scenario: Alles ausgegeben
- **WHEN** Jonas mit Budget 0 die billigsten Zutaten wählt (Rest 0 €) mit 1 Fehlgriff
- **THEN** meldet das Ergebnis nur Budget −5

#### Scenario: Drei Fehlgriffe
- **WHEN** die Runde mit 3 Fehlgriffen und 2 € Rest endet
- **THEN** meldet das Ergebnis nur Beziehungen −5

#### Scenario: Mittelfeld
- **WHEN** die Runde mit 1 Fehlgriff und 2 € Rest endet
- **THEN** meldet das Ergebnis keine Lebenswert-Änderung

### Requirement: Wissenskarten nach Fehlgriffen
Das Ergebnis SHALL genau die Karten der falsch gewählten Zutaten enthalten, die in den Leveldaten eine Karte haben, in der Reihenfolge des ersten Fehlgriffs und je Karte einmal. Passende Tipps und „Zu teuer“-Tipps MUST keine Karte auslösen.

#### Scenario: Quark
- **WHEN** jemand nur „Quark“ falsch wählt
- **THEN** enthält das Ergebnis genau die Karte `egg-substitutes`

#### Scenario: Alle drei
- **WHEN** jemand erst „Buttermilch“, dann „Quark“ und zuletzt „Butterschmalz“ falsch wählt
- **THEN** enthält das Ergebnis `milk-substitutes`, `egg-substitutes` und `butter-substitutes` in dieser Reihenfolge

#### Scenario: Fehlerfrei
- **WHEN** die Runde ohne Fehlgriff endet
- **THEN** ist die Kartenliste leer

### Requirement: Abbruch im Backspiel
Zurück-Schaltfläche, Zurück-Taste und Zurück-Wischgeste SHALL in Einführung, jedem Schritt und Abschluss-Banner zum Pfad führen, ohne Sterne, Lebenswerte oder Karten zu verbuchen.

#### Scenario: Abbruch nach Fehlgriff
- **WHEN** jemand „Quark“ wählt und im Browser Zurück wählt
- **THEN** zeigt das Spiel den Pfad, und Sterne, Lebenswerte, gesehene Karten und gespeicherter Spielstand sind unverändert

### Requirement: Darstellung und Lesbarkeit
Das Rezept SHALL als gezeichnete Karte mit drei Plätzen (Ei, Butter, Milch) erscheinen, gefüllte Plätze mit dem Namen der Zutat. Die vier Auswahlfelder eines Schritts MUST gleich große Felder in zwei Spalten und zwei Reihen mit sichtbaren Lücken sein; Farbe, Form, Größe und Lage eines offenen Feldes MUST NOT verraten, ob die Zutat passt. Das Spiel MUST keine Emojis, keine Tiere, keine Marken und keine Bilder aus Asset-Paketen zeigen.

#### Scenario: Gleiche Felder
- **WHEN** der erste Schritt vor dem ersten Tipp angezeigt wird
- **THEN** sehen „Apfelmus“ und „Quark“ bis auf Namen und Preis gleich aus

#### Scenario: Felder berühren sich nicht
- **WHEN** die Felder eines Schritts geprüft werden
- **THEN** liegen zwischen den Spalten und zwischen den Reihen mindestens 20 Spielpixel Abstand

### Requirement: Backspiel lesbar auf dem Smartphone
Alle Texte MUST mindestens 32 Spielpixel groß sein, in ihrer Fläche liegen und nicht überlappen; Zutatennamen MUST in höchstens zwei Zeilen ganz im Feld liegen und nur an Leerzeichen oder Bindestrich umbrechen. Jedes Feld und jede Schaltfläche MUST eine Tippfläche von mindestens 100 × 100 Spielpixeln haben, und die Seite MUST nicht scrollen.

#### Scenario: Alle Schritte bei 375 × 635
- **WHEN** jeder Schritt in einem Fenster von 375 × 635 Pixeln angezeigt wird, mit und ohne Vorschau-Modus, auch mit grauem Feld und Hinweis
- **THEN** bestehen die Layout-Prüfungen für Schrift (mindestens 15 Bildschirmpixel), Tippflächen (mindestens 44 Bildschirmpixel), Lage in der Fläche und Überlappung

#### Scenario: Feste Ansichten bei 375 × 635
- **WHEN** Einführung und Abschluss-Banner in einem Fenster von 375 × 635 Pixeln angezeigt werden, mit und ohne Vorschau-Modus
- **THEN** bestehen die Layout-Prüfungen

### Requirement: Feste Reihenfolge per Startwert
Die Reihenfolge der vier Auswahlfelder je Schritt SHALL allein aus dem Startwert und den Leveldaten folgen; die Reihenfolge der Schritte MUST immer der der Leveldaten entsprechen. Der Startwert MUST für Spielende unsichtbar sein und Regeln, Sterne und Speicher nicht ändern.

#### Scenario: Gleicher Startwert
- **WHEN** zwei Runden mit `seed=7` gestartet werden
- **THEN** erscheinen die Felder in jedem Schritt in derselben Reihenfolge

#### Scenario: Verschiedene Startwerte
- **WHEN** Runden mit den Startwerten 1 bis 20 gestartet werden
- **THEN** kommen mindestens zwei verschiedene Reihenfolgen im ersten Schritt vor, und jede Runde zeigt in jedem Schritt alle vier Zutaten

### Requirement: Zustand des Backspiels im Test-Hook
Der nur lesende Test-Hook SHALL Art `puzzle`, Phase, Startwert, aktuellen Schritt (Nummer, ID, Anzahl), Geld, Rest, Fehlgriffe, Endgrund, Art des stehenden Hinweises, gewählte Zutaten und die Felder des Schritts (Zutaten-ID, passt ja/nein, Preis, bezahlbar, Fläche, Zustand) melden, bei jedem Ereignis. Spielende sehen davon nichts.

#### Scenario: Felder im Hook
- **WHEN** der zweite Schritt angezeigt wird
- **THEN** nennt der Hook „Schritt 2 von 3“, die ID des Schritts und jedes seiner Felder mit Zutaten-ID, passt ja/nein, Preis, Fläche und Zustand

#### Scenario: Durchspielen nach Hook
- **WHEN** ein E2E-Test mit einem Spielstand mit 1 Stern an Station 1 und 2 und Budget 50 in jedem Schritt die billigste als passend gemeldete Zutat antippt
- **THEN** endet die Runde mit 3 Sternen, Beziehungen +5, Budget +5 und ohne Karte
