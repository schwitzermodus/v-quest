# minigame-hidden-object Specification

## Purpose

Die Mechanik Such- & Wimmelbild lässt Spielende versteckte Details finden. Am Beispiel von Level 2 „Das Kleingedruckte“ legt sie fest, wie Zutatenlisten gelesen, tierische Zutaten angetippt, Listen geblättert und Ergebnisse fair und nachvollziehbar bewertet werden.

## Requirements

### Requirement: Ablauf einer Such-Runde
Eine Runde SHALL mit einer Einführung beginnen (Stationstitel, Spielregel mit Zahl der Listen und Bedenkzeit, Schaltfläche „Los geht’s!“). Erst der Tipp darauf MUST die Bedenkzeit starten und die erste Liste zeigen. Nach dem Rundenende MUST ein Abschluss-Banner mit dem Grund etwa 1 Sekunde stehen; danach meldet das Spiel genau ein Ergebnis an den Rahmen.

#### Scenario: Einführung
- **WHEN** jemand Station 2 von Jonas mit Gelassenheit 50 startet
- **THEN** zeigt das Spiel „Das Kleingedruckte“, die Regel mit „6 Listen“ und „1:15“ sowie „Los geht’s!“
- **AND** läuft noch keine Bedenkzeit und es ist keine Zutatenliste sichtbar

#### Scenario: Start
- **WHEN** jemand auf „Los geht’s!“ tippt
- **THEN** zeigt das Spiel die erste Liste mit Produktname, „Zutaten:“ und ihren Zutaten als Felder, dazu „Zeit 1:15“, „Liste 1 von 6“, die Pause-Schaltfläche und „Nächste Liste ›“

#### Scenario: Ende mit Banner
- **WHEN** auf der sechsten Liste „Fertig!“ gewählt wird
- **THEN** erscheint „Alles gelesen!“, kein Feld ist mehr antippbar
- **AND** meldet das Spiel danach genau ein Ergebnis, und der Rahmen zeigt Karten bzw. Ergebnis

#### Scenario: Nochmal
- **WHEN** auf dem Ergebnis-Screen „Nochmal“ gewählt wird
- **THEN** beginnt eine neue Runde mit Einführung, ohne Markierungen und mit voller Bedenkzeit nach den aktuellen Lebenswerten

### Requirement: Eine Liste pro Bildschirm
Während der Runde SHALL genau eine Zutatenliste sichtbar sein: Produktname, „Zutaten:“ und jede Zutat der Liste als eigenes Feld in der Reihenfolge der Leveldaten. Jede Liste der Leveldaten MUST in jeder Runde genau einmal erscheinen. Die Seite MUST dabei nicht scrollen; weiter geht es nur über „Nächste Liste ›“, auf der letzten Liste über „Fertig!“.

#### Scenario: Alle Listen einer Runde
- **WHEN** jemand eine Runde ohne Zeitablauf bis zum Ende blättert
- **THEN** hat er jede der sechs Listen von `jonas-02` genau einmal gesehen, und auf der sechsten heißt die Schaltfläche „Fertig!“

#### Scenario: Blättern ohne Scrollen
- **WHEN** eine Liste in einem Fenster von 375 × 635 Pixeln angezeigt wird
- **THEN** liegen alle Felder der Liste und „Nächste Liste ›“ vollständig im Spielfeld, und die Seite scrollt nicht

### Requirement: Tierische Zutat finden
Ein Tipp auf das Feld einer tierischen Zutat SHALL sie als gefunden markieren: Das Feld wird sichtbar grün mit Haken, der Hinweis „Gut entdeckt: … ist tierisch.“ erscheint und bleibt bis zum nächsten Tipp bzw. Blättern stehen, und der Zähler der Gefundenen steigt um 1. Jedes Feld MUST höchstens einmal zählen. Maus und Touch MUST gleich wirken.

#### Scenario: Gelatine gefunden
- **WHEN** jemand in „Fruchtgummi Regenbogen“ auf „Gelatine“ tippt
- **THEN** ist das Feld grün markiert, „Gut entdeckt: Gelatine ist tierisch.“ steht als Hinweis, und die Gefundenen steigen um 1

#### Scenario: Doppeltipp
- **WHEN** jemand zweimal schnell auf dasselbe tierische Feld tippt
- **THEN** steigen die Gefundenen genau um 1

