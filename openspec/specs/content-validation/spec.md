# content-validation Specification

## Purpose

Alle Inhalte (Figuren, Level, Dialoge, Wissenskarten, Quiz) folgen einem festen, maschinell geprüften Format. Die Prüfung findet Formfehler, kaputte Verweise, fehlende Texte und fehlende Quellen, bevor ein Stand live geht.

## Requirements

### Requirement: Schema je Inhaltstyp
Für Figuren, Level, Dialoge, Wissenskarten und Quiz SHALL es je ein JSON-Schema geben. Jede Inhaltsdatei MUST gegen das Schema ihres Datenordners geprüft werden. Fehlende Pflichtfelder, falsche Typen, Werte außerhalb erlaubter Listen und unbekannte Felder MUST als Fehler gemeldet werden, mit Datei und betroffenem Feld.

#### Scenario: Gültige Daten
- **WHEN** alle Inhaltsdateien ihrem Schema entsprechen und alle weiteren Prüfungen bestehen
- **THEN** meldet die Inhaltsprüfung keinen Fehler

#### Scenario: Pflichtfeld fehlt
- **WHEN** in der Datei des Levels `jonas-02` das Feld für die Mechanik fehlt
- **THEN** meldet die Inhaltsprüfung einen Fehler mit dieser Datei und dem fehlenden Feld

#### Scenario: Unbekanntes Feld
- **WHEN** eine Figurendatei ein Feld enthält, das im Schema nicht vorkommt, etwa einen Tippfehler im Feldnamen
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und Feldname

#### Scenario: Unbekannte Mechanik
- **WHEN** ein Level eine Mechanik angibt, die nicht zu Reaktion & Geschick, Puzzle & Kombinieren, Dialog-Duell, Such- & Wimmelbild oder Quiz gehört
- **THEN** meldet die Inhaltsprüfung einen Fehler

### Requirement: Lebensbereich und Lebenswerte je Level
Ein Level mit einer Minispiel-Mechanik MUST genau einen der Lebensbereiche Einkaufen & Kochen, Soziales Umfeld, Unterwegs oder Gesellschaft & Konsum angeben. Eine Quiz-Station MUST NOT einen Lebensbereich angeben. Betroffene Lebenswerte MUST aus Beziehungen, Budget und Gelassenheit stammen und dürfen sich nicht wiederholen.

#### Scenario: Minispiel ohne Lebensbereich
- **WHEN** ein Level mit der Mechanik Dialog-Duell keinen Lebensbereich angibt
- **THEN** meldet die Inhaltsprüfung einen Fehler

#### Scenario: Quiz mit Lebensbereich
- **WHEN** ein Level mit der Mechanik Quiz einen Lebensbereich angibt
- **THEN** meldet die Inhaltsprüfung einen Fehler

#### Scenario: Unbekannter Lebenswert
- **WHEN** ein Level als betroffenen Lebenswert „Glück“ angibt oder Budget zweimal nennt
- **THEN** meldet die Inhaltsprüfung einen Fehler

### Requirement: Dateien und IDs
Jede Inhaltsdatei SHALL gültiges JSON in einem bekannten Typordner sein, und ihr Dateiname ohne Endung MUST der ID des Datensatzes entsprechen. Jede andere Datei unterhalb des Inhaltsordners MUST ein Fehler sein, auch direkt im Inhaltsordner. IDs MUST aus Kleinbuchstaben, Ziffern und einzelnen Bindestrichen bestehen.

#### Scenario: Datei direkt im Inhaltsordner
- **WHEN** eine Datei wie `b12.json` direkt im Inhaltsordner liegt statt in einem Typordner
- **THEN** meldet die Inhaltsprüfung einen Fehler mit dieser Datei

#### Scenario: Kaputtes JSON
- **WHEN** eine Inhaltsdatei kein gültiges JSON enthält
- **THEN** meldet die Inhaltsprüfung einen Fehler mit dieser Datei

