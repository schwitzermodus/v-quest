# minigame-reaction Specification

## Purpose

Die Mechanik Reaktion & Geschick lässt Produkte an einem Regal vorbeiziehen: vegane kommen in den Wagen, der Rest bleibt liegen, das Spielgeld läuft mit. Am Beispiel von Level 1 „Der große Wocheneinkauf“ legt sie Ablauf, Steuerung, nachvollziehbare Regeln, Pause, Darstellung und Testbarkeit fest.

## Requirements

### Requirement: Ablauf einer Runde
Eine Runde SHALL mit einer Einführung beginnen (Stationstitel, Spielregel mit Listenziel und Spielgeld, Schaltfläche „Los geht’s!“). Erst der Tipp darauf MUST die Spielzeit starten. Nach dem Rundenende MUST ein Abschluss-Banner mit dem Grund etwa 1 Sekunde stehen, danach meldet das Spiel genau ein Ergebnis an den Rahmen.

#### Scenario: Einführung
- **WHEN** jemand Station 1 von Jonas bei neuem Spielstand startet
- **THEN** zeigt das Spiel „Der große Wocheneinkauf“, die Regel mit „15“ und „25 €“ und „Los geht’s!“
- **AND** läuft noch keine Spielzeit und es zieht kein Produkt vorbei

#### Scenario: Start
- **WHEN** jemand auf „Los geht’s!“ tippt
- **THEN** beginnt die Spielzeit, die Restzeit zeigt „Zeit 1:15“, das erste Produkt erscheint am rechten Rand, und Geld, Pause-Schaltfläche und „Im Wagen: 0 von 15“ sind sichtbar

#### Scenario: Ende mit Banner
- **WHEN** die Runde endet, weil die Liste voll ist
- **THEN** erscheint „Liste komplett!“, kein Produkt bewegt sich mehr oder ist antippbar
- **AND** meldet das Spiel danach genau ein Ergebnis, und der Rahmen zeigt Karten bzw. Ergebnis

#### Scenario: Nochmal
- **WHEN** auf dem Ergebnis-Screen „Nochmal“ gewählt wird
- **THEN** beginnt eine neue Runde mit Einführung, leerem Wagen und vollem Spielgeld nach den aktuellen Lebenswerten

### Requirement: Produkte ziehen vorbei
Während die Runde läuft, SHALL das Spiel ausschließlich Produkte aus den Leveldaten auf drei Regalböden von rechts nach links ziehen lassen, alle zur selben Zeit mit derselben Geschwindigkeit. Neue Produkte MUST im Takt nach der Tempo-Regel erscheinen (siehe „Tempo steigt im Lauf der Runde“), nie auf demselben Boden wie das vorige, und MUST einander nie überlappen. Ein Produkt, das den linken Rand ganz verlässt, verschwindet ohne Folgen für Sterne, Lebenswerte oder Karten.

#### Scenario: Takt und Tempo zu Beginn bei Gelassenheit 50
- **WHEN** die Runde mit Gelassenheit 50 beginnt
- **THEN** bewegen sich die Produkte mit 170 Spielpixeln je Sekunde, und alle 1,4 Sekunden erscheint ein neues

#### Scenario: Kein Boden zweimal hintereinander
- **WHEN** 60 Produkte nacheinander erscheinen
- **THEN** liegt kein Produkt auf demselben Boden wie das direkt vorher erschienene, und keine zwei Produktflächen überlappen

#### Scenario: Durchgerutscht
- **WHEN** ein veganes Produkt den linken Rand ganz verlässt, ohne angetippt zu sein
- **THEN** ist es nicht mehr sichtbar und nicht mehr antippbar, und weder Fehlgriffe, Sterne noch Karten ändern sich

### Requirement: Tempo steigt im Lauf der Runde
Geschwindigkeit und Takt SHALL über die Rundendauer gleichmäßig um den in den Leveldaten genannten Anteil steigen (Wocheneinkauf: 20 %), gemessen an der Spielzeit. Die Pause MUST die Steigerung anhalten.

