# game-content Specification

## Purpose

Figuren und Level des Spiels liegen als geprüfte Datensätze vor, die das Spiel ohne Phaser abfragen kann. So entsteht ein neues Level durch einen neuen Datensatz statt durch neuen Code.

## Requirements

### Requirement: Fünf Figuren, eine je Stufe
Das Spiel SHALL genau fünf Figuren kennen, je eine für die Stufen 1 bis 5: Tom (1, Allesesser), Mia (2, Vegetarier), Jonas (3, Im Umstieg), Aylin (4, Frisch vegan) und Helga (5, Langjährig vegan). Jede Figur MUST Name, Stufenbezeichnung und Kurzbeschreibung aus `locales/de.json` sowie eine eigene Farbe haben. Die Figurenliste SHALL nach Stufe aufsteigend geordnet sein.

#### Scenario: Alle Figuren abfragen
- **WHEN** das Spiel die Figurenliste abfragt
- **THEN** erhält es Tom, Mia, Jonas, Aylin und Helga in dieser Reihenfolge mit den Stufen 1 bis 5

#### Scenario: Texte einer Figur
- **WHEN** Name, Stufenbezeichnung und Kurzbeschreibung von Jonas über ihre Schlüssel aus `locales/de.json` geladen werden
- **THEN** lauten sie „Jonas“, „Im Umstieg“ und „31, IT-Berater, plant alles in Listen“

#### Scenario: Unterscheidbare Farben
- **WHEN** die Farben aller fünf Figuren verglichen werden
- **THEN** ist jede Farbe ein Hex-Wert der Form `#RRGGBB` und keine zwei Figuren haben dieselbe Farbe

### Requirement: Verfügbarkeit im MVP
Jede Figur SHALL als verfügbar oder nicht verfügbar gekennzeichnet sein. Im MVP MUST genau Jonas verfügbar sein; die übrigen vier Figuren sind sichtbar, aber nicht verfügbar.

#### Scenario: Nur Jonas verfügbar
- **WHEN** das Spiel die Verfügbarkeit aller Figuren abfragt
- **THEN** ist Jonas verfügbar und Tom, Mia, Aylin und Helga sind nicht verfügbar

### Requirement: Level-Pfad von Jonas
Jonas SHALL einen Level-Pfad mit den fünf Stationen des MVP aus `docs/game-design.md` haben, in der dort genannten Reihenfolge. Jede Station MUST als Level abfragbar sein, mit Titel aus `locales/de.json`, Mechanik, Lebensbereich und betroffenen Lebenswerten.

#### Scenario: Stationen in Reihenfolge
- **WHEN** das Spiel die Stationen von Jonas’ Pfad abfragt
- **THEN** erhält es `jonas-01`, `jonas-02`, `jonas-03`, `jonas-04`, `jonas-05` in dieser Reihenfolge

#### Scenario: Daten der Stationen
- **WHEN** das Spiel die Level `jonas-01` bis `jonas-04` abfragt
- **THEN** haben sie diese Titel, Mechaniken, Lebensbereiche und betroffenen Lebenswerte:
  - `jonas-01` „Der große Wocheneinkauf“: Reaktion & Geschick, Einkaufen & Kochen, Budget und Gelassenheit
  - `jonas-02` „Das Kleingedruckte“: Such- & Wimmelbild, Einkaufen & Kochen, Gelassenheit
  - `jonas-03` „Kuchen ohne Ei“: Puzzle & Kombinieren, Einkaufen & Kochen, Beziehungen und Budget
  - `jonas-04` „Sonntagsessen bei Mias Eltern“: Dialog-Duell, Soziales Umfeld, Beziehungen und Gelassenheit

#### Scenario: Quiz-Station
- **WHEN** das Spiel das Level `jonas-05` abfragt
- **THEN** hat es den Titel „Die erste Woche“, die Mechanik Quiz, keinen Lebensbereich und keine betroffenen Lebenswerte

#### Scenario: Figur ohne Pfad
- **WHEN** das Spiel die Stationen von Mias Pfad abfragt
- **THEN** erhält es eine leere Liste

#### Scenario: Unbekanntes Level
- **WHEN** das Spiel ein Level mit einer ID abfragt, zu der es keinen Datensatz gibt
- **THEN** erhält es „nicht vorhanden“ statt eines Fehlers

