# level-path-view Specification

## Purpose

Der Level-Pfad zeigt einer Figur, welche Stationen offen sind, wie gut sie gelöst wurden und welche als Nächstes dran ist. Von hier aus geht es zu den Stationen und zurück zur Stufenwahl, ohne dass ein Tipp ins Leere führt.

## Requirements

### Requirement: Stationen des Pfads
Der Level-Pfad SHALL alle Stationen der Figur in Pfad-Reihenfolge zeigen, Station 1 unten und die letzte oben, verbunden durch einen Weg. Jede Station MUST ihre Nummer und ihren Titel aus `locales/de.json` zeigen. Eine Quiz-Station MUST sich in der Form von Minispiel-Stationen unterscheiden.

#### Scenario: Jonas’ Stationen
- **WHEN** der Level-Pfad von Jonas erscheint
- **THEN** zeigt er die Stationen 1 bis 5 mit den Titeln „Der große Wocheneinkauf“, „Das Kleingedruckte“, „Kuchen ohne Ei“, „Sonntagsessen bei Mias Eltern“ und „Die erste Woche“, Station 1 zuunterst und Station 5 zuoberst
- **AND** ist Station 5 als Quiz-Station dargestellt und die Stationen 1 bis 4 als Minispiel-Stationen

#### Scenario: Alles sichtbar auf dem Smartphone
- **WHEN** der Level-Pfad in einem Fenster von 375 × 812 Pixeln läuft
- **THEN** liegen alle fünf Stationen samt Titel vollständig innerhalb des Spielfelds und die Seite scrollt nicht

### Requirement: Zustand jeder Station
Jede Station SHALL als offen oder gesperrt erscheinen, nach den Freischaltregeln des Spielkerns und dem aktuellen Spielstand. Eine gesperrte Station MUST ein Schloss und keine Sterne zeigen. Eine offene Station MUST drei Sternplätze zeigen, von denen so viele gefüllt sind, wie ihr bestes Ergebnis Sterne hat.

#### Scenario: Neuer Spielstand
- **WHEN** Jonas noch kein Ergebnis hat und sein Pfad erscheint
- **THEN** ist Station 1 offen mit 0 gefüllten Sternen und die Stationen 2 bis 5 sind gesperrt

#### Scenario: Gespielte Stationen
- **WHEN** Jonas an Station 1 2 Sterne und an Station 2 0 Sterne hat und sein Pfad erscheint
- **THEN** ist Station 1 offen mit 2 gefüllten Sternen, Station 2 offen mit 0 gefüllten Sternen und die Stationen 3 bis 5 sind gesperrt

#### Scenario: Alle Stationen bestanden
- **WHEN** Jonas an allen fünf Stationen 3 Sterne hat und sein Pfad erscheint
- **THEN** sind alle fünf Stationen offen mit je 3 gefüllten Sternen

#### Scenario: Nach dem Neuladen
- **WHEN** Jonas an Station 1 1 Stern hat, die Seite neu geladen und Jonas gewählt wird
- **THEN** ist Station 2 offen und Station 3 gesperrt

### Requirement: Nächste Station hervorgehoben
Der Pfad SHALL die erste offene Station ohne mindestens einen Stern als nächste Station hervorheben. Haben alle Stationen mindestens einen Stern, MUST keine Station hervorgehoben sein.

#### Scenario: Neuer Spielstand
- **WHEN** Jonas noch kein Ergebnis hat
- **THEN** ist Station 1 als nächste Station hervorgehoben

#### Scenario: Station nicht bestanden
- **WHEN** Jonas an Station 1 2 Sterne und an Station 2 0 Sterne hat
- **THEN** ist Station 2 als nächste Station hervorgehoben und sonst keine

#### Scenario: Pfad geschafft
- **WHEN** Jonas an allen fünf Stationen mindestens 1 Stern hat
- **THEN** ist keine Station hervorgehoben

### Requirement: Kopfzeile des Pfads
Über dem Pfad SHALL eine Kopfzeile Name und Stufenbezeichnung der Figur, eine Zurück-Schaltfläche und die Sternesumme zeigen. Die Sternesumme MUST als erreichte von höchstens möglichen Sternen erscheinen, wobei jede Station höchstens 3 Sterne bringt.

#### Scenario: Sternesumme
- **WHEN** Jonas an Station 1 2 Sterne und an Station 2 0 Sterne hat
- **THEN** zeigt die Kopfzeile „Jonas“, „Im Umstieg“ und die Sternesumme „2 / 15“

#### Scenario: Neuer Spielstand
- **WHEN** Jonas noch kein Ergebnis hat
- **THEN** zeigt die Kopfzeile die Sternesumme „0 / 15“

