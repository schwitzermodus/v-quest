# minigame-quiz Specification

## Purpose

Die Quiz-Station schließt die erste Woche ab: fünf Fragen aus den Wissenskarten der Level 1 bis 4 in drei Formaten, ohne Zeitdruck, mit warmer Rückmeldung und Sternen aus der Zahl richtiger Antworten.

## Requirements

### Requirement: Ablauf der Quiz-Station
Die Quiz-Station „Die erste Woche“ SHALL mit einer kurzen Einführung beginnen und danach die fünf Fragen ihres Quiz in Datensatz-Reihenfolge nacheinander zeigen, je eine pro Bild, mit „Frage n von 5“. Es MUST keine Zeitbegrenzung geben. Nach jeder Antwort MUST das Spiel eine Rückmeldung zeigen, die Antwortfelder sperren und „Weiter“ anbieten. Nach der fünften Frage MUST ein Abschluss-Banner erscheinen und danach genau ein Ergebnis an den Rahmen gemeldet werden.

#### Scenario: Start
- **WHEN** Jonas an Station 1 bis Station 4 je 1 Stern hat und jemand ohne Vorschau-Modus auf Station 5 tippt
- **THEN** zeigt das Spiel die Einführung der Quiz-Station, nach „Spiel starten“ „Frage 1 von 5“ mit nicht beantworteten Feldern

#### Scenario: Weiter
- **WHEN** jemand Frage 1 beantwortet und auf „Weiter“ tippt
- **THEN** zeigt das Spiel „Frage 2 von 5“, die Rückmeldung ist weg

#### Scenario: Ende mit Banner
- **WHEN** nach der Rückmeldung zu Frage 5 „Weiter“ angetippt wird
- **THEN** erscheint ein Abschluss-Banner, danach meldet das Spiel genau ein Ergebnis, und der Rahmen zeigt Karten bzw. Ergebnis

#### Scenario: Doppeltipp
- **WHEN** jemand zweimal schnell auf dieselbe Antwort tippt
- **THEN** zählt die Antwort genau einmal

#### Scenario: Nochmal
- **WHEN** auf dem Ergebnis-Screen „Nochmal“ gewählt wird
- **THEN** beginnt das Quiz neu mit Einführung und Frage 1, bisherige Antworten sind verworfen

### Requirement: Fragenformate
Das Quiz SHALL die Formate Multiple Choice, Richtig/Falsch und Zuordnen unterstützen. Multiple Choice und Richtig/Falsch MUST mit dem Tipp sofort werten (Richtig/Falsch: Felder „Richtig“ links, „Falsch“ rechts). Beim Zuordnen MUST ein Tipp links und danach rechts ein Paar bilden, ein Tipp auf ein gepaartes Feld das Paar lösen und „Prüfen“ erst antippbar sein, wenn alle Paare gebildet sind. Optionen und rechte Spalte MUST per Startwert gemischt sein.

#### Scenario: Multiple Choice
- **WHEN** bei einer Multiple-Choice-Frage die richtige Option angetippt wird
- **THEN** ist die Frage als richtig gewertet, die Felder sind gesperrt und „Weiter“ erscheint

#### Scenario: Richtig/Falsch
- **WHEN** bei der Aussage „Auf allem Veganen steht ‚vegan‘ drauf“ „Falsch“ angetippt wird
- **THEN** ist die Frage als richtig gewertet

#### Scenario: Zuordnen vollständig richtig
- **WHEN** beim Zuordnen alle Paare der Daten gebildet und „Prüfen“ angetippt wird
- **THEN** ist die Frage als richtig gewertet

#### Scenario: Zuordnen mit einem falschen Paar
- **WHEN** beim Zuordnen alle Paare bis auf eines richtig gebildet sind und „Prüfen“ angetippt wird
- **THEN** ist die Frage als falsch gewertet