### Requirement: Pfad passt zum Spielkern
Die Stationsliste eines Pfads SHALL unverändert als Level-Pfad zum Verbuchen von Ergebnissen im Spielkern verwendbar sein.

#### Scenario: Freischaltung mit echten Daten
- **WHEN** für Jonas mit seiner Stationsliste ein Ergebnis von 1 Stern an `jonas-01` verbucht wird
- **THEN** ist `jonas-02` offen und `jonas-03` gesperrt

### Requirement: Neuer Datensatz ohne Code
Das Spiel SHALL genau die Figuren und Level abfragbar machen, deren Dateien in den Datenordnern liegen, ohne eine handgepflegte Liste im Code. Eine neue gültige Datei MUST damit nach dem nächsten Build abfragbar sein, ohne dass Code geändert wird.

#### Scenario: Level-Ordner bestimmt die Level
- **WHEN** der Level-Ordner N gültige Level-Dateien enthält
- **THEN** liefert der Spielzugriff genau diese N Level mit den IDs der Dateinamen, nicht mehr und nicht weniger

#### Scenario: Figuren-Ordner bestimmt die Figuren
- **WHEN** der Figuren-Ordner N gültige Figuren-Dateien enthält
- **THEN** liefert der Spielzugriff genau diese N Figuren mit den IDs der Dateinamen

### Requirement: Wissenskarten abfragbar
Das Spiel SHALL alle Wissenskarten aus dem Kartenordner nach ID und als Liste abfragen können, ohne handgepflegte Liste im Code. Jede Karte MUST Thema, Titelschlüssel, Textschlüssel und Quelle liefern. Eine unbekannte ID MUST „nicht vorhanden“ ergeben.

#### Scenario: Kartenordner bestimmt die Karten
- **WHEN** der Kartenordner N gültige Karten-Dateien enthält
- **THEN** liefert der Spielzugriff genau diese N Karten mit den IDs der Dateinamen

#### Scenario: Texte der Karte
- **WHEN** Titel und Text von `whey-is-milk` über ihre Schlüssel aus `locales/de.json` geladen werden
- **THEN** sind beide nicht leer und der Text hat höchstens 40 Wörter

#### Scenario: Unbekannte Karte
- **WHEN** das Spiel eine Karte mit unbekannter ID abfragt
- **THEN** erhält es „nicht vorhanden“ statt eines Fehlers

### Requirement: Daten des Wocheneinkaufs
Das Level `jonas-01` SHALL die Daten seines Reaktionsspiels tragen: Listenziel 15, Dauer 75 Sekunden, Temposteigerung 20 %, Grundgeld 20 € und Produkte mit ID, Namensschlüssel, vegan ja/nein, Spielpreis in ganzen Euro, Form, Farbe und optionaler Karte. Das Spiel MUST diese Daten ohne Phaser abfragen können.

#### Scenario: Regelwerte abfragen
- **WHEN** das Spiel das Level `jonas-01` abfragt
- **THEN** enthält es das Listenziel 15, die Dauer 75 Sekunden, die Temposteigerung 20 % und das Grundgeld 20 €, und es nennt keine Karte für durchgerutschte Produkte

#### Scenario: Vegane Produkte
- **WHEN** das Spiel die veganen Produkte von `jonas-01` abfragt
- **THEN** sind es Haferflocken, Linsen, Reis, Kartoffeln, Zwiebeln, Karotten, Kichererbsen, Haferdrink, Tofu, Erbsen-Protein, Veganer Käse und Vegane Würstchen, sofern der Faktencheck keines streicht

#### Scenario: Nicht vegane Produkte
- **WHEN** das Spiel die nicht veganen Produkte von `jonas-01` abfragt
- **THEN** sind es Kuhmilch, Butter, Eier, Gouda und Whey-Pulver, und nur Whey-Pulver verweist auf eine Karte, nämlich `whey-is-milk`

#### Scenario: Keine heiklen Produkte
- **WHEN** die Produktnamen von `jonas-01` gelesen werden
- **THEN** kommt kein Fleisch, kein Fisch, kein Honig, kein Obst mit möglichem Überzug (etwa Äpfel) und kein Tier als Figur vor