### Requirement: Offene Station antippen
Das Antippen einer offenen Station SHALL ein Overlay „Kommt bald!“ öffnen, solange es für die Station kein spielbares Minispiel gibt. Das Overlay MUST Titel und Spielart der Station, ihre betroffenen Lebenswerte (falls vorhanden) und einen freundlichen Hinweis zeigen, dass das Spiel bald kommt. Dabei MUST nichts verbucht und nichts gespeichert werden.

#### Scenario: Quiz-Station antippen
- **WHEN** Jonas an Station 1 bis Station 4 je 1 Stern hat und jemand ohne Vorschau-Modus auf die offene Station 5 tippt
- **THEN** erscheint kein „Kommt bald!“-Overlay, sondern das Quiz „Die erste Woche“ startet

#### Scenario: Station 4 antippen
- **WHEN** Jonas an Station 1 bis Station 3 je 1 Stern hat und jemand ohne Vorschau-Modus auf die offene Station 4 tippt
- **THEN** erscheint kein „Kommt bald!“-Overlay, sondern das Spiel „Sonntagsessen bei Mias Eltern“ startet

#### Scenario: Station 1 antippen
- **WHEN** jemand ohne Vorschau-Modus auf die offene Station 1 tippt
- **THEN** erscheint kein „Kommt bald!“-Overlay, sondern das Spiel „Der große Wocheneinkauf“ startet

#### Scenario: Station 2 antippen
- **WHEN** Jonas an Station 1 1 Stern hat und jemand ohne Vorschau-Modus auf die offene Station 2 tippt
- **THEN** erscheint kein „Kommt bald!“-Overlay, sondern das Spiel „Das Kleingedruckte“ startet

#### Scenario: Station 3 antippen
- **WHEN** Jonas an Station 1 und Station 2 je 1 Stern hat und jemand ohne Vorschau-Modus auf die offene Station 3 tippt
- **THEN** erscheint kein „Kommt bald!“-Overlay, sondern das Spiel „Kuchen ohne Ei“ startet

#### Scenario: Station ohne Minispiel antippen
- **WHEN** eine offene Station eine Mechanik ohne registriertes Minispiel hat (Testdaten mit leerer Registry) und jemand darauf tippt
- **THEN** erscheint das Overlay mit Titel und Spielart und einem freundlichen Hinweis, dass das Spiel bald kommt
- **AND** spricht der Hinweis bei einer Quiz-Station vom Quiz und nicht von einem Minispiel

#### Scenario: Nichts wird verbucht
- **WHEN** jemand das Overlay einer offenen Station öffnet und wieder schließt
- **THEN** sind Sterne, Lebenswerte und gespeicherter Spielstand unverändert

### Requirement: Overlay schließen
Das Overlay SHALL sich über eine Schaltfläche „Alles klar“, über ein Antippen außerhalb des Overlays und über die Zurück-Taste oder Zurück-Wischgeste des Browsers schließen lassen und danach den unveränderten Pfad zeigen. Solange das Overlay offen ist, MUST ein Antippen der Stationen dahinter wirkungslos sein.

#### Scenario: Alles klar
- **WHEN** das Overlay offen ist und jemand auf „Alles klar“ tippt
- **THEN** schließt es sich und der Pfad ist wieder bedienbar

#### Scenario: Daneben tippen
- **WHEN** das Overlay offen ist und jemand außerhalb des Overlays tippt
- **THEN** schließt es sich, und es öffnet sich kein weiteres Overlay und kein Hinweis

#### Scenario: Zurück des Browsers
- **WHEN** das Overlay offen ist und jemand im Browser Zurück wählt
- **THEN** schließt sich das Overlay und der Pfad bleibt angezeigt

#### Scenario: Alles klar doppelt antippen
- **WHEN** das Overlay offen ist und jemand zweimal schnell hintereinander auf „Alles klar“ tippt
- **THEN** zeigt das Spiel den Pfad, nicht die Stufenwahl
- **AND** führt ein anschließendes Zurück des Browsers zur Stufenwahl, ohne die Seite zu verlassen

### Requirement: Gesperrte Station antippen
Das Antippen einer gesperrten Station SHALL einen kurzen Hinweis zeigen, der die hervorgehobene nächste Station mit Titel nennt, weil sie zuerst mindestens einen Stern braucht. Es MUST sich kein Overlay öffnen. Der Hinweis MUST nach spätestens 3 Sekunden oder beim nächsten Antippen verschwinden.