### Requirement: Fehlgriff bei nicht tierischer Zutat
Ein Tipp auf das Feld einer nicht tierischen Zutat (pflanzlich oder mineralisch, etwa Meersalz) SHALL als Fehlgriff zählen: Das Feld wackelt kurz, wird grau und ist danach nicht mehr antippbar, und der freundliche Hinweis „Nicht tierisch: …. Genau hinschauen lohnt sich.“ steht bis zum nächsten Tipp bzw. Blättern. Ein Fehlgriff MUST keine Wissenskarte auslösen.

#### Scenario: Kakaobutter angetippt
- **WHEN** jemand in „Schoko-Knusperkugeln“ auf „Kakaobutter“ tippt
- **THEN** zählt ein Fehlgriff, und der Hinweis „Nicht tierisch: Kakaobutter. Genau hinschauen lohnt sich.“ erscheint
- **AND** führt ein weiterer Tipp auf dasselbe Feld zu keinem zweiten Fehlgriff

#### Scenario: Meersalz angetippt
- **WHEN** jemand auf „Meersalz“ tippt
- **THEN** zählt ein Fehlgriff, und der Hinweis lautet „Nicht tierisch: Meersalz. Genau hinschauen lohnt sich.“

#### Scenario: Liste ohne tierische Zutat
- **WHEN** jemand auf „Kokos-Curry Sonntagstopf“ kein Feld antippt und „Nächste Liste ›“ wählt
- **THEN** zählt weder ein Fehlgriff noch etwas Übersehenes, und die nächste Liste erscheint sofort

### Requirement: Übersehene Zutaten aufdecken
Wird geblättert, während auf der Liste noch tierische Zutaten nicht gefunden sind, SHALL das Spiel diese als übersehen zählen und etwa 1,5 Sekunden orange markiert mit dem Hinweis „Übersehen: …“ zeigen, bevor die nächste Liste bzw. das Rundenende folgt. Während des Aufdeckens MUST die Bedenkzeit stillstehen und kein Feld und keine Schaltfläche wirken. Ohne Übersehenes MUST sofort weitergeblättert werden.

#### Scenario: Bienenwachs übersehen
- **WHEN** jemand in „Fruchtgummi Regenbogen“ nur „Gelatine“ findet und „Nächste Liste ›“ wählt
- **THEN** ist „Bienenwachs“ orange markiert, „Übersehen: Bienenwachs“ erscheint, und erst danach kommt die nächste Liste
- **AND** zeigt die Restzeit danach denselben Wert wie beim Tipp auf „Nächste Liste ›“

#### Scenario: Zwei übersehen
- **WHEN** jemand in „Fruchtgummi Regenbogen“ nichts antippt und blättert
- **THEN** erscheint „Übersehen: Gelatine, Bienenwachs“ und es zählen 2 Übersehene

### Requirement: Bedenkzeit und Rundenende
Die Runde SHALL eine Bedenkzeit haben: Grundzeit der Leveldaten (Kleingedrucktes: 60 s) plus 3 s je volle 10 Punkte Gelassenheit der Eingabe. Die Restzeit MUST als m:ss sichtbar sein. Die Runde MUST enden, wenn auf der letzten Liste „Fertig!“ gewählt ist („Alles gelesen!“) oder die Bedenkzeit abläuft („Zeit um!“). Bei Zeitablauf zählen nicht gefundene tierische Zutaten der gerade gezeigten Liste als übersehen; spätere Listen erscheinen nicht mehr.

#### Scenario: Gelassenheit bestimmt die Bedenkzeit
- **WHEN** Jonas mit Gelassenheit 0, 45, 50, 59 oder 100 die Runde startet
- **THEN** beträgt die Bedenkzeit 60, 72, 75, 75 bzw. 90 Sekunden

#### Scenario: Wirkung des Wocheneinkaufs
- **WHEN** Jonas den Wocheneinkauf mit Gelassenheit +5 abgeschlossen hat (Gelassenheit 55) und danach Station 2 startet
- **THEN** beginnt die Runde mit „Zeit 1:15“, und nach einem weiteren Ergebnis mit Gelassenheit +5 (60) beginnt „Nochmal“ mit „Zeit 1:18“

#### Scenario: Zeit um
- **WHEN** die Bedenkzeit auf der vierten Liste abläuft und dort eine tierische Zutat nicht gefunden ist
- **THEN** endet die Runde mit „Zeit um!“, diese Zutat zählt als übersehen, und Liste 5 und 6 erscheinen nicht