#### Scenario: Halbe Rundenzeit
- **WHEN** bei Gelassenheit 50 die Hälfte der Rundendauer (37,5 s Spielzeit) vergangen ist
- **THEN** bewegen sich die Produkte mit 187 Spielpixeln je Sekunde, und der Abstand zwischen zwei neuen Produkten beträgt etwa 1,27 Sekunden

#### Scenario: Ende der Rundenzeit
- **WHEN** bei Gelassenheit 50 kurz vor Ablauf der 75 s gemessen wird
- **THEN** bewegen sich die Produkte mit höchstens 204 Spielpixeln je Sekunde

### Requirement: Vegane Produkte in den Wagen
Ein Tipp auf ein veganes Produkt SHALL es in den Wagen legen, sofern das restliche Spielgeld seinen Preis deckt: Das Produkt fliegt sichtbar in den Wagen, der Preis wird abgezogen, der Zähler steigt um 1. Ein Wisch, der auf einem Produkt beginnt, MUST wie ein Tipp wirken; Maus und Touch MUST gleich wirken. Jedes Produkt MUST höchstens einmal zählen.

#### Scenario: Haferdrink kaufen
- **WHEN** jemand mit 25 € auf den vorbeiziehenden „Haferdrink“ (2 €) tippt
- **THEN** fliegt er in den Wagen, das Geld zeigt „Geld 23 €“ und der Wagen „Im Wagen: 1 von 15“

#### Scenario: Wisch beginnt auf dem Produkt
- **WHEN** ein Wisch auf „Linsen“ beginnt und über das Regal weiterläuft
- **THEN** liegen die Linsen im Wagen, und ein weiteres Produkt auf dem Weg des Wischs wird nicht genommen

#### Scenario: Doppeltipp
- **WHEN** jemand zweimal schnell auf dasselbe vegane Produkt tippt
- **THEN** steigt der Zähler genau um 1 und der Preis wird genau einmal abgezogen

#### Scenario: Tipp daneben
- **WHEN** jemand auf eine leere Stelle des Regals tippt
- **THEN** ändert sich nichts an Wagen, Geld oder Fehlgriffen

#### Scenario: Tipp in der Vorschau
- **WHEN** im Vorschau-Modus (Spielfläche 48 Spielpixel tiefer) auf die Mitte eines veganen Produkts getippt wird
- **THEN** liegt genau dieses Produkt im Wagen

### Requirement: Nicht vegane Produkte bleiben liegen
Ein Tipp auf ein nicht veganes Produkt SHALL als Fehlgriff zählen: Das Produkt wackelt sichtbar und bleibt im Regal, aber nicht mehr antippbar, es kostet kein Geld und kommt nicht in den Wagen. Ein freundlicher Hinweis mit dem Produktnamen MUST kurz erscheinen, ohne zu belehren, grammatisch passend für jeden Produktnamen.

#### Scenario: Kuhmilch angetippt
- **WHEN** jemand auf „Kuhmilch“ tippt
- **THEN** zählt ein Fehlgriff, Geld und Wagen bleiben unverändert, und kurz erscheint „Huch, Kuhmilch: nicht vegan. Ab zurück ins Regal!“
- **AND** führt ein weiterer Tipp auf dieselbe Kuhmilch zu keinem zweiten Fehlgriff

#### Scenario: Plural im Namen
- **WHEN** jemand auf „Eier“ tippt
- **THEN** lautet der Hinweis „Huch, Eier: nicht vegan. Ab zurück ins Regal!“

### Requirement: Spielgeld läuft mit
Das Spiel SHALL während der Runde die Restzeit (m:ss) und das restliche Spielgeld in ganzen Euro dauerhaft zeigen. Deckt das restliche Geld den Preis eines angetippten veganen Produkts nicht, MUST das Produkt im Regal bleiben, der Hinweis „Dafür reicht das Geld nicht mehr.“ kurz erscheinen und der Vorfall als gescheiterter Kauf gelten, nicht als Fehlgriff.

#### Scenario: Geld reicht nicht
- **WHEN** noch 3 € übrig sind und jemand auf „Veganer Käse“ (4 €) tippt
- **THEN** bleibt das Produkt im Regal, Geld und Wagen bleiben unverändert, der Hinweis erscheint und die Fehlgriffe bleiben gleich