#### Scenario: Dateiname passt nicht zur ID
- **WHEN** die Datei `jonas-03.json` einen Datensatz mit der ID `jonas-3` enthält
- **THEN** meldet die Inhaltsprüfung einen Fehler mit dieser Datei

#### Scenario: Unbekannter Ordner
- **WHEN** im Inhaltsordner eine Datei in einem Ordner liegt, für den es kein Schema gibt
- **THEN** meldet die Inhaltsprüfung einen Fehler mit dieser Datei

### Requirement: Fehlende Daten schlagen fehl
Die Inhaltsprüfung MUST fehlschlagen, wenn der Inhaltsordner nicht existiert. Die Prüfung der Spieldaten MUST zusätzlich fehlschlagen, wenn sie weniger als fünf Figuren oder weniger als fünf Level findet, damit ein falscher Pfad nie als „keine Fehler“ durchgeht.

#### Scenario: Inhaltsordner fehlt
- **WHEN** die Inhaltsprüfung auf einen Ordner zeigt, der nicht existiert
- **THEN** meldet sie einen Fehler mit dem Ordnerpfad statt einer leeren Fehlerliste

#### Scenario: Zu wenige Spieldaten
- **WHEN** die Prüfung der Spieldaten nur vier Figuren oder keine Level findet
- **THEN** schlägt sie fehl und nennt die gefundene Anzahl

### Requirement: Quellenpflicht
Jede Wissenskarte und jede Quizfrage MUST eine Quelle mit `url`, `title` und `accessed` haben. `url` MUST eine `https`-Adresse sein, `title` MUST nicht leer sein und `accessed` MUST ein gültiges Datum im Format JJJJ-MM-TT sein.

#### Scenario: Karte ohne Quelle
- **WHEN** eine Wissenskarte kein Feld `source` hat
- **THEN** meldet die Inhaltsprüfung einen Fehler mit der Datei der Karte

#### Scenario: Quizfrage ohne Quelle
- **WHEN** die dritte Frage eines Quiz kein Feld `source` hat
- **THEN** meldet die Inhaltsprüfung einen Fehler mit der Datei des Quiz und der betroffenen Frage

#### Scenario: Unvollständige Quelle
- **WHEN** die Quelle einer Wissenskarte kein Abrufdatum hat oder einen leeren Titel
- **THEN** meldet die Inhaltsprüfung einen Fehler

#### Scenario: Falsches Datumsformat
- **WHEN** das Abrufdatum einer Quelle `05.12.2026` oder `2026-02-30` lautet
- **THEN** meldet die Inhaltsprüfung einen Fehler

#### Scenario: Keine https-Adresse
- **WHEN** die Quell-URL `http://example.org` lautet oder keine Adresse ist
- **THEN** meldet die Inhaltsprüfung einen Fehler

#### Scenario: Vollständige Quelle
- **WHEN** eine Wissenskarte eine Quelle mit `https`-Adresse, Titel und dem Abrufdatum `2026-12-06` hat
- **THEN** meldet die Inhaltsprüfung für diese Karte keinen Fehler

### Requirement: Plausible Quellen
Das Abrufdatum einer Quelle MUST NOT nach dem Prüfdatum liegen (aktuelles Datum in Deutschland). In den Spieldaten MUST NOT eine Quelle auf eine reservierte Beispiel-Adresse zeigen: `example.org`, `example.com`, `example.net`, `localhost` oder deren Unterdomains. Testdaten dürfen Beispiel-Adressen verwenden.

#### Scenario: Abrufdatum in der Zukunft
- **WHEN** das Prüfdatum der 2026-12-06 ist und eine Quelle das Abrufdatum `2026-12-07` hat
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und Abrufdatum

#### Scenario: Abrufdatum am Prüftag
- **WHEN** das Prüfdatum der 2026-12-06 ist und eine Quelle das Abrufdatum `2026-12-06` hat
- **THEN** meldet die Inhaltsprüfung dazu keinen Fehler