### Requirement: Sterne aus Gefundenen und Fehlgriffen
Die Sterne SHALL aus der Punktzahl folgen: Gefundene minus Fehlgriffe. Maßstab T ist die Zahl der tierischen Zutaten aller Listen der Runde (Kleingedrucktes: 6). Ab T Punkten MUST es 3 Sterne geben, ab ⌈⅔ T⌉ (4) 2, ab ⌈⅓ T⌉ (2) 1, sonst 0. Übersehene und nicht erreichte Zutaten MUST die Sterne nur über fehlende Punkte senken.

#### Scenario: Alles gefunden, kein Fehlgriff
- **WHEN** die Runde mit 6 Gefundenen und 0 Fehlgriffen endet
- **THEN** ergibt sie 3 Sterne

#### Scenario: Ein Fehlgriff
- **WHEN** die Runde mit 6 Gefundenen und 1 Fehlgriff endet
- **THEN** ergibt sie 2 Sterne

#### Scenario: Eins übersehen
- **WHEN** die Runde mit 5 Gefundenen, 1 Übersehenen und 0 Fehlgriffen endet
- **THEN** ergibt sie 2 Sterne

#### Scenario: Knapp bestanden
- **WHEN** die Runde mit 3 Gefundenen und 1 Fehlgriff endet
- **THEN** ergibt sie 1 Stern

#### Scenario: Alles angetippt
- **WHEN** jemand auf jeder Liste jedes Feld antippt
- **THEN** ergibt die Runde 0 Sterne

### Requirement: Gelassenheit im Kleingedruckten
Das Ergebnis SHALL nur Gelassenheit ändern, um −5, 0 oder +5: +5, wenn die Runde mit „Alles gelesen!“ endet, nichts übersehen ist und höchstens 1 Fehlgriff passiert ist; −5, wenn die Zeit abgelaufen ist oder Fehlgriffe und Übersehene zusammen mindestens 3 ergeben; sonst 0. Eine Änderung 0 MUST im Ergebnis fehlen.

#### Scenario: Gelassen gelesen
- **WHEN** die Runde mit „Alles gelesen!“, 0 Übersehenen und 1 Fehlgriff endet
- **THEN** meldet das Ergebnis Gelassenheit +5 und keine Änderung für Budget oder Beziehungen

#### Scenario: Ein bisschen übersehen
- **WHEN** die Runde mit „Alles gelesen!“, 1 Übersehenen und 1 Fehlgriff endet
- **THEN** meldet das Ergebnis keine Lebenswert-Änderung

#### Scenario: Viele Fehler
- **WHEN** die Runde mit „Alles gelesen!“, 1 Übersehenen und 2 Fehlgriffen endet
- **THEN** meldet das Ergebnis Gelassenheit −5

#### Scenario: Zeit abgelaufen
- **WHEN** die Runde mit „Zeit um!“ endet, auch ohne Fehlgriff
- **THEN** meldet das Ergebnis Gelassenheit −5

### Requirement: Wissenskarten nach Übersehenem
Das Ergebnis SHALL genau die Karten der übersehenen Zutaten enthalten, die in den Leveldaten eine Karte haben, in der Reihenfolge des ersten Übersehens und je Karte einmal. Gefundene Zutaten, Fehlgriffe und nicht erreichte Listen MUST keine Karte auslösen.

#### Scenario: Gelatine übersehen
- **WHEN** jemand in einer Runde nur „Gelatine“ übersieht und sonst alles findet
- **THEN** enthält das Ergebnis genau die Karte `gelatine`

#### Scenario: Bienenwachs und Schellack übersehen
- **WHEN** jemand erst „Bienenwachs“ und auf einer späteren Liste „Schellack“ übersieht
- **THEN** enthält das Ergebnis `glazing-agents` genau einmal

#### Scenario: Zuordnung der Karten
- **WHEN** Molkenpulver, Laktose und Karmin in dieser Reihenfolge übersehen werden
- **THEN** enthält das Ergebnis `whey-is-milk`, `lactose` und `carmine` in dieser Reihenfolge

#### Scenario: Nur Fehlgriffe
- **WHEN** die Runde mit 6 Gefundenen und 2 Fehlgriffen endet
- **THEN** ist die Kartenliste leer