### Requirement: Rundenende
Die Runde SHALL enden, sobald eines eintritt: Die Liste ist voll (15 Produkte im Wagen, „Liste komplett!“), die Spielzeit von 75 s ist abgelaufen („Zeit um!“) oder das restliche Geld ist kleiner als der niedrigste Preis eines veganen Produkts im Level („Das Geld ist alle!“). Treffen mehrere Gründe im selben Moment zu, MUST die volle Liste vorgehen.

#### Scenario: Liste voll
- **WHEN** das fünfzehnte vegane Produkt in den Wagen kommt
- **THEN** endet die Runde sofort mit „Liste komplett!“, auch wenn noch Zeit übrig ist

#### Scenario: Zeit um
- **WHEN** 75 Sekunden Spielzeit vergangen sind und 7 Produkte im Wagen liegen
- **THEN** endet die Runde mit „Zeit um!“

#### Scenario: Geld alle
- **WHEN** nach einem Kauf 0 € übrig sind und die Liste nicht voll ist
- **THEN** endet die Runde mit „Das Geld ist alle!“

#### Scenario: Letzter Euro für das fünfzehnte Produkt
- **WHEN** das fünfzehnte Produkt genau das restliche Geld kostet
- **THEN** endet die Runde mit „Liste komplett!“

### Requirement: Sterne aus Treffern und Fehlgriffen
Die Sterne SHALL aus der Punktzahl folgen: Produkte im Wagen minus 2 × Fehlgriffe. Ab dem Listenziel (15 Punkte) MUST es 3 Sterne geben, ab zwei Dritteln (10) 2, ab einem Drittel (5) 1, sonst 0. Durchgerutschte Produkte und gescheiterte Käufe MUST die Sterne nicht direkt senken.

#### Scenario: Fehlerfrei mit voller Liste
- **WHEN** die Runde mit 15 Produkten und 0 Fehlgriffen endet
- **THEN** ergibt sie 3 Sterne

#### Scenario: Ein Fehlgriff
- **WHEN** die Runde mit 15 Produkten und 1 Fehlgriff endet
- **THEN** ergibt sie 2 Sterne

#### Scenario: Zeit um mit wenigen Produkten
- **WHEN** die Zeit mit 5 Produkten und 0 Fehlgriffen abläuft
- **THEN** ergibt sie 1 Stern

#### Scenario: Nicht bestanden
- **WHEN** die Zeit mit 4 Produkten und 0 Fehlgriffen abläuft, oder die Liste mit 15 Produkten und 6 Fehlgriffen voll wird
- **THEN** ergibt sie 0 Sterne

### Requirement: Lebenswert-Änderungen des Wocheneinkaufs
Das Ergebnis SHALL nur Budget und Gelassenheit ändern, je um −5, 0 oder +5. Budget: −5, wenn mindestens ein Kauf am Geld gescheitert ist; sonst +5, wenn die Liste voll ist und mindestens 3 € übrig sind; sonst 0. Gelassenheit: +5, wenn die Liste voll ist ohne Fehlgriff; −5 bei mindestens 3 Fehlgriffen oder wenn die Zeit vor voller Liste abläuft; sonst 0.

#### Scenario: Clever eingekauft
- **WHEN** die Liste mit 0 Fehlgriffen voll wird und 7 € übrig sind
- **THEN** meldet das Ergebnis Budget +5 und Gelassenheit +5 und keine Änderung für Beziehungen

#### Scenario: Knapp, aber voll
- **WHEN** die Liste mit 0 Fehlgriffen voll wird und 2 € übrig sind
- **THEN** meldet das Ergebnis Gelassenheit +5 und keine Änderung für Budget

#### Scenario: Geld knapp
- **WHEN** ein Kauf am Geld gescheitert ist und die Liste danach mit 1 Fehlgriff und 5 € Rest voll wird
- **THEN** meldet das Ergebnis Budget −5 und keine Änderung für Gelassenheit

