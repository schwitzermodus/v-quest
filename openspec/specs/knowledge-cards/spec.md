# knowledge-cards Specification

## Purpose

Wissenskarten geben nach einem Fehler im Minispiel kurz und freundlich Wissen weiter. Jede Karte mit Faktenaussage stützt sich auf eine geöffnete Quelle, ist am Smartphone gut lesbar und landet danach im Lexikon.

## Requirements

### Requirement: Wissenskarten nach dem Spielende
Löst ein Minispiel Wissenskarten aus, SHALL das Spiel sie nach dem Verbuchen und vor dem Ergebnis-Screen nacheinander als Vollbild-Karte zeigen, höchstens 3 je Spielende. Eine Karte MUST Titel, Text und den Titel ihrer Quelle zeigen sowie ob sie neu im Lexikon ist („Neu im Lexikon“) oder schon darin steht („Schon im Lexikon“). Eine Schaltfläche MUST zur nächsten Karte bzw. beim letzten Mal zum Ergebnis-Screen führen. Ohne ausgelöste Karten MUST das Spiel direkt das Ergebnis zeigen.

#### Scenario: Eine neue Karte
- **WHEN** ein Minispiel mit der Karte `whey-is-milk` endet und sie noch nie gesehen wurde
- **THEN** zeigt das Spiel diese Karte mit Titel, Text, Quellentitel und „Neu im Lexikon“
- **AND** führt „Weiter“ danach zum Ergebnis-Screen

#### Scenario: Mehrere Karten
- **WHEN** ein Minispiel mit drei Karten endet
- **THEN** zeigt das Spiel sie nacheinander in der gemeldeten Reihenfolge mit „Karte 1 von 3“ bis „Karte 3 von 3“ und danach das Ergebnis

#### Scenario: Wiederholter Fehler
- **WHEN** die Karte `whey-is-milk` bereits gesehen wurde und ein weiteres Spiel sie wieder auslöst
- **THEN** zeigt das Spiel die Karte erneut mit „Schon im Lexikon“
- **AND** steht sie im Lexikon weiterhin genau einmal

#### Scenario: Mehr als drei Karten
- **WHEN** ein Minispiel vier Karten meldet
- **THEN** zeigt das Spiel die ersten drei und verbucht alle vier als gesehen

#### Scenario: Keine Karte
- **WHEN** ein Minispiel ohne Karten endet
- **THEN** zeigt das Spiel keine Wissenskarte und direkt das Ergebnis

### Requirement: Wissenskarten als Daten mit Quelle
Jede Wissenskarte SHALL ein Datensatz nach dem bestehenden Kartenschema in `src/content/data/cards/` sein, mit Titel und Text aus `locales/de.json` (höchstens 40 Wörter) und einer Quelle mit `url`, `title` und `accessed`. Das Spiel MUST Karten ohne Phaser über ihre ID und als Gesamtliste abfragen können. Eine neue gültige Datei SHALL ohne Codeänderung abfragbar sein.

#### Scenario: Karte abfragen
- **WHEN** das Spiel die Karte `whey-is-milk` abfragt
- **THEN** erhält es Thema, Titelschlüssel, Textschlüssel und Quelle

#### Scenario: Unbekannte Karte
- **WHEN** das Spiel eine Karten-ID ohne Datensatz abfragt
- **THEN** erhält es „nicht vorhanden“ statt eines Fehlers

#### Scenario: Quellenpflicht
- **WHEN** die Inhaltsprüfung über alle Karten läuft
- **THEN** hat jede Karte eine Quelle mit `https`-Adresse, Titel und Abrufdatum, und die Prüfung besteht