#### Scenario: Beispiel-Adresse in Spieldaten
- **WHEN** eine Wissenskarte in den Spieldaten die Quelle `https://www.example.org/quelle` oder `https://localhost/quelle` hat
- **THEN** meldet die Prüfung der Spieldaten einen Fehler mit der Datei der Karte

#### Scenario: Beispiel-Adresse in Testdaten
- **WHEN** eine Wissenskarte in den Testdaten die Quelle `https://example.org/quelle` hat
- **THEN** meldet die Inhaltsprüfung der Testdaten dazu keinen Fehler

### Requirement: Texte nur über Schlüssel
Inhaltsdaten SHALL für Spielende sichtbare Texte nur als Schlüssel enthalten. Jeder verwendete Schlüssel MUST in `locales/de.json` als nicht leerer Text existieren. Ausgenommen sind die Angaben einer Quelle.

#### Scenario: Schlüssel fehlt
- **WHEN** ein Level auf einen Titel-Schlüssel verweist, der in `locales/de.json` fehlt
- **THEN** meldet die Inhaltsprüfung einen Fehler mit der Datei und dem fehlenden Schlüssel

#### Scenario: Schlüssel vorhanden
- **WHEN** alle Schlüssel aller Inhaltsdateien in `locales/de.json` stehen
- **THEN** meldet die Inhaltsprüfung dazu keinen Fehler

### Requirement: Schemas erlauben keinen Freitext
Jedes Textfeld in einem Inhaltsschema außerhalb der Quelle MUST entweder die ID sein, als Schlüssel gekennzeichnet sein (Feldname endet auf `Key` oder `Keys`) oder auf feste Werte, ein Muster oder ein Format eingeschränkt sein. Die automatischen Tests MUST jedes Schema darauf prüfen.

#### Scenario: Freitextfeld im Schema
- **WHEN** ein Schema ein Textfeld `label` ohne Einschränkung erlaubt
- **THEN** schlagen die automatischen Tests fehl und nennen Schema und Feld

#### Scenario: Eingeschränkte Felder
- **WHEN** alle Textfelder der Schemas IDs, Schlüssel oder eingeschränkte Werte wie Mechanik, Farbe oder Abrufdatum sind
- **THEN** besteht die Prüfung der Schemas

### Requirement: Querverweise
Verweise zwischen Inhalten MUST auf vorhandene Datensätze zeigen: Jede Station eines Pfads auf ein Level und jeder Kartenverweis in Dialogen und Quiz auf eine Wissenskarte. Eine Station MUST in einem Pfad höchstens einmal vorkommen, und jede Stufe von 1 bis 5 MUST höchstens einer Figur gehören.

#### Scenario: Station ohne Level
- **WHEN** Jonas’ Pfad die Station `jonas-09` enthält, für die es keine Level-Datei gibt
- **THEN** meldet die Inhaltsprüfung einen Fehler mit der Datei von Jonas und der Station

#### Scenario: Doppelte Station
- **WHEN** ein Pfad dieselbe Station zweimal enthält
- **THEN** meldet die Inhaltsprüfung einen Fehler

#### Scenario: Unbekannte Wissenskarte
- **WHEN** eine Dialog-Antwort auf eine Wissenskarte verweist, die es nicht gibt
- **THEN** meldet die Inhaltsprüfung einen Fehler mit der Datei des Dialogs und der Karten-ID

#### Scenario: Stufe doppelt vergeben
- **WHEN** zwei Figuren dieselbe Stufe haben
- **THEN** meldet die Inhaltsprüfung einen Fehler

### Requirement: Verfügbare Figur hat einen Pfad
Eine als verfügbar gekennzeichnete Figur MUST einen Pfad mit mindestens einer Station haben.

#### Scenario: Verfügbar ohne Stationen
- **WHEN** eine Figur als verfügbar gekennzeichnet ist und ihr Pfad leer ist
- **THEN** meldet die Inhaltsprüfung einen Fehler mit der Datei der Figur