#### Scenario: Zeit abgelaufen
- **WHEN** die Zeit mit 8 Produkten, 0 Fehlgriffen und 9 € Rest abläuft
- **THEN** meldet das Ergebnis Gelassenheit −5 und keine Änderung für Budget

#### Scenario: Viele Fehlgriffe
- **WHEN** die Liste mit 3 Fehlgriffen und 2 € Rest voll wird
- **THEN** meldet das Ergebnis Gelassenheit −5 und keine Änderung für Budget

### Requirement: Lebenswerte wirken auf die Runde
Das Spielgeld zu Rundenbeginn SHALL 20 € plus 1 € je volle 10 Punkte Budget der Eingabe betragen. Tempo und Takt zu Rundenbeginn SHALL sich mit dem Faktor 1,1 − 0,2 × Gelassenheit / 100 ändern: Geschwindigkeit mal Faktor, Abstand zwischen zwei Produkten geteilt durch Faktor. Andere Lebenswerte MUST die Runde nicht beeinflussen.

#### Scenario: Budget bestimmt das Geld
- **WHEN** Jonas mit Budget 0, 50, 59 oder 100 die Runde startet
- **THEN** beginnt sie mit 20 €, 25 €, 25 € bzw. 30 €

#### Scenario: Gelassenheit bestimmt das Tempo
- **WHEN** Jonas mit Gelassenheit 0 bzw. 100 die Runde startet
- **THEN** bewegen sich die Produkte zu Beginn mit 187 bzw. 153 Spielpixeln je Sekunde

#### Scenario: Wirkung nach einem Versuch
- **WHEN** Jonas Budget 55 hat, eine Runde mit Budget +5 verbucht wird (Budget 60) und jemand „Nochmal“ wählt
- **THEN** beginnt die neue Runde mit 26 €

### Requirement: Wissenskarten nach Fehlgriffen im Einkauf
Das Ergebnis SHALL genau die Karten der Produkte enthalten, bei denen ein Fehlgriff passierte und die in den Leveldaten eine Karte haben, in der Reihenfolge des ersten Fehlgriffs und je Karte einmal. Durchgerutschte Produkte, gescheiterte Käufe und Zeitablauf MUST keine Karte auslösen.

#### Scenario: Whey-Pulver angetippt
- **WHEN** jemand in einer Runde auf „Whey-Pulver“ tippt und sonst keinen Fehlgriff macht
- **THEN** enthält das Ergebnis genau die Karte `whey-is-milk`

#### Scenario: Zweimal Whey
- **WHEN** jemand in einer Runde auf zwei verschiedene „Whey-Pulver“ tippt
- **THEN** enthält das Ergebnis `whey-is-milk` genau einmal

#### Scenario: Fehlgriff ohne Karte
- **WHEN** jemand nur auf „Butter“ tippt
- **THEN** zählt ein Fehlgriff, und die Kartenliste ist leer

#### Scenario: Viel durchgerutscht, kein Fehlgriff
- **WHEN** die Runde mit 3 Sternen endet und dabei 8 vegane Produkte durchgerutscht sind
- **THEN** ist die Kartenliste leer

### Requirement: Pause
Während die Runde läuft, SHALL eine Pause-Schaltfläche die Runde anhalten. Die Runde MUST auch von selbst pausieren, wenn die Seite in den Hintergrund geht oder das Fenster den Fokus verliert. In der Pause stehen Zeit und Produkte still, kein Produkt ist antippbar, und eine Tafel „Kurze Pause“ zeigt „Weiter“. Nur „Weiter“ MUST die Runde fortsetzen.

#### Scenario: Pause und Weiter
- **WHEN** jemand bei Restzeit 0:55 auf „Pause“ tippt, 10 Sekunden wartet und dann „Weiter“ wählt
- **THEN** zeigt die Restzeit nach dem Weiter weiter 0:55, und die Produkte stehen an derselben Stelle wie beim Pausieren

#### Scenario: Seite im Hintergrund
- **WHEN** die Seite während der Runde in den Hintergrund geht und wieder sichtbar wird
- **THEN** ist die Runde pausiert, die Spielzeit ist nicht weitergelaufen und „Weiter“ wird angeboten