### Requirement: Beispielkarten dieses Changes
Das Spiel SHALL mindestens die Beispielkarten `whey-is-milk` und `vegan-label` (beide Produktwissen) enthalten, dazu `b12-supplement` (Ernährung & Nährstoffe), sofern dafür eine belegbare Quelle gefunden wird; andernfalls entfällt sie. Jede Aussage MUST durch die geöffnete Quelle belegt sein und in `docs/faktencheck.md` stehen. Die Nährstoff-Karte MUST auf ärztlichen Rat verweisen. Keine Karte darf Tierleid beschreiben oder belehren.

#### Scenario: Drei Karten
- **WHEN** die Karten des Spiels abgefragt werden
- **THEN** sind `whey-is-milk` und `vegan-label` darunter

#### Scenario: Faktencheck eingetragen
- **WHEN** `docs/faktencheck.md` nach diesem Change gelesen wird
- **THEN** enthält sie je Karte einen Eintrag mit Datum, Change, ID, Aussage, Quelle und Urteil

#### Scenario: Nährstoff-Karte
- **WHEN** die Nährstoff-Karte `b12-supplement` vorhanden ist und ihr Text gelesen wird
- **THEN** verweist er auf ärztlichen Rat bzw. ärztliche Begleitung und nennt das Spiel nicht als Ersatz für Beratung

### Requirement: Karten lesbar auf dem Smartphone
Jeder Text einer Karte SHALL mindestens 32 Spielpixel groß sein, vollständig in der Karte und im Spielfeld liegen und nicht mit anderen Texten der Karte überlappen, auch bei der längsten Karte und dem längsten Quellentitel. Jede Schaltfläche MUST mindestens 100 × 100 Spielpixel groß sein.

#### Scenario: Layout aller Karten
- **WHEN** jede Karte des Spiels in einem Fenster von 375 × 635 Pixeln angezeigt wird, auch im Vorschau-Modus
- **THEN** liegen alle Texte vollständig in der Karte, überlappen nicht, sind mindestens 32 Spielpixel und mindestens 15 Bildschirmpixel groß, und alle Tippflächen sind mindestens 100 Spielpixel und 44 Bildschirmpixel groß

### Requirement: Karten zu versteckten tierischen Zutaten
Das Spiel SHALL die Produktwissen-Karten `gelatine` (aus Bindegewebe von Tieren), `glazing-agents` (Bienenwachs E 901 und Schellack E 904 in Überzügen), `carmine` (Karmin E 120 aus Schildläusen) und `lactose` (Milchzucker aus Molke) enthalten, je mit einer geöffneten Quelle der Verbraucherzentrale. Jede Aussage MUST durch genau diese Quelle belegt sein und in `docs/faktencheck.md` stehen. Die Karten MUST sachlich bleiben und nichts über Tierleid, Schlachtung oder Gesundheit sagen.

#### Scenario: Neue Karten vorhanden
- **WHEN** die Karten des Spiels abgefragt werden
- **THEN** sind `gelatine`, `glazing-agents`, `carmine` und `lactose` darunter, jede mit Thema Produktwissen, Titel, Text von höchstens 40 Wörtern und einer Quelle auf einer Seite der Verbraucherzentrale

#### Scenario: Faktencheck der neuen Karten
- **WHEN** `docs/faktencheck.md` nach diesem Change gelesen wird
- **THEN** enthält sie für `gelatine`, `glazing-agents`, `carmine` und `lactose` je einen Eintrag mit Datum, Change, ID, Aussage, Quelle mit zitierter Stelle und Urteil

#### Scenario: Ton der Karten
- **WHEN** die Texte der vier neuen Karten gelesen werden
- **THEN** beschreiben sie die Herkunft sachlich, ohne Schlachtung, Leid, Gesundheitsaussage oder Belehrung

#### Scenario: Neue Karten lesbar
- **WHEN** jede neue Karte als Wissenskarte und im Lexikon (mit allen sieben Karten auf zwei Seiten) in einem Fenster von 375 × 635 Pixeln angezeigt wird
- **THEN** bestehen die Layout-Prüfungen der Karten und des Lexikons