#### Scenario: Station 3 bei neuem Spielstand
- **WHEN** Jonas noch kein Ergebnis hat und jemand auf Station 3 tippt
- **THEN** erscheint ein Hinweis, der „Der große Wocheneinkauf“ nennt, und kein Overlay

#### Scenario: Station 4 nach nicht bestandener Station 2
- **WHEN** Jonas an Station 1 2 Sterne und an Station 2 0 Sterne hat und jemand auf Station 4 tippt
- **THEN** erscheint ein Hinweis, der „Das Kleingedruckte“ nennt

#### Scenario: Hinweis verschwindet
- **WHEN** der Hinweis erscheint und niemand weiter tippt
- **THEN** ist er nach spätestens 3 Sekunden nicht mehr sichtbar

### Requirement: Zurück zur Stufenwahl
Vom Level-Pfad SHALL sowohl die Zurück-Schaltfläche als auch die Zurück-Taste oder Zurück-Wischgeste des Browsers zur Stufenwahl führen, ohne die Seite zu verlassen oder neu zu laden.

#### Scenario: Zurück-Schaltfläche
- **WHEN** der Pfad angezeigt wird und jemand auf die Zurück-Schaltfläche tippt
- **THEN** erscheint die Stufenwahl

#### Scenario: Zurück des Browsers
- **WHEN** der Pfad angezeigt wird und jemand im Browser Zurück wählt
- **THEN** erscheint die Stufenwahl und die Adresse des Spiels bleibt geöffnet

#### Scenario: Hin und zurück
- **WHEN** jemand dreimal von der Stufenwahl zum Pfad und mit der Zurück-Schaltfläche zurück wechselt und danach den Pfad öffnet und im Browser Zurück wählt
- **THEN** erscheint die Stufenwahl

### Requirement: Browser-Verlauf führt zur beschriebenen Ansicht
Zurück und Vorwärts SHALL immer die Ansicht zeigen, zu der der Verlaufsschritt gehört: Stufenwahl, Pfad, Overlay, Minispiel (mit Karten und Ergebnis), Lexikon oder Karte. Zurück MUST von Karte zu Lexikon, sonst zum Pfad und von dort zur Stufenwahl führen. Kein Schritt MUST wirkungslos sein oder eine Schleife auslösen; Einträge zu nicht spielbaren Ansichten MUST zu Pfad bzw. Lexikon führen. Nach einem Neuladen SHALL Zurück wie bei einem frischen Aufruf wirken.

#### Scenario: Vorwärts zum Pfad
- **WHEN** jemand vom Pfad mit der Zurück-Schaltfläche zur Stufenwahl wechselt und im Browser Vorwärts wählt
- **THEN** erscheint der Pfad von Jonas

#### Scenario: Vorwärts zum Overlay
- **WHEN** Jonas an Station 1 bis Station 4 je 1 Stern hat und jemand im Vorschau-Modus das Overlay von Station 5 („Bereit?“) mit „Alles klar“ schließt und im Browser Vorwärts wählt
- **THEN** erscheint das Overlay von Station 5 wieder über dem Pfad

#### Scenario: Zurück nach Neuladen auf dem Pfad
- **WHEN** jemand auf dem Pfad die Seite neu lädt und danach im Browser Zurück wählt
- **THEN** zeigt das Spiel nach dem Neuladen die Stufenwahl
- **AND** verlässt das erste Zurück das Spiel zur vorher besuchten Seite, wie bei einem frischen Aufruf

#### Scenario: Zurück nach Neuladen im Overlay
- **WHEN** jemand bei offenem Overlay die Seite neu lädt und danach im Browser Zurück wählt
- **THEN** zeigt das Spiel nach dem Neuladen die Stufenwahl
- **AND** verlässt das erste Zurück das Spiel zur vorher besuchten Seite, ohne wirkungslose Zwischenschritte

#### Scenario: Vorwärts zum Lexikon
- **WHEN** jemand vom Lexikon mit Zurück zum Pfad wechselt und im Browser Vorwärts wählt
- **THEN** erscheint das Lexikon

#### Scenario: Zurück von der Karte
- **WHEN** im Lexikon eine Karte geöffnet ist und jemand im Browser Zurück wählt
- **THEN** erscheint das Lexikon

#### Scenario: Neuladen im Lexikon
- **WHEN** jemand im Lexikon die Seite neu lädt und danach im Browser Zurück wählt
- **THEN** zeigt das Spiel nach dem Neuladen die Stufenwahl
- **AND** verlässt das erste Zurück das Spiel zur vorher besuchten Seite