#### Scenario: Fenster verliert den Fokus
- **WHEN** das Fenster während der Runde den Fokus verliert
- **THEN** ist die Runde pausiert, bis jemand „Weiter“ wählt

#### Scenario: Kein Pausieren außerhalb der Runde
- **WHEN** die Seite während der Einführung den Fokus verliert
- **THEN** bleibt die Einführung unverändert und die Spielzeit startet erst mit „Los geht’s!“

### Requirement: Abbruch im Wocheneinkauf
Zurück-Schaltfläche, Zurück-Taste und Zurück-Wischgeste SHALL in Einführung, laufender Runde, Pause und Abschluss-Banner zum Pfad führen, ohne Sterne, Lebenswerte oder Karten zu verbuchen.

#### Scenario: Abbruch in der laufenden Runde
- **WHEN** jemand nach einem Tipp auf „Whey-Pulver“ und zwei Käufen im Browser Zurück wählt
- **THEN** zeigt das Spiel den Pfad, und Sterne, Lebenswerte, gesehene Karten und gespeicherter Spielstand sind unverändert

#### Scenario: Abbruch in der Pause
- **WHEN** die Runde pausiert ist und jemand auf die Zurück-Schaltfläche tippt
- **THEN** zeigt das Spiel den Pfad und nichts ist verbucht

### Requirement: Spielzeit nach echter Zeit
Die Spielzeit SHALL der echten Zeit folgen, außer in der Pause. Ein einzelnes Bild MUST die Runde um höchstens 100 ms weiterbringen, sodass ein Ruckler kein Produkt überspringt.

#### Scenario: Ruckler
- **WHEN** zwischen zwei Bildern 400 ms vergehen
- **THEN** rückt die Spielzeit um 100 ms vor und die Produkte um die Strecke von 100 ms

#### Scenario: Gleichmäßige Bilder
- **WHEN** die Runde 10 Sekunden lang mit gleichmäßigen Bildern läuft
- **THEN** zeigt die Restzeit „Zeit 1:05“, und die Spielzeit weicht höchstens 0,2 Sekunden von 10 Sekunden ab

### Requirement: Darstellung der Produkte
Jedes Produkt SHALL als rundes Kärtchen mit gezeichneter Packungsform in Produktfarbe, Produktname und Spielpreis erscheinen. Es MUST keine Emojis, keine Tiere und keine Bilder aus Asset-Paketen zeigen. Farbe, Form und Preis MUST NOT verraten, ob ein Produkt vegan ist (Regeln siehe `content-validation`).

#### Scenario: Kärtchen
- **WHEN** „Kuhmilch“ vorbeizieht
- **THEN** zeigt ihr Kärtchen eine Flaschenform, den Namen „Kuhmilch“ und den Preis „1 €“

#### Scenario: Zwilling für jedes nicht vegane Produkt
- **WHEN** die Produkte des Levels geprüft werden
- **THEN** hat jedes nicht vegane Produkt ein veganes Gegenstück mit gleicher Form und Farbe (etwa Kuhmilch und Haferdrink, Whey-Pulver und Erbsen-Protein), und jeder Preis eines nicht veganen Produkts kommt auch bei einem veganen vor

### Requirement: Wocheneinkauf lesbar auf dem Smartphone
Alle Texte des Spiels SHALL mindestens 32 Spielpixel groß sein, in ihrer Fläche liegen und nicht überlappen; Produktnamen MUST in höchstens zwei Zeilen ganz im Kärtchen liegen und nur an Leerzeichen oder Bindestrich umbrechen. Jede Schaltfläche und jedes Produkt-Kärtchen MUST eine Tippfläche von mindestens 100 × 100 Spielpixeln haben.

#### Scenario: Feste Ansichten bei 375 × 635
- **WHEN** Einführung, Pause-Tafel und Abschluss-Banner in einem Fenster von 375 × 635 Pixeln angezeigt werden, mit und ohne Vorschau-Modus
- **THEN** bestehen die Layout-Prüfungen für Schrift (mindestens 15 Bildschirmpixel), Tippflächen (mindestens 44 Bildschirmpixel), Lage in der Fläche und Überlappung