### Requirement: Kurze Wissenskarten
Der deutsche Text einer Wissenskarte MUST höchstens 40 Wörter haben. Wörter sind durch Leerraum getrennte Zeichenfolgen.

#### Scenario: Karte mit 40 Wörtern
- **WHEN** der Kartentext in `locales/de.json` genau 40 Wörter hat
- **THEN** meldet die Inhaltsprüfung dazu keinen Fehler

#### Scenario: Karte mit 41 Wörtern
- **WHEN** der Kartentext in `locales/de.json` 41 Wörter hat
- **THEN** meldet die Inhaltsprüfung einen Fehler mit der Datei der Karte und der Wortzahl

### Requirement: Aufbau von Dialogen
Ein Dialog SHALL aus mindestens einer Runde bestehen. Jede Runde MUST einen Sprecher, eine Frage oder einen Spruch und genau drei Antworten haben. Jede Antwort MUST einen Text und eine ganzzahlige Stimmungsänderung von −100 bis 100 haben und darf auf eine Wissenskarte verweisen.

#### Scenario: Runde mit zwei Antworten
- **WHEN** eine Dialogrunde nur zwei Antworten hat
- **THEN** meldet die Inhaltsprüfung einen Fehler

#### Scenario: Gültiger Dialog
- **WHEN** ein Dialog eine Runde mit Sprecher, Spruch und drei Antworten mit Stimmungsänderungen hat
- **THEN** meldet die Inhaltsprüfung für diesen Dialog keinen Fehler

### Requirement: Aufbau von Quiz
Ein Quiz SHALL genau fünf Fragen haben. Jede Frage MUST eines der Formate Multiple Choice (2 bis 4 Optionen, genau eine richtige), Richtig/Falsch oder Zuordnen (2 bis 4 Paare) haben und darf auf eine Wissenskarte verweisen.

#### Scenario: Vier Fragen
- **WHEN** ein Quiz nur vier Fragen hat
- **THEN** meldet die Inhaltsprüfung einen Fehler

#### Scenario: Richtige Option fehlt
- **WHEN** eine Multiple-Choice-Frage drei Optionen hat und als richtige die vierte Option angibt
- **THEN** meldet die Inhaltsprüfung einen Fehler mit der Datei und der betroffenen Frage

#### Scenario: Unbekanntes Format
- **WHEN** eine Frage ein Format angibt, das keines der drei erlaubten ist
- **THEN** meldet die Inhaltsprüfung einen Fehler

#### Scenario: Gültiges Quiz
- **WHEN** ein Quiz fünf Fragen in den drei Formaten hat, jede mit Quelle
- **THEN** meldet die Inhaltsprüfung für dieses Quiz keinen Fehler

### Requirement: Aufbau von Reaktions-Leveln
Ein Level mit der Mechanik Reaktion & Geschick MUST einen Reaktions-Block haben, jedes andere Level MUST NOT einen haben. Der Block MUST Listenziel, Dauer, Grundgeld, Temposteigerung (0 bis 50 %) und Produkte enthalten und keine Karte für durchgerutschte Produkte; Produkt-IDs MUST im Level eindeutig sein, Namen als Textschlüssel vorliegen, Preise ganze Euro von 1 bis 9 sein. Es MUST mindestens ein veganes und ein nicht veganes Produkt geben, und Kartenverweise MUST auf vorhandene Karten zeigen.

#### Scenario: Reaktions-Level ohne Block
- **WHEN** ein Level mit Mechanik Reaktion & Geschick keinen Reaktions-Block hat
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und fehlendem Feld

#### Scenario: Block im falschen Level
- **WHEN** ein Level mit der Mechanik Puzzle & Kombinieren einen Reaktions-Block hat
- **THEN** meldet die Inhaltsprüfung einen Fehler

#### Scenario: Doppelte Produkt-ID
- **WHEN** zwei Produkte eines Levels dieselbe ID haben
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und Produkt-ID