#### Scenario: Vorwärts zu einem Spiel
- **WHEN** jemand aus dem Ergebnis-Screen mit Zurück zum Pfad wechselt und im Browser Vorwärts wählt
- **THEN** zeigt das Spiel nicht das Ergebnis, sondern startet bei offener Station das registrierte Minispiel bzw. in der Vorschau den Platzhalter neu, sonst zeigt es den Pfad

#### Scenario: Eintrag ohne Minispiel
- **WHEN** ein Verlaufseintrag zu einem Spiel einer Station erreicht wird, für deren Mechanik kein Minispiel registriert ist, und es ist weder Vorschau noch Platzhalter-Eintrag
- **THEN** zeigt das Spiel den Pfad

#### Scenario: Veralteter Overlay-Eintrag einer Station mit Minispiel
- **WHEN** ohne Vorschau-Modus ein Verlaufseintrag zum Overlay von Station 1 oder Station 2 erreicht wird (etwa aus einem älteren Stand des Spiels)
- **THEN** zeigt das Spiel den Pfad ohne Overlay und startet kein Spiel

#### Scenario: Vorwärts zum Wocheneinkauf
- **WHEN** jemand den Wocheneinkauf mit Zurück abbricht und im Browser Vorwärts wählt
- **THEN** startet das Spiel frisch mit der Einführung, und vom abgebrochenen Versuch ist nichts verbucht

### Requirement: Station mit Minispiel starten
Das Antippen einer offenen Station, für deren Mechanik ein Minispiel registriert ist, SHALL ohne Vorschau-Modus das Minispiel direkt starten, ohne Overlay. Im Vorschau-Modus MUST stattdessen das Overlay mit „Spiel starten“ erscheinen (siehe `preview-mode`). Der Verlaufseintrag MUST synchron im Tipp entstehen. Für gesperrte Stationen und Stationen ohne Minispiel ändert sich nichts.

#### Scenario: Minispiel starten
- **WHEN** für die Mechanik der offenen Station ein Minispiel registriert ist und jemand ohne Vorschau-Modus darauf tippt
- **THEN** läuft das Minispiel und ein Zurück des Browsers führt zum Pfad

#### Scenario: Wocheneinkauf vom Pfad
- **WHEN** jemand bei neuem Spielstand ohne Vorschau-Modus auf Station 1 tippt und danach im Browser Zurück wählt
- **THEN** erscheint zuerst die Einführung des Wocheneinkaufs und nach dem Zurück der Pfad, ohne Zwischenschritt
- **AND** führt ein zweites Zurück zur Stufenwahl

#### Scenario: Kleingedrucktes vom Pfad
- **WHEN** Jonas an Station 1 1 Stern hat, jemand ohne Vorschau-Modus auf Station 2 tippt und danach im Browser Zurück wählt
- **THEN** erscheint zuerst die Einführung des Kleingedruckten und nach dem Zurück der Pfad, ohne Zwischenschritt
- **AND** führt ein zweites Zurück zur Stufenwahl

#### Scenario: Gesperrte Station bleibt gesperrt
- **WHEN** Station 2 gesperrt ist und jemand darauf tippt
- **THEN** erscheint wie bisher nur der Hinweis auf die nächste Station, und kein Spiel startet

### Requirement: Lexikon-Schaltfläche auf dem Pfad
Der Level-Pfad SHALL zwischen Lebenswerte-Leiste und Stationen eine große Schaltfläche zum Lexikon mit der Zahl der gesehenen Karten zeigen. Die Zahl MUST die bekannten gesehenen Karten zählen, also dieselbe Zahl wie das Lexikon nennen. Die Schaltfläche MUST bei Zahl 0 ebenfalls erscheinen. Die Stationen, ihre Titel und Sterne MUST dabei weiterhin vollständig im Spielfeld liegen, ohne sich zu überlappen, auch im Vorschau-Modus.

#### Scenario: Schaltfläche sichtbar
- **WHEN** der Pfad von Jonas bei neuem Spielstand erscheint
- **THEN** zeigt er die Lexikon-Schaltfläche mit „0 Karten“ und alle fünf Stationen samt Titel liegen vollständig im Spielfeld
- **AND** berührt der pulsierende Ring der nächsten Station weder die Lexikon-Schaltfläche noch eine andere Station

#### Scenario: Alles sichtbar im Vorschau-Modus
- **WHEN** der Pfad mit `?vorschau` in 375 × 635 Pixeln erscheint
- **THEN** überlappen sich Stationen, Titel, Sterne und Lexikon-Schaltfläche nicht
- **AND** berührt der pulsierende Ring der obersten Station weder die Lexikon-Schaltfläche noch die Nachbarstation