#### Scenario: Produkte bei 375 × 635
- **WHEN** jedes Produkt des Levels mindestens einmal ganz im Spielfeld in einem Hook-Schnappschuss der laufenden Runde gemessen wird
- **THEN** liegen Name und Preis jedes ganz sichtbaren Kärtchens vollständig in ihm, in höchstens zwei Zeilen, ohne Umbruch mitten im Wort, mit mindestens 15 Bildschirmpixeln Schrift, und Kopfleiste, Hinweis und Wagen bestehen die Layout-Prüfungen

#### Scenario: Tippfläche eines Kärtchens
- **WHEN** die Größe eines Produkt-Kärtchens geprüft wird
- **THEN** ist seine Tippfläche 230 × 170 Spielpixel, also mindestens 100 × 100 und bei 375 × 635 mindestens 44 Bildschirmpixel

### Requirement: Fester Ablauf per Startwert
Der Ablauf einer Runde (Reihenfolge der Produkte und Regalböden) SHALL allein aus dem Startwert, den Leveldaten und den Lebenswerten folgen. Steht `seed` mit einer ganzen Zahl von 0 bis 4294967295 in der Adresse, MUST jede Runde diesen Startwert nutzen; sonst ist er je Runde zufällig. Der Startwert MUST für Spielende unsichtbar sein und Regeln, Sterne und Speicher nicht ändern.

#### Scenario: Gleicher Startwert
- **WHEN** zwei Runden mit `seed=7` und denselben Lebenswerten gestartet werden
- **THEN** erscheinen dieselben Produkte in derselben Reihenfolge auf denselben Böden zu denselben Spielzeiten

#### Scenario: Ungültiger Startwert
- **WHEN** die Adresse `seed=abc` oder `seed=-1` enthält
- **THEN** startet das Spiel normal mit zufälligem Startwert und ohne Konsolenfehler

#### Scenario: Unsichtbar
- **WHEN** jemand mit `seed=7` spielt
- **THEN** erscheint nirgends ein Text oder Bedienelement zum Startwert

### Requirement: Zustand im Test-Hook
Der nur lesende Test-Hook SHALL Phase, Startwert, Spielzeit, Tempo, Geld, Wagen, Fehlgriffe, Durchgerutschte, Endgrund und die Produkte (ID, vegan, Fläche, Zustand) melden, in der Runde mindestens alle 100 ms Spielzeit. Kärtchentexte MUST nur gemeldet werden, solange das Kärtchen im Regal steht (nicht im Flug zum Wagen), ganz im Feld liegt und nicht von der Pause-Tafel verdeckt ist. Spielende sehen davon nichts.

#### Scenario: Produkte im Hook
- **WHEN** die Runde läuft und zwei Produkte sichtbar sind
- **THEN** nennt der Hook beide mit ID, vegan ja/nein, Fläche und Zustand, und keine Meldung ist älter als 100 ms Spielzeit

#### Scenario: Teilweise sichtbares Kärtchen
- **WHEN** ein Kärtchen gerade am rechten Rand hereinkommt
- **THEN** steht es mit Fläche unter den Produkten im Hook, aber sein Name und Preis stehen nicht unter den sichtbaren Texten

#### Scenario: Kärtchen auf dem Flug in den Wagen
- **WHEN** ein gekauftes Produkt gerade in den Wagen fliegt
- **THEN** stehen sein Name und Preis nicht unter den sichtbaren Texten

#### Scenario: Durchspielen nach Hook
- **WHEN** ein E2E-Test bei neuem Spielstand mit einem Startwert, für den die Simulation der Regeln eine volle Liste ergibt, jedes gemeldete vegane Produkt mit einem Preis von höchstens 2 € antippt und kein anderes
- **THEN** endet die Runde mit „Liste komplett!“, 3 Sternen und Gelassenheit +5, und das gemeldete Budget passt zum restlichen Geld laut Hook (+5 ab 3 € Rest, sonst keine Änderung)