#### Scenario: Unbekannte Karte am Produkt
- **WHEN** ein Produkt auf die Karte `gibt-es-nicht` verweist
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und Karten-ID

#### Scenario: Fehlender Produktname
- **WHEN** der Namensschlüssel eines Produkts in `locales/de.json` fehlt
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und Schlüssel

### Requirement: Kein Erkennungsmerkmal für vegan
Für jedes nicht vegane Produkt eines Reaktions-Levels MUST es ein veganes Produkt im selben Level mit derselben Form und derselben Farbe geben, und jeder Preis eines nicht veganen Produkts MUST auch bei einem veganen Produkt vorkommen, damit weder Aussehen noch Preis verraten, ob etwas vegan ist.

#### Scenario: Zwilling fehlt
- **WHEN** ein Level „Kuhmilch“ als Flasche in Hellblau enthält, aber kein veganes Produkt als Flasche in Hellblau
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und Produkt-ID

#### Scenario: Preis nur bei nicht veganen Produkten
- **WHEN** „Gouda“ als einziges Produkt des Levels 3 € kostet
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und Produkt-ID

#### Scenario: Zwillinge vorhanden
- **WHEN** jedes nicht vegane Produkt ein veganes Gegenstück gleicher Form und Farbe hat und jeder seiner Preise auch bei einem veganen Produkt vorkommt
- **THEN** besteht diese Prüfung

### Requirement: Aufbau von Such-Leveln
Ein Level mit der Mechanik Such- & Wimmelbild MUST einen Such-Block haben, jedes andere Level MUST NOT einen haben. Der Block MUST eine Grundzeit von 30 bis 120 Sekunden, 2 bis 60 Zutaten und 1 bis 10 Listen enthalten; Zutaten- und Listen-IDs MUST im Level eindeutig sein, Namen als Textschlüssel vorliegen, und Kartenverweise MUST auf vorhandene Karten zeigen.

#### Scenario: Such-Level ohne Block
- **WHEN** ein Level mit Mechanik Such- & Wimmelbild keinen Such-Block hat
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und fehlendem Feld

#### Scenario: Block im falschen Level
- **WHEN** ein Level mit der Mechanik Reaktion & Geschick einen Such-Block hat
- **THEN** meldet die Inhaltsprüfung einen Fehler

#### Scenario: Doppelte Zutaten-ID
- **WHEN** zwei Zutaten eines Levels dieselbe ID haben
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und Zutaten-ID

#### Scenario: Unbekannte Karte an einer Zutat
- **WHEN** eine Zutat auf die Karte `gibt-es-nicht` verweist
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und Karten-ID

#### Scenario: Fehlender Zutatenname
- **WHEN** der Namensschlüssel einer Zutat oder einer Liste in `locales/de.json` fehlt
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und Schlüssel

### Requirement: Stimmige Zutatenlisten
Jede Liste eines Such-Levels MUST 3 bis 8 Zutaten enthalten, nur auf Zutaten des Katalogs verweisen und keine Zutat doppelt nennen. Jede Zutat des Katalogs MUST in mindestens einer Liste vorkommen. Das Level MUST mindestens eine tierische und eine nicht tierische Zutat haben. Ein Kartenverweis MUST NOT an einer nicht tierischen Zutat stehen.

#### Scenario: Unbekannte Zutat in einer Liste
- **WHEN** eine Liste auf die Zutat `gibt-es-nicht` verweist
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei, Liste und Zutaten-ID

#### Scenario: Zutat doppelt in einer Liste
- **WHEN** eine Liste „Gelatine“ zweimal nennt
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und Liste

#### Scenario: Zu lange Liste
- **WHEN** eine Liste 9 Zutaten nennt
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und Liste

#### Scenario: Ungenutzte Zutat
- **WHEN** eine Zutat im Katalog steht, aber in keiner Liste vorkommt
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und Zutaten-ID