#### Scenario: Neues Reaktions-Level ohne Code
- **WHEN** eine weitere gültige Level-Datei mit Mechanik Reaktion & Geschick und eigenem Reaktions-Block im Level-Ordner liegt und in einem Pfad steht
- **THEN** spielt das Spiel dieses Level nach dem nächsten Build mit dessen Produkten, ohne Codeänderung

### Requirement: Daten des Kleingedruckten
Das Level `jonas-02` SHALL die Daten seines Such-Spiels tragen: Grundzeit 60 Sekunden, einen Zutatenkatalog (ID, Namensschlüssel, tierisch ja/nein, optionale Karte) und sechs Zutatenlisten fiktiver Produkte (ID, Namensschlüssel, Zutaten-IDs in fester Reihenfolge). Das Spiel MUST diese Daten ohne Phaser abfragen können.

#### Scenario: Regelwerte abfragen
- **WHEN** das Spiel das Level `jonas-02` abfragt
- **THEN** enthält es die Grundzeit 60 Sekunden und genau sechs Listen mit zusammen sechs tierischen Zutaten

#### Scenario: Listen und tierische Zutaten
- **WHEN** das Spiel die Listen von `jonas-02` mit ihren tierischen Zutaten abfragt
- **THEN** sind es „Fruchtgummi Regenbogen“ (Gelatine, Bienenwachs), „Schoko-Knusperkugeln“ (Schellack), „Himbeer-Pudding“ (Karmin), „Proteinriegel Powerpaket“ (Molkenpulver), „Paprika-Chips Knusperwelle“ (Laktose) und „Kokos-Curry Sonntagstopf“ (keine), sofern der Faktencheck nichts streicht

#### Scenario: Karten an den Zutaten
- **WHEN** das Spiel die Karten der Zutaten von `jonas-02` abfragt
- **THEN** verweisen Gelatine auf `gelatine`, Bienenwachs und Schellack auf `glazing-agents`, Karmin auf `carmine`, Molkenpulver auf `whey-is-milk` und Laktose auf `lactose`, und keine nicht tierische Zutat verweist auf eine Karte

#### Scenario: Nicht tierische Stolpersteine
- **WHEN** das Spiel die nicht tierischen Zutaten von `jonas-02` abfragt
- **THEN** sind darunter Kakaobutter, Kokosmilch, Erdnussbutter, Sonnenblumen-Lecithin, Carnaubawachs, Pektin, Agar-Agar und Rote Bete

#### Scenario: Keine mehrdeutigen Zutaten
- **WHEN** die Zutatennamen von `jonas-02` gelesen werden
- **THEN** kommt keine Zutat vor, deren Herkunft tierisch oder nicht tierisch sein kann, etwa Mono- und Diglyceride, Aroma, Vitamin D3, Lecithin ohne Pflanzenangabe, Glycerin, Magnesiumstearat, Zucker oder Saft und Wein (mögliche Klärung mit Gelatine), und kein Markenname und kein Tier im Produktnamen

#### Scenario: Neues Such-Level ohne Code
- **WHEN** eine weitere gültige Level-Datei mit Mechanik Such- & Wimmelbild und eigenem Such-Block im Level-Ordner liegt und in einem Pfad steht
- **THEN** spielt das Spiel dieses Level nach dem nächsten Build mit dessen Listen, ohne Codeänderung

### Requirement: Daten von Kuchen ohne Ei
Das Level `jonas-03` SHALL die Daten seines Puzzle-Spiels tragen: Grundgeld 4 € und drei Schritte (Ei, Butter, Milch) mit je vier Zutaten (ID, Namensschlüssel, passt ja/nein, Preis, optionale Karte). Nicht passende Zutaten sind eindeutig tierisch, passende eindeutig pflanzlich.

#### Scenario: Regelwerte abfragen
- **WHEN** das Spiel das Level `jonas-03` abfragt
- **THEN** enthält es das Grundgeld 4 € und genau drei Schritte mit je vier Zutaten, je Schritt drei passende und eine nicht passende

#### Scenario: Zutaten und Preise
- **WHEN** das Spiel die Zutaten von `jonas-03` abfragt
- **THEN** sind es beim Ei „Apfelmus“ (1 €), „Leinsamen-Ei“ (2 €), „Seidentofu“ (3 €) und „Quark“ (2 €, nicht passend), bei der Butter „Rapsöl“ (2 €), „Pflanzenmargarine“ (3 €), „Kokosöl“ (4 €) und „Butterschmalz“ (3 €, nicht passend), bei der Milch „Haferdrink“ (1 €), „Sojadrink“ (2 €), „Mandeldrink“ (3 €) und „Buttermilch“ (1 €, nicht passend), sofern der Faktencheck keine streicht