#### Scenario: Paar lösen
- **WHEN** beim Zuordnen links „A“ und rechts „1“ gepaart sind und jemand „1“ antippt
- **THEN** ist das Paar gelöst und „Prüfen“ nicht antippbar

#### Scenario: Prüfen zu früh
- **WHEN** beim Zuordnen mit drei Paaren erst zwei gebildet sind
- **THEN** ist „Prüfen“ nicht antippbar

#### Scenario: Mischen nach Startwert
- **WHEN** zwei Runden mit gleichem Startwert und eine mit anderem gestartet werden
- **THEN** haben die ersten beiden die gleiche Reihenfolge der Optionen und rechten Felder, und über viele Startwerte steht die richtige Option nicht immer an derselben Stelle

### Requirement: Rückmeldung
Nach jeder Antwort SHALL eine kurze Rückmeldung in warmem Ton erscheinen: bei richtig eine bestätigende Zeile, bei falsch eine freundliche Zeile, die die richtige Lösung nennt. Farbe MUST nie das einzige Zeichen sein (zusätzlich Symbol und Text). Rückmeldungen MUST nie belehren oder spotten. Vor der Antwort MUST nichts auf die richtige Lösung hinweisen.

#### Scenario: Richtig
- **WHEN** eine Frage richtig beantwortet wird
- **THEN** steht eine bestätigende Rückmeldung mit Symbol unter den Antworten

#### Scenario: Falsch
- **WHEN** eine Frage falsch beantwortet wird
- **THEN** steht eine freundliche Rückmeldung, die die richtige Lösung nennt, und die richtige Antwort ist im Feld markiert

#### Scenario: Keine Hinweise vorab
- **WHEN** eine Frage offen ist
- **THEN** zeigen alle Antwortfelder gleiche Farbe und Form, und der Hook enthält weder einen Marker noch eine Reihenfolge, die auf die richtige Antwort schließen lässt (nur Schlüssel der Felder)

### Requirement: Sterne aus richtigen Antworten
Das Ergebnis SHALL Sterne aus der Zahl richtiger Antworten vergeben: 5 richtig = 3 Sterne, 4 = 2 Sterne, 3 = 1 Stern, 0 bis 2 = 0 Sterne. Das Ergebnis MUST keine Änderung der Lebenswerte enthalten.

#### Scenario: Fünf richtig
- **WHEN** alle fünf Fragen richtig sind
- **THEN** meldet das Spiel 3 Sterne und keine Lebenswertänderung

#### Scenario: Vier richtig
- **WHEN** vier Fragen richtig sind
- **THEN** meldet das Spiel 2 Sterne

#### Scenario: Drei richtig
- **WHEN** drei Fragen richtig sind
- **THEN** meldet das Spiel 1 Stern

#### Scenario: Zwei richtig
- **WHEN** zwei Fragen richtig sind
- **THEN** meldet das Spiel 0 Sterne und der Ergebnis-Screen bietet „Nochmal“

#### Scenario: Lebenswerte unverändert
- **WHEN** das Quiz mit beliebigem Ergebnis endet
- **THEN** sind Beziehungen, Budget und Gelassenheit nach dem Verbuchen unverändert

### Requirement: Wissenskarten nach falschen Antworten
Das Ergebnis SHALL die `cardId` jeder falsch beantworteten Frage in Fragenreihenfolge ohne Wiederholung melden. Bei fehlerfreiem Quiz MUST die Liste leer sein. Der Rahmen zeigt die Karten wie bei jedem Minispiel und nimmt sie ins Lexikon auf.

#### Scenario: Zwei falsche Fragen
- **WHEN** Frage 1 (Karte `whey-is-milk`) und Frage 4 (Karte `egg-substitutes`) falsch beantwortet werden
- **THEN** meldet das Ergebnis `whey-is-milk`, `egg-substitutes` in dieser Reihenfolge

#### Scenario: Fehlerfrei
- **WHEN** alle Fragen richtig beantwortet werden
- **THEN** meldet das Ergebnis keine Karte