#### Scenario: Karte an nicht tierischer Zutat
- **WHEN** die nicht tierische Zutat „Kakaobutter“ auf eine Karte verweist
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und Zutaten-ID

#### Scenario: Stimmige Listen
- **WHEN** jede Liste 3 bis 8 bekannte, verschiedene Zutaten nennt, jede Zutat vorkommt und nur tierische Zutaten Karten haben
- **THEN** besteht diese Prüfung

### Requirement: Aufbau von Puzzle-Leveln
Ein Level mit der Mechanik Puzzle & Kombinieren MUST einen Puzzle-Block haben, jedes andere Level MUST NOT einen haben. Der Block MUST ein Grundgeld von 1 bis 20 Euro und 1 bis 4 Schritte enthalten; jeder Schritt MUST eine ID, einen Namens- und einen Fragenschlüssel und genau 4 Zutaten haben, jede Zutat ID, Namensschlüssel, passt ja/nein, Preis (ganze Euro 0 bis 9) und optional eine Karte. Schritt- und Zutaten-IDs MUST im Level eindeutig sein. Alle Schlüssel MUST in `locales/de.json` existieren.

#### Scenario: Puzzle-Level ohne Block
- **WHEN** ein Level mit Mechanik Puzzle & Kombinieren keinen Puzzle-Block hat
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und fehlendem Feld

#### Scenario: Block im falschen Level
- **WHEN** ein Level mit der Mechanik Such- & Wimmelbild einen Puzzle-Block hat
- **THEN** meldet die Inhaltsprüfung einen Fehler

#### Scenario: Doppelte Zutaten-ID
- **WHEN** zwei Zutaten eines Levels dieselbe ID haben
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und Zutaten-ID

#### Scenario: Fehlender Name
- **WHEN** der Namensschlüssel einer Zutat in `locales/de.json` fehlt
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und Schlüssel

### Requirement: Stimmige Puzzle-Zutaten
Jeder Schritt eines Puzzle-Levels MUST mindestens 2 passende und mindestens 1 nicht passende Zutat haben. Eine Karte MUST NOT an einer passenden Zutat hängen und MUST in den Karten existieren. Die Summe der billigsten passenden Zutaten aller Schritte MUST höchstens das Grundgeld betragen, damit die Runde ohne Budget lösbar ist.

#### Scenario: Schritt ohne nicht passende Zutat
- **WHEN** alle vier Zutaten eines Schritts passen
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und Schritt

#### Scenario: Karte an passender Zutat
- **WHEN** die passende Zutat „Apfelmus“ auf eine Karte verweist
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und Zutaten-ID

#### Scenario: Unbekannte Karte
- **WHEN** eine Zutat auf die Karte `gibt-es-nicht` verweist
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und Karten-ID

#### Scenario: Zu knappes Grundgeld
- **WHEN** die billigsten passenden Zutaten zusammen 5 € kosten und das Grundgeld 4 € beträgt
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei

### Requirement: Dialog-Verweis an Dialog-Leveln
Ein Level mit der Mechanik Dialog-Duell MUST ein Feld `dialogueId` haben, jedes andere Level MUST NOT eines haben. Die ID MUST auf einen vorhandenen Dialog im Ordner `dialogues` zeigen; der Dateiname eines Dialogs MUST seiner ID entsprechen.

#### Scenario: Dialog-Level ohne Verweis
- **WHEN** ein Level mit Mechanik Dialog-Duell kein `dialogueId` hat
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und fehlendem Feld

#### Scenario: Verweis im falschen Level
- **WHEN** ein Level mit der Mechanik Puzzle & Kombinieren ein `dialogueId` hat
- **THEN** meldet die Inhaltsprüfung einen Fehler

#### Scenario: Dialog fehlt
- **WHEN** `dialogueId` auf einen Dialog zeigt, den es nicht gibt
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei des Levels und Dialog-ID