### Requirement: Pause im Kleingedruckten
Während eine Liste läuft, SHALL eine Pause-Schaltfläche die Runde anhalten; die Runde MUST auch von selbst pausieren, wenn die Seite in den Hintergrund geht oder das Fenster den Fokus verliert. In der Pause steht die Bedenkzeit still, die Pause-Tafel verdeckt die Zutatenliste vollständig, kein Feld ist antippbar, und nur „Weiter“ MUST die Runde fortsetzen.

#### Scenario: Pause und Weiter
- **WHEN** jemand bei Restzeit 0:55 auf „Pause“ tippt, 10 Sekunden wartet und „Weiter“ wählt
- **THEN** zeigt die Restzeit weiter 0:55, und dieselbe Liste mit denselben Markierungen ist wieder sichtbar

#### Scenario: Kein Lesen in der Pause
- **WHEN** die Runde pausiert ist
- **THEN** sind weder Produktname noch Zutaten der Liste sichtbar, nur die Tafel „Kurze Pause“ mit „Weiter“ und die Kopfleiste

#### Scenario: Fenster verliert den Fokus
- **WHEN** das Fenster während einer Liste den Fokus verliert oder die Seite in den Hintergrund geht
- **THEN** ist die Runde pausiert, bis jemand „Weiter“ wählt

#### Scenario: Kein Pausieren außerhalb der Liste
- **WHEN** die Seite während der Einführung oder des Aufdeckens den Fokus verliert
- **THEN** bleibt die Einführung unverändert bzw. das Aufdecken läuft zu Ende, und die Bedenkzeit läuft dabei nicht

### Requirement: Abbruch im Kleingedruckten
Zurück-Schaltfläche, Zurück-Taste und Zurück-Wischgeste SHALL in Einführung, Liste, Aufdecken, Pause und Abschluss-Banner zum Pfad führen, ohne Sterne, Lebenswerte oder Karten zu verbuchen.

#### Scenario: Abbruch nach Übersehen
- **WHEN** jemand „Gelatine“ übersieht, eine Liste weiterblättert und im Browser Zurück wählt
- **THEN** zeigt das Spiel den Pfad, und Sterne, Lebenswerte, gesehene Karten und gespeicherter Spielstand sind unverändert

#### Scenario: Abbruch in der Pause
- **WHEN** die Runde pausiert ist und jemand auf die Zurück-Schaltfläche tippt
- **THEN** zeigt das Spiel den Pfad und nichts ist verbucht

### Requirement: Bedenkzeit nach echter Zeit
Die Bedenkzeit SHALL der echten Zeit folgen, außer in Pause und Aufdecken. Ein einzelnes Bild MUST die Runde um höchstens 100 ms weiterbringen.

#### Scenario: Ruckler
- **WHEN** zwischen zwei Bildern 400 ms vergehen
- **THEN** rückt die Spielzeit um 100 ms vor

#### Scenario: Gleichmäßige Bilder
- **WHEN** eine Liste 10 Sekunden lang mit gleichmäßigen Bildern gezeigt wird und die Runde mit 1:15 begann
- **THEN** zeigt die Restzeit „Zeit 1:05“, und die Spielzeit weicht höchstens 0,2 Sekunden von 10 Sekunden ab

### Requirement: Darstellung der Zutatenlisten
Jede Liste SHALL als gezeichnetes Etikett erscheinen, mit dem Produktnamen eines fiktiven Produkts und den Zutaten als gleich großen Feldern in zwei Spalten mit sichtbarer Lücke dazwischen. Ein Feld MUST nur den Zutatennamen zeigen; Farbe, Form, Größe und Lage eines offenen Feldes MUST NOT verraten, ob die Zutat tierisch ist. Das Spiel MUST keine Emojis, keine Tiere, keine Marken und keine Bilder aus Asset-Paketen zeigen.

#### Scenario: Gleiche Felder
- **WHEN** „Fruchtgummi Regenbogen“ vor dem ersten Tipp angezeigt wird
- **THEN** sehen die Felder „Gelatine“ und „Pektin“ bis auf ihren Namen gleich aus

#### Scenario: Markierungen
- **WHEN** auf einer Liste eine Zutat gefunden, eine falsch angetippt und eine übersehen ist
- **THEN** ist die gefundene grün mit Haken, die falsch angetippte grau und die übersehene orange markiert, jeweils mit lesbarem Namen