#### Scenario: Karte schon bekannt
- **WHEN** eine Karte schon im Lexikon steht und ihre Frage falsch beantwortet wird
- **THEN** erscheint sie nicht erneut als „Neu im Lexikon“ (Verhalten des Rahmens)

### Requirement: Abbruch und Pause im Quiz
Zurück (Schaltfläche oder Browser) SHALL das Quiz in jeder Phase ohne Verbuchen verlassen. Die Pause MUST die Frage und Antworten verdecken und dabei nichts werten. Beim Verlassen und bei Pause-Auslösung durch den Rahmen (Seite im Hintergrund) MUST keine Antwort verloren oder doppelt gewertet werden.

#### Scenario: Zurück mitten im Quiz
- **WHEN** nach drei beantworteten Fragen im Browser Zurück gewählt wird
- **THEN** zeigt das Spiel den Pfad und Sterne, Lebenswerte, gesehene Karten und Spielstand sind unverändert

#### Scenario: Pause
- **WHEN** jemand bei offener Frage auf Pause tippt
- **THEN** sind Frage und Antworten verdeckt und nicht antippbar, nach „Weiter“ ist dieselbe Frage mit unveränderten Eingaben (Paare beim Zuordnen) wieder sichtbar

### Requirement: Darstellung und Lesbarkeit auf dem Smartphone
Das Quiz SHALL auf 375 × 635 px (mit und ohne Vorschau-Leiste) ohne Überlappung und ohne Abschneiden lesbar sein: Antwortfelder und Knöpfe mindestens 100 Spielpixel hoch, Schrift mindestens 32 Spielpixel, Fragetext in höchstens vier Zeilen, auch bei Zuordnen mit vier Paaren. Alle sichtbaren Texte MUST aus `locales/de.json` kommen.

#### Scenario: Größte Frage
- **WHEN** die Frage mit den meisten Zeilen bzw. Paaren und eine lange Rückmeldung angezeigt werden
- **THEN** liegen alle Felder, Knöpfe und Texte innerhalb der Spielfläche und überlappen nicht

#### Scenario: Zuordnen auf kleinem Bildschirm
- **WHEN** beim Zuordnen mit drei Paaren alle Paare gebildet sind
- **THEN** sind linke und rechte Felder, „Prüfen“ und der Zurück-Knopf gleichzeitig sichtbar und antippbar

### Requirement: Feste Reihenfolge per Startwert
Jeder Zufall des Quiz SHALL allein aus dem Startwert der Eingabe stammen. Gleicher Startwert und gleiche Daten MUST dieselbe Anzeigereihenfolge ergeben.

#### Scenario: Gleicher Startwert
- **WHEN** das Quiz zweimal mit `seed=7` gestartet wird
- **THEN** sind Optionsreihenfolge und rechte Spalten bei jeder Frage identisch

### Requirement: Zustand des Quiz im Test-Hook
Der Test-Hook `play.minigame` SHALL beim Quiz `kind: 'quiz'` mit Phase (`intro`, `asking`, `feedback`, `over`), Fragenummer, Format, Anzahl richtiger Antworten bisher, den Flächen aller Ziele (`quiz:option:<i>`, `quiz:true`, `quiz:false`, `quiz:left:<i>`, `quiz:right:<i>`, `quiz:check`, `quiz:next`) und je Feld seinen Textschlüssel (`key`) und einen Marker (offen, gewählt, richtig, falsch) liefern. Der Hook MUST nur lesen und MUST die richtige Lösung erst nach der Antwort verraten.

#### Scenario: Hook bei offener Frage
- **WHEN** eine Multiple-Choice-Frage offen ist
- **THEN** liefert der Hook Phase `asking`, Format `multiple-choice`, Flächen und Schlüssel der Optionen und keinen Marker `richtig`

#### Scenario: Hook nach Antwort
- **WHEN** die Frage beantwortet wurde
- **THEN** liefert der Hook Phase `feedback` und markiert die richtige Option mit `richtig`
