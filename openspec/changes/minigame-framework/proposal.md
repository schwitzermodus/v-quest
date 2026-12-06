# Proposal

## Why

Der Level-Pfad steht, aber eine offene Station zeigt nur „Kommt bald!“. Bevor die vier Mechaniken (`minigame-reaction` bis `minigame-dialogue`) gebaut werden, braucht V Quest den gemeinsamen Rahmen, in den sie sich einstecken: eine feste Schnittstelle, einen Ergebnis-Screen, Wissenskarten nach Fehlern und ein Lexikon. `minigame-framework` (Roadmap-Issue #8, Change 5) legt das einmal sauber an, damit jedes spätere Minispiel nur noch seine Spielmechanik mitbringt. Am Ende dieses Changes steht der Faktencheck-Meilenstein: Der PO überfliegt die Sammelliste der ersten Wissenskarten.

## What Changes

- **Gemeinsame Minispiel-Schnittstelle (Phaser-frei beschrieben):** Ein Minispiel bekommt Leveldaten und die aktuellen Lebenswerte der Figur (`MinigameInput`) und liefert genau ein Ergebnis (`MinigameResult`): Sterne (0–3), Lebenswert-Änderungen und die IDs der ausgelösten Wissenskarten. Ein Minispiel verbucht nie selbst; der Rahmen prüft das Ergebnis und verbucht es über das bestehende `bookResult` des Spielkerns. Eine Registry ordnet jeder Mechanik ihr Minispiel zu; vorerst ist sie leer.
- **Spielszene als Rahmen:** Eine neue Szene `play` startet das Minispiel einer Station, zeigt die Vorschau-/Platzhalter-Kennzeichnung, wo nötig, und führt nach dem Ende durch Wissenskarten und Ergebnis-Screen. Hat eine offene Station ein registriertes Minispiel, startet der Tipp darauf es direkt; sonst bleibt es beim „Kommt bald!“-Overlay.
- **Verbuchen am Spielende:** Sobald das Minispiel endet, verbucht der Rahmen Sterne, Lebenswert-Änderungen und gesehene Karten gemeinsam und atomar. Wer danach zurückwischt, verliert nichts. Zurück während des Spiels bricht ab und verbucht nichts.
- **Wissenskarten nach Fehlern:** Löst ein Minispiel Karten aus, erscheinen sie nacheinander als Vollbild-Karte (Titel, Text von höchstens 40 Wörtern, Quellentitel, Kennzeichnung „Neu im Lexikon“ bzw. „Schon im Lexikon“) vor dem Ergebnis. Ohne Fehler keine Karte.
- **Ergebnis-Screen:** Sterne (drei Plätze), ein warmer, nie belehrender Titel passend zur Sternzahl, die Änderung jedes betroffenen Lebenswerts, ein Hinweis auf eine neu freigeschaltete Station sowie „Nochmal“ und „Weiter“ (zurück zum Pfad).
- **Lexikon:** Eine neue Szene `lexicon`, vom Pfad über eine große Schaltfläche („Lexikon · 3 Karten“) erreichbar. Sie listet alle bisher gesehenen Karten seitenweise (6 je Seite, kein Scrollen); ein Tipp öffnet die Karte als Vollbild. Leerer Zustand freundlich erklärt.
- **Spielstand wächst um gesehene Karten:** Der Spielstand merkt sich global die IDs der gesehenen Karten (Reihenfolge des ersten Sehens). Format bleibt Version 1, das neue Feld ist optional, alte Spielstände laden unverändert.
- **Wissenskarten als Daten mit Zugriff:** Das Spiel kann Karten aus `src/content/data/cards/` abfragen (`getCard`, `getCards`). Der Change liefert zwei bis drei echte, quellengestützte Beispielkarten (siehe Annahmen) samt Texten in `locales/de.json`.
- **Platzhalter-Minispiel „Rahmen-Test“ nur in der Vorschau:** Damit der PO Ergebnis-Screen, Wissenskarte und Lexikon am iPhone erlebt, zeigt das „Kommt bald!“-Overlay im Vorschau-Modus (`?vorschau`) zusätzlich „Rahmen ausprobieren“. Das startet ein klar gekennzeichnetes Platzhalter-Minispiel mit vier Knöpfen (3 ★ fehlerfrei bis 0 ★ mit drei Fehlern), das die echte Schnittstelle benutzt. In der normalen Adresse ist es weder sichtbar noch erreichbar.
- **Navigation:** Neue Ansichten Spiel, Lexikon und Karte im Browser-Verlauf. Verlaufseinträge entstehen weiter nur synchron im Tipp; Zurück-Taste und Wischgeste führen aus Spiel, Karte und Ergebnis immer zum Pfad. „Rahmen ausprobieren“ ersetzt dafür den Overlay-Eintrag, statt einen weiteren anzulegen.
- **Test-Hook und Tests:** Der nur lesende Hook meldet zusätzlich Spielphase, Karte, Ergebnis und Lexikon. Unit-, E2E- und Smartphone-Layouttests (375 × 635) belegen alle Szenarien. READMEs von `src/ui`, `src/core`, `src/minigames` und `src/content` werden aktualisiert.
- **Texte:** Alle neuen Texte als Schlüssel in `locales/de.json`.

**Nicht im Scope:**
- Jedes echte Minispiel (`minigame-reaction`, `-hidden-object`, `-puzzle`, `-dialogue`) und die Quiz-Station (`quiz-station`); Quizfragen aus Karten
- Pause-Funktion im Minispiel-Rahmen: GDD nennt „Start, Pause, Ergebnis“, aber ohne echtes Spiel gibt es nichts zu pausieren; die Pause kommt mit dem ersten Minispiel mit Zeitdruck (`minigame-reaction`)
- Wirkung der Lebenswerte auf Schwierigkeit; die Schnittstelle reicht sie nur durch
- Lebenswert-Formeln und Balancing, Wirkung der Karten auf Sterne
- Lexikon nach Themen filtern oder durchsuchen, Karten als Favoriten, anklickbare Quellenlinks
- Sound, Illustrationen auf Karten (`assets-and-sound`), Englisch
- Weitere Wissenskarten über die Beispielkarten hinaus (kommen mit den Minispielen und dem Quiz)
- Spielstand zurücksetzen

## Annahmen

1. **Verbuchen beim Spielende, nicht erst auf dem Ergebnis-Screen.** Der Rahmen bucht, sobald das Minispiel sein Ergebnis meldet. So geht nie etwas verloren, wenn jemand während der Karten oder des Ergebnisses zurückwischt oder die Seite schließt. Abbruch mitten im Spiel verbucht nichts und nimmt auch keine Karte ins Lexikon.
2. **Karten kommen vor dem Ergebnis.** Die Karte erklärt den Fehler, solange er frisch ist; das Ergebnis ist der ruhige Abschluss. Es erscheinen höchstens 3 Karten je Spielende (das Minispiel meldet ohnehin nur wenige); weitere werden verbucht, aber nicht automatisch gezeigt, und sind im Lexikon nachlesbar.
3. **Karten erscheinen bei jedem Auslösen, das Lexikon führt sie nur einmal.** Wer einen Fehler wiederholt, sieht die Karte erneut („Schon im Lexikon“). Das Lexikon enthält jede Karte einmal, in der Reihenfolge des ersten Sehens.
4. **Lexikon gilt für das ganze Spiel, nicht je Figur.** Karten sind Wissen, keine Figurenwerte. Der Spielstand bekommt ein globales Feld `seenCards`. Eine Karte, die es im Inhalt nicht mehr gibt, wird im Lexikon übersprungen.
5. **Spielstandformat bleibt Version 1.** `seenCards` ist optional: fehlt es, ist es leer; ist es kein Array aus nicht leeren Zeichenketten ohne Wiederholung, gilt der Spielstand als beschädigt (wie bisher). Ein Versionssprung wäre für ein rein additives Feld unnötig und würde alte Spielstände verwerfen.
6. **`ResultInput` bekommt `cardIds`.** Optionales Feld, im Spielkern verbucht und auf Form geprüft (neuer Ablehnungsgrund `invalid-cards`, Prüfreihenfolge: Figur, Sterne, Lebenswert-Änderungen, Karten, Station im Pfad, Station offen). Dass die IDs im Inhalt existieren, prüft der Rahmen vor dem Verbuchen, weil der Spielkern keine Inhalte kennt.
7. **Ein Ergebnis mit unbekannter Karten-ID oder ungültigen Werten verbucht der Rahmen nicht.** Er meldet einen Entwicklungsfehler (`console.warn`) und zeigt freundlich „Das hat leider nicht geklappt“ mit Weg zurück zum Pfad. Das passiert nur bei einem Fehler im Minispiel, nie im Normalbetrieb.
8. **Platzhalter nur über „Rahmen ausprobieren“ in der Vorschau.** Die vier bestehenden Vorschau-Knöpfe (0 ★ bis 3 ★ direkt verbuchen) bleiben unverändert als Abkürzung. Der Platzhalter ist kein Eintrag in der Registry und nicht über eine Station erreichbar; der Einstieg prüft den Vorschau-Modus, und ein Verlaufseintrag mit Platzhalter ohne Vorschau führt zum Pfad. Er trägt im Spiel den orangen Hinweis „Platzhalter: nur ein Test des Rahmens, kein echtes Spiel“ und verkauft sich nie als Spiel.
9. **Platzhalter-Regeln:** Lebenswert-Änderungen nach der Vorschau-Regel (Sterne − 1) × 5 für die betroffenen Lebenswerte der Station (Quiz-Station: keine). Fehler = 3 − Sterne; für die Fehler werden der Reihe nach die vorhandenen Beispielkarten ausgelöst (0 Fehler keine, 3 Fehler alle vorhandenen, höchstens drei). Gibt es nur zwei Beispielkarten, löst ein dritter Fehler keine weitere aus.
10. **Beispielkarten (alle mit `source`, nur aus GDD-Quellenfamilien; Wortlaut höchstens 40 Wörter, nur was die geöffnete Stelle wörtlich trägt):**

    | ID | Thema | Aussage (Richtung) | geöffnete Quelle (finale Adresse und Titel am 2026-12-06 gelesen) |
    | --- | --- | --- | --- |
    | `whey-is-milk` | Produktwissen | Molkenprotein (Whey) ist tierisches Eiweiß, das bei der Käseherstellung zurückbleibt. Die Seite sagt nicht „Molkenpulver“ und nicht „nicht vegan“; die Karte darf das auch nicht behaupten. | Verbraucherzentrale, „Whey-Protein: Was sollten Sie über Molkenprotein wissen?“, `https://www.verbraucherzentrale.de/wissen/lebensmittel/nahrungsergaenzungsmittel/wheyprotein-was-sollten-sie-ueber-molkenprotein-wissen-80650`. Stelle: „Molkenprotein ist tierisches Eiweiß, das bei der Käseherstellung in der Molke zurückbleibt.“ |
    | `vegan-label` | Produktwissen | Die Kennzeichnung „vegan“ ist freiwillig; allein das Zutatenverzeichnis zeigt nicht sicher, ob ein Lebensmittel vegan ist; die Veganblume zeichnet vegane Produkte aus. | Verbraucherzentrale, „Vegetarische und vegane Lebensmittel erkennen: Worauf muss ich achten?“. Die Adresse leitet um; der Entwickler übernimmt die finale Adresse der geöffneten Seite (die Kurzform `…/so-erkennen-sie-vegetarische-und-vegane-lebensmittel-68457` ist nicht maßgeblich). Stellen: „Die Kennzeichnung "vegan" und "vegetarisch" auf Lebensmitteln ist freiwillig.“ und „Allein durch das Zutatenverzeichnis lässt sich nicht mit Sicherheit erkennen, ob Lebensmittel vegetarisch oder vegan sind.“ |
    | `b12-supplement` (optional) | Ernährung & Nährstoffe | Vegane Ernährung kann für gesunde Erwachsene passen, wenn ein Vitamin-B12-Präparat eingenommen wird; dazu ärztlich beraten lassen (Hinweis des Spiels, keine Aussage der Quelle). | Kandidat: Ernährungs Umschau, „Neubewertung der DGE-Position zu veganer Ernährung“, `https://www.ernaehrungs-umschau.de/print-artikel/15-07-2024-neubewertung-der-dge-position-zu-veganer-ernaehrung/`. Stelle (Abstract): Eignung „unter der Voraussetzung der Einnahme eines Vitamin-B12-Präparats“. Die zuvor genannte DGE-FAQ-PDF-Adresse liefert 404 und entfällt. |

    Die Quellen sind am 2026-12-06 geöffnet und gelesen worden (nur lesend). Trotzdem gilt: **URL und Titel kommen aus der vom Entwickler tatsächlich geöffneten, finalen Seite, nicht aus dieser Tabelle**, und das Abrufdatum ist der Tag des Öffnens. Der Faktentext trägt nur, was die geöffnete Stelle wörtlich hergibt. Findet der Entwickler für die B12-Aussage keine belegbare DGE-Seite (die Ernährungs Umschau ist die Fachzeitschrift der DGE; der Inhalts-Agent entscheidet, ob sie als DGE-Quelle gilt), wird die Karte `b12-supplement` **gestrichen oder durch eine belegbare Karte ersetzt, nicht umformuliert**. Zwei gültige Karten genügen; Platzhalter, Szenarien und Tests hängen nicht an genau drei Karten. Der Inhalts-Agent prüft jede Karte erneut gegen die geöffnete Quelle und trägt sie in `docs/faktencheck.md` ein.
11. **Meilenstein Faktencheck:** Dieser Change enthält die ersten Wissensaussagen. Die PR-Beschreibung nennt die Einträge der Sammelliste (zwei bis drei) ausdrücklich für den PO.
12. **Lexikon-Schaltfläche als eigene Zeile auf dem Pfad** (zwischen Lebenswerte-Leiste und Pfad, 640 × 100). Damit die Zeile Luft hat, haben die Zeilen der Lebenswerte-Leiste 50 statt 56 Spielpixel (Leiste: 3 × 50 + 2 × 2 + 6 = 160 hoch, Code: `src/ui/lifeValuesBar.ts`, endet damit bei `top + 290`), die Lexikon-Zeile steht bei `top + 300` bis `400`, der Pfadbereich beginnt bei `top + 420`, die oberste Stationsmitte liegt 100 darunter. Der Stationsabstand schrumpft auf ≈ 160 (Vorschau ≈ 148). Der pulsierende Ring (Radius ≈ 96) der obersten Station berührt weder die Lexikon-Zeile noch in der Vorschau die Nachbarstation; ein Test belegt das über die Flächen im Test-Hook. Die Schrift wird nie verkleinert.
13. **Lexikon seitenweise statt scrollen:** 6 Karten je Seite, Schaltflächen „‹ Zurück“ und „Weiter ›“ für Seiten. Scrollen per Wischgeste auf dem Spielfeld ist laut `app-shell` ausgeschlossen.
14. **Zahl der Karten zählt nur bekannte Karten.** Schaltfläche auf dem Pfad und Lexikon nennen dieselbe Zahl (`buildLexiconPages(...).total`); Karten-IDs im Spielstand ohne Datensatz zählen nicht.
15. **Das Lexikon bleibt im veröffentlichten Spiel leer, bis das erste echte Minispiel (`minigame-reaction`) Karten auslöst.** Ohne `?vorschau` kann niemand Karten sehen. Das ist gewollt (kein Unfertiges als Spiel verkaufen); die PR-Beschreibung und das Abnahme-Issue sagen es dem PO ausdrücklich.
16. **Doppelte Karten-ID im selben Ergebnis** (`['a','a']`) wird im Spielkern dedupliziert, damit `seenCards` nie Wiederholungen enthält und der Spielstand nie als beschädigt gilt.
17. **Texte als Vorschläge** stehen in design.md, Entscheidung 10. Der Inhalts-Agent prüft sie, die PR-Beschreibung listet sie auf.

## Capabilities

### New Capabilities

- `minigame-interface`: gemeinsame Schnittstelle (Eingabe, Ergebnis), Prüfung und Verbuchen durch den Rahmen, Registry, Start einer Station, Spielszene, Platzhalter-Minispiel in der Vorschau.
- `knowledge-cards`: Wissenskarten als Daten mit Quelle, Zugriff im Spiel, Anzeige nach dem Spielende, Beispielkarten.
- `result-screen`: Ergebnis-Screen nach dem Spielende mit Sternen, Lebenswert-Änderungen, Freischaltung und Weg zurück.
- `lexicon`: Lexikon aller gesehenen Karten mit Seiten, Detailansicht und leerem Zustand.

### Modified Capabilities

- `level-progress`: Karten-IDs werden mit dem Ergebnis gemeinsam verbucht (`cardIds`, Ablehnung bei ungültiger Form).
- `save-game`: gesehene Karten werden mit dem Spielstand gespeichert und geladen.
- `game-content`: Wissenskarten sind abfragbar.
- `level-path-view`: offene Station mit Minispiel startet es; Lexikon-Schaltfläche; Verlauf für Spiel, Lexikon und Karte.
- `preview-mode`: „Rahmen ausprobieren“ im Overlay der Vorschau.

## Impact

- Neu: `src/minigames/` (`types.ts`, `result.ts`, `registry.ts`, `placeholder.ts`), `src/scenes/PlayScene.ts`, `src/scenes/LexiconScene.ts`, `src/ui/knowledgeCardView.ts`, `src/ui/resultView.ts`, `src/ui/lexiconView.ts` (Seitenlogik, Phaser-frei), `src/content/data/cards/*.json` (3 Karten), Unit- und E2E-Tests, Einträge in `docs/faktencheck.md`.
- Geändert: `src/core` (`GameState.seenCards`, `ResultInput.cardIds`, Speicherformat, README), `src/content/index.ts` und `types.ts` (Karten), `src/ui/navigation.ts` (neue Routen, `open(..., { replace })` für „Rahmen ausprobieren“), `src/ui/comingSoonOverlay.ts` (Knopf „Rahmen ausprobieren“), `src/scenes/PathScene.ts` (Lexikon-Zeile, direkter Start), `src/main.ts`, `src/testHook.ts`, `locales/de.json`, `src/config.ts`, READMEs, bestehende Tests mit festem Spielstand `{ characters: {} }`.
- Keine neuen Abhängigkeiten, keine Schemaänderung (das Kartenschema existiert bereits).