#### Scenario: Felder berühren sich nicht
- **WHEN** die Felder einer Liste mit zwei Zutaten in einer Reihe geprüft werden
- **THEN** liegen zwischen den beiden Spalten mindestens 20 und zwischen zwei Reihen mindestens 15 Spielpixel Abstand

### Requirement: Kleingedrucktes lesbar auf dem Smartphone
Alle Texte des Spiels SHALL mindestens 32 Spielpixel groß sein, in ihrer Fläche liegen und nicht überlappen; Zutatennamen MUST in höchstens zwei Zeilen ganz in ihrem Feld liegen und nur an Leerzeichen oder Bindestrich umbrechen (auch bei Wörtern, die breiter als das Feld sind), Produktnamen in höchstens zwei Zeilen. Jedes Feld und jede Schaltfläche MUST eine Tippfläche von mindestens 100 × 100 Spielpixeln haben.

#### Scenario: Alle Listen bei 375 × 635
- **WHEN** jede Liste des Levels in einem Fenster von 375 × 635 Pixeln angezeigt wird, mit und ohne Vorschau-Modus, auch mit Markierungen und Hinweis
- **THEN** bestehen die Layout-Prüfungen für Schrift (mindestens 15 Bildschirmpixel), Tippflächen (mindestens 44 Bildschirmpixel), Lage in der Fläche und Überlappung, und kein Name bricht mitten im Wort um

#### Scenario: Feste Ansichten bei 375 × 635
- **WHEN** Einführung, Aufdecken, Pause-Tafel und Abschluss-Banner in einem Fenster von 375 × 635 Pixeln angezeigt werden, mit und ohne Vorschau-Modus
- **THEN** bestehen die Layout-Prüfungen

#### Scenario: Langes Wort mit Bindestrich
- **WHEN** „Sonnenblumen-Lecithin“ in einem Feld angezeigt wird
- **THEN** steht es in zwei Zeilen „Sonnenblumen-“ und „Lecithin“, beide ganz im Feld

#### Scenario: Tippfläche eines Feldes
- **WHEN** die Größe eines Zutatenfeldes geprüft wird
- **THEN** ist es 320 × 110 Spielpixel groß, also mindestens 100 × 100

### Requirement: Feste Reihenfolge per Startwert
Die Reihenfolge der Listen SHALL allein aus dem Startwert und den Leveldaten folgen; die Reihenfolge der Zutaten innerhalb einer Liste MUST immer der Reihenfolge der Leveldaten entsprechen. Der Startwert MUST für Spielende unsichtbar sein und Regeln, Sterne und Speicher nicht ändern.

#### Scenario: Gleicher Startwert
- **WHEN** zwei Runden mit `seed=7` gestartet werden
- **THEN** erscheinen die Listen in derselben Reihenfolge

#### Scenario: Verschiedene Startwerte
- **WHEN** Runden mit den Startwerten 1 bis 20 gestartet werden
- **THEN** kommen mindestens zwei verschiedene Reihenfolgen vor, und jede Runde enthält jede Liste genau einmal

### Requirement: Zustand des Kleingedruckten im Test-Hook
Der nur lesende Test-Hook SHALL Phase, Startwert, Spielzeit, Bedenkzeit, aktuelle Liste (Nummer, ID, Anzahl), Gefundene, Fehlgriffe, Übersehene, Maßstab T, Endgrund, Art des stehenden Hinweises und die Felder der sichtbaren Liste (Zutaten-ID, tierisch, Fläche, Zustand) melden, bei jedem Ereignis und in der laufenden Liste mindestens alle 100 ms Spielzeit. In der Pause MUST er keine Texte oder Felder der Liste melden. Spielende sehen davon nichts.

#### Scenario: Felder im Hook
- **WHEN** die zweite Liste angezeigt wird
- **THEN** nennt der Hook „Liste 2 von 6“, die ID der Liste und jedes ihrer Felder mit Zutaten-ID, tierisch ja/nein, Fläche und Zustand

#### Scenario: Durchspielen nach Hook
- **WHEN** ein E2E-Test mit einem Spielstand mit 1 Stern an Station 1 und Gelassenheit 50 auf jeder Liste genau die als tierisch gemeldeten Felder antippt und dann blättert
- **THEN** endet die Runde mit „Alles gelesen!“, 3 Sternen, Gelassenheit +5 und ohne Karte
