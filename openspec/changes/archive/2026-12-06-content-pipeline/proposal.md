# Proposal

## Why

Der Spielkern verbucht Sterne und Lebenswerte, kennt aber weder Figuren noch Level. `level-path` (Issue #7) braucht als Nächstes die fünf Figuren und Jonas’ Level-Pfad, die Minispiel-Changes danach Dialoge, Wissenskarten und Quizfragen. Legen wir Format und Prüfung jetzt fest, ist jedes weitere Level ein neuer Datensatz statt neuer Code, und eine Wissenskarte ohne Quelle kommt gar nicht erst durch die CI.

## What Changes

- **Schemas:** Je ein JSON-Schema für Figuren, Level, Dialoge, Wissenskarten und Quiz, dazu ein gemeinsames Teilschema für Quellen. Unbekannte Felder werden abgelehnt, damit Tippfehler auffallen.
- **Inhaltsprüfung:** Ein automatischer Check prüft alle Inhaltsdateien gegen ihr Schema und zusätzlich Querverweise (Stationen eines Pfads, verwiesene Wissenskarten), eindeutige Stufen, Textschlüssel in `locales/de.json`, die Länge von Wissenskarten und die Quellenpflicht (`source` mit `url`, `title`, `accessed`) für jede Wissenskarte und jede Quizfrage, samt Plausibilität (kein Abrufdatum in der Zukunft, keine Beispiel-Adressen in Spieldaten). Fehlt der Inhaltsordner oder liegen Dateien außerhalb der Typordner, schlägt der Check fehl. Ein Test über alle Schemas stellt sicher, dass kein Feld Freitext statt Schlüssel erlaubt. Er läuft in der CI als eigener Schritt „Inhalte prüfen“; ein Verstoß macht den Lauf rot.
- **Figuren:** Datensätze für Tom, Mia, Jonas, Aylin und Helga (Stufen 1–5) mit Name, Stufe, Kurzbeschreibung, eigener Farbe und Verfügbarkeit. Im MVP ist nur Jonas verfügbar.
- **Jonas’ Level-Pfad:** Die fünf Stationen aus dem GDD (Wocheneinkauf, Kleingedrucktes, Kuchen ohne Ei, Sonntagsessen, Quiz-Station „Die erste Woche“) als Level-Datensätze mit Mechanik, Lebensbereich und betroffenen Lebenswerten. Die Stations-IDs passen direkt zum Level-Pfad, den der Spielkern zum Verbuchen erwartet.
- **Zugriff im Spiel:** Ein kleines, Phaser-freies Modul `src/content` liefert Figuren, Level und Stationsliste eines Pfads. Neue Dateien im Datenordner werden ohne Codeänderung erkannt. Lint sichert ab, dass `src/content` weder Phaser noch den Validator importiert.
- **Texte:** Namen, Stufenbezeichnungen, Kurzbeschreibungen und Level-Titel kommen neu in `locales/de.json`; die Daten verweisen nur per Schlüssel darauf.
- **Beispiele für Dialog, Wissenskarte und Quiz** liegen nur als Testdaten vor, nicht im Spiel.
- Für Spielende ändert sich sichtbar nichts; die Startszene bleibt unverändert.

**Nicht im Scope:**
- Startbildschirm, Stufenwahl, Anzeige des Level-Pfads, Lebenswerte-Leiste und „bald verfügbar“-Hinweis (`level-path`)
- Minispiel-Schnittstelle, Ergebnis-Screen, Anzeige von Wissenskarten mit Hinweis auf ärztlichen Rat, Lexikon (`minigame-framework`)
- Mechanik-spezifische Leveldaten (Produkte, Rezepte, Suchbilder, Zeitlimits) und die Verknüpfung von Leveln mit Dialogen oder Quiz; das legen die jeweiligen Minispiel-Changes fest und erweitern dafür die Schemas
- Echte Dialoge, Wissenskarten und Quizfragen samt Faktencheck; sie kommen mit `minigame-*` und `quiz-station`
- Pfade für Tom, Mia, Aylin und Helga, Abschnitte, Aufstieg
- Prüfung der Inhalte zur Laufzeit im Browser; die Daten sind durch die CI geprüft
- Automatisches Aufrufen der Quellen-URLs in der CI (prüft weiterhin der Inhalts-Agent)

## Annahmen

1. **Beispiele nur als Testdaten.** Ein Beispiel-Dialog, eine Beispiel-Wissenskarte und ein Beispiel-Quiz belegen Schema und Prüfung, enthalten aber keine Fakten und gehören nicht zum Spiel. So kommt keine ungeprüfte Wissensaussage ins Spiel und `docs/faktencheck.md` bleibt unberührt.
2. **Jede Quizfrage braucht eine Quelle.** `CLAUDE.md` verlangt sie für Quizfragen „mit Faktenaussage“. Fragen in einem Wissensquiz sind praktisch immer Faktenfragen; eine feste Pflicht ist eindeutig prüfbar und konservativ.
3. **Wissenskarten höchstens 40 Wörter.** Das GDD sagt „höchstens etwa 40 Wörter“. Die Prüfung zählt die Wörter des deutschen Kartentexts und lehnt ab 41 ab.
4. **Feste Mengen:** Quiz genau 5 Fragen (GDD), Dialogrunde genau 3 Antworten (GDD), Multiple Choice 2–4 Optionen, Zuordnen 2–4 Paare.
5. **Lebensbereiche** sind die vier aus dem GDD: Einkaufen & Kochen, Soziales Umfeld, Unterwegs, Gesellschaft & Konsum. Die MVP-Tabelle trennt „Einkaufen“ und „Kochen“, beides fällt in „Einkaufen & Kochen“. Die Quiz-Station hat keinen Lebensbereich und keine betroffenen Lebenswerte.
6. **Der Level-Pfad steht in der Figur** als geordnete Liste von Level-IDs. Abschnitte gibt es im MVP nicht.
7. **Figurenfarben** (Vorschlag, `assets-and-sound` darf sie anpassen): Tom `#E4572E`, Mia `#F2A541`, Jonas `#2E86AB`, Aylin `#A23B72`, Helga `#3BB273`.
8. **Kurzbeschreibungen** der Figuren übernehmen Alter und Rolle aus dem GDD, etwa „31, IT-Berater, plant alles in Listen“.
9. **Quellentitel** stehen als Originaltitel in den Daten und werden nicht übersetzt; sie sind bibliografische Angaben, kein Spieltext.
10. **Prüfdatum ist das aktuelle Datum in Deutschland.** Ein Abrufdatum danach ist ein Fehler. Reservierte Beispiel-Adressen (`example.org`, `example.com`, `example.net`, `localhost`) sind nur in Testdaten erlaubt.
11. **Mindestbestand der Spieldaten:** Die Prüfung erwartet mindestens 5 Figuren und 5 Level, damit ein falscher Ordnerpfad nie als fehlerfrei durchgeht.

## Capabilities

### New Capabilities

- `game-content`: Welche Figuren und welcher Level-Pfad im Spiel stehen, wie das Spiel sie abfragt und wie ein neuer Datensatz ohne Codeänderung dazukommt.
- `content-validation`: Format aller Inhaltstypen (Figuren, Level, Dialoge, Wissenskarten, Quiz) und die automatische Prüfung von Schema, Querverweisen, Textschlüsseln, Kartenlänge und Quellenpflicht.

### Modified Capabilities

- `delivery`: Die automatische Prüfung jedes Stands umfasst zusätzlich die Inhaltsprüfung.

## Impact

- Neu: `src/content/schemas/*.schema.json`, `src/content/data/**` (Figuren und Level), `src/content/index.ts` und `src/content/types.ts` (Zugriff im Spiel), `scripts/content/` (Laden und Prüfen der Inhaltsdateien), `tests/content/` (Prüfung der echten Daten), `tests/unit/content/` und `tests/fixtures/content/` (Prüfregeln mit Testdaten).
- Geändert: `locales/de.json` (Figuren, Stufen, Level-Titel), `package.json` (Skript `content:check`, Abhängigkeiten), `vite.config.ts` (Test-Ordner), `tsconfig.json` (`scripts`), `.github/workflows/ci.yml` (Schritt „Inhalte prüfen“), `eslint.config.js` und `tests/unit/core-guardrails.test.ts` (Import-Verbote für `src/content` und `src/**`), `src/content/README.md`.
- Neue Entwicklungs-Abhängigkeiten: `ajv` und `ajv-formats` (nur für die Prüfung, nicht im Spiel-Bundle; Begründung in design.md).
- Keine Änderung an `src/core`, am Spielstandformat oder an Szenen.