### Requirement: Stimmige Dialoge
Jede Runde eines Dialogs MUST genau eine Antwort mit dem höchsten `moodChange` haben, und dieser MUST größer als 0 sein; mindestens eine Antwort MUST einen negativen `moodChange` haben. Beträge von `moodChange` MUST höchstens 30 betragen. Eine Karte MUST nur an negativen Antworten hängen und existieren.

#### Scenario: Zwei beste Antworten
- **WHEN** zwei Antworten einer Runde denselben höchsten `moodChange` haben
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und Runde

#### Scenario: Keine negative Antwort
- **WHEN** alle drei Antworten einer Runde einen `moodChange` von 0 oder mehr haben
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und Runde

#### Scenario: Karte an freundlicher Antwort
- **WHEN** eine Antwort mit positivem `moodChange` auf eine Karte verweist
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und Antwort

### Requirement: Texte von Dialogen
Alle Textschlüssel eines Dialogs MUST in `locales/de.json` existieren, und jede Antwort MUST eine Reaktion haben. Ein Spruch MUST höchstens 90, eine Antwort höchstens 60 und eine Reaktion höchstens 80 Zeichen lang sein; die drei Antworten einer Runde MUST sich um höchstens 30 % vom längsten Text unterscheiden.

#### Scenario: Reaktion fehlt
- **WHEN** eine Antwort keinen `reactionKey` oder einen Schlüssel ohne Text in `locales/de.json` hat
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und Schlüssel

#### Scenario: Antwort zu lang
- **WHEN** der Text einer Antwort 61 Zeichen lang ist
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und Schlüssel

#### Scenario: Gültiger Dialog
- **WHEN** jede Runde eine eindeutig beste, mindestens eine negative Antwort, vorhandene Texte, Reaktionen und Karten und ähnlich lange Antworten hat
- **THEN** meldet die Inhaltsprüfung für diesen Dialog keinen Fehler

### Requirement: Quiz-Verweis an Quiz-Leveln
Ein Level mit der Mechanik Quiz MUST ein Feld `quizId` haben, jedes andere Level MUST NOT eines haben. Die ID MUST auf ein vorhandenes Quiz im Ordner `quizzes` zeigen; der Dateiname eines Quiz MUST seiner ID entsprechen.

#### Scenario: Quiz-Level ohne Verweis
- **WHEN** ein Level mit Mechanik Quiz kein `quizId` hat
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und fehlendem Feld

#### Scenario: Verweis im falschen Level
- **WHEN** ein Level mit der Mechanik Dialog-Duell ein `quizId` hat
- **THEN** meldet die Inhaltsprüfung einen Fehler

#### Scenario: Quiz fehlt
- **WHEN** `quizId` auf ein Quiz zeigt, das es nicht gibt
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei des Levels und Quiz-ID

### Requirement: Stimmige Quiz-Fragen
Jede Frage eines Quiz MUST einen Verweis `cardId` auf eine vorhandene Wissenskarte haben. Bei Zuordnen MUST jede linke und jede rechte Bezeichnung innerhalb der Frage eindeutig sein. Texte von Prompt, Optionen und Paaren MUST in `locales/de.json` vorhanden sein, ein Prompt höchstens 140 Zeichen, eine Option oder Paar-Bezeichnung höchstens 50 Zeichen.

#### Scenario: Frage ohne Karte
- **WHEN** eine Frage eines Quiz kein `cardId` hat
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und Frage

#### Scenario: Doppelte rechte Bezeichnung
- **WHEN** zwei Paare einer Zuordnen-Frage denselben rechten Schlüssel haben
- **THEN** meldet die Inhaltsprüfung einen Fehler

#### Scenario: Zu langer Prompt
- **WHEN** der Text einer Frage 141 Zeichen hat
- **THEN** meldet die Inhaltsprüfung einen Fehler mit Datei und Frage

#### Scenario: Gültiges Quiz-Level
- **WHEN** `jonas-05` auf das Quiz `jonas-05-first-week` verweist und dieses fünf stimmige Fragen hat
- **THEN** meldet die Inhaltsprüfung keinen Fehler