#### Scenario: Karten an den Zutaten
- **WHEN** das Spiel die Karten der Zutaten von `jonas-03` abfragt
- **THEN** verweisen Quark auf `egg-substitutes`, Butterschmalz auf `butter-substitutes` und Buttermilch auf `milk-substitutes`, und keine passende Zutat verweist auf eine Karte

#### Scenario: Neues Puzzle-Level ohne Code
- **WHEN** eine weitere gültige Level-Datei mit Mechanik Puzzle & Kombinieren und eigenem Puzzle-Block im Level-Ordner liegt und in einem Pfad steht
- **THEN** spielt das Spiel dieses Level nach dem nächsten Build mit dessen Schritten, ohne Codeänderung

### Requirement: Daten von Sonntagsessen bei Mias Eltern
Das Level `jonas-04` SHALL auf den Dialog `jonas-04-sunday-lunch` verweisen. Dieser Dialog MUST 5 Runden mit den Sprechern Mias Mutter, Onkel, Vater, Tom und Tante haben, je mit drei Antworten (+20 freundlich, 0 ausweichend, −15 belehrend) und warmer Reaktion. Karten hängen nur an zwei −15-Antworten. Tom tritt als neugieriger Gast auf; niemand wird vorgeführt, kein Tier beschrieben.

#### Scenario: Aufbau abfragen
- **WHEN** das Spiel das Level `jonas-04` abfragt
- **THEN** verweist es auf `jonas-04-sunday-lunch` mit genau 5 Runden und je 3 Antworten mit den Werten +20, 0 und −15

#### Scenario: Sprecher
- **WHEN** das Spiel die Sprecher des Dialogs abfragt
- **THEN** sind es der Reihe nach Mias Mutter, Mias Onkel, Mias Vater, Tom und Mias Tante

#### Scenario: Karten an den Antworten
- **WHEN** das Spiel die Karten des Dialogs abfragt
- **THEN** verweist in Runde 2 nur die −15-Antwort auf `plant-protein`, in Runde 5 nur die −15-Antwort auf `b12-supplement`, und keine andere Antwort verweist auf eine Karte

#### Scenario: Neues Dialog-Level ohne Code
- **WHEN** eine weitere gültige Level-Datei mit Mechanik Dialog-Duell und eigenem Dialog im Dialog-Ordner liegt und in einem Pfad steht
- **THEN** spielt das Spiel dieses Level nach dem nächsten Build mit dessen Runden, ohne Codeänderung

### Requirement: Daten der Quiz-Station
Das Level `jonas-05` SHALL mit `quizId` auf das Quiz `jonas-05-first-week` zeigen. Das Quiz MUST fünf Fragen haben, die Level 1 bis 4 abdecken (mindestens eine Frage je Level), mindestens je eine Frage in den Formaten Multiple Choice, Richtig/Falsch und Zuordnen, jede mit `cardId` einer Karte aus Level 1 bis 4 und mit `source`. Es MUST Wortlaut aus `locales/de.json` haben, freundlich und ohne Tierleid.

#### Scenario: Quiz abfragen
- **WHEN** das Spiel das Quiz zu `jonas-05` abfragt
- **THEN** erhält es fünf Fragen mit mindestens einer je Format, und jede Frage hat Quelle und existierende Karte

#### Scenario: Abdeckung der Level
- **WHEN** die Karten der fünf Fragen den Leveln zugeordnet werden (Level 1: `whey-is-milk`, `vegan-label`; Level 2: `gelatine`, `carmine`, `glazing-agents`; Level 3: `egg-substitutes`, `butter-substitutes`, `milk-substitutes`; Level 4: `plant-protein`, `b12-supplement`)
- **THEN** kommt aus jedem der Level 1 bis 4 mindestens eine Karte vor

#### Scenario: Unbekanntes Quiz
- **WHEN** das Spiel ein Quiz mit der ID `gibt-es-nicht` abfragt
- **THEN** erhält es keinen Datensatz
