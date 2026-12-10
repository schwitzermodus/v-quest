# V Quest – Game Design Document

Stand: 2026-12-01 · Sascha · Quelle: [Claude Doc](https://claude.ai/artifact/1YLCEvdrEZU9bh4CYzga27)

> Dieses Dokument ist die Produktvision. Verbindlich im Detail sind die Specs unter `openspec/specs/`.

## Vision & Zielgruppe

V Quest ist ein kostenloses Browser-Spiel aus Minispielen. Fünf befreundete Figuren mit unterschiedlicher Lebensweise meistern darin ihren Alltag. Unterhaltung steht an erster Stelle, Wissen kommt nebenbei.

- **Zielgruppe:** breit gemischt ab 16 Jahren, von Allesessern bis zu langjährig Veganen. Die gewählte Erfahrungsstufe holt jede Person dort ab, wo sie steht.
- **Wirkung:** Wer spielt, soll schmunzeln, sich wiedererkennen und nebenbei etwas mitnehmen.
- **Tonalität:** humorvoll und warmherzig. Witze entstehen aus Situationen, nie auf Kosten von Menschen oder Tieren. Weder Allesesser noch Veganer werden vorgeführt und am wenigsten Tiere.

**Leitplanken**

- **Kein Tierleid:** Massentierhaltung, Schlachtung o. Ä. werden weder explizit gezeigt noch beschrieben, aber Probleme werden trotzdem angesprochen. Tiere erscheinen ausschließlich positiv.
- **Keine Belehrung:** Das Spiel bewertet keine Lebensentscheidung. In Dialogen gewinnen die freundlichen, souveränen Antworten, nicht die rechthaberischen.
- **Belegte Fakten:** Jede Wissensaussage trägt eine Quelle (siehe Wissensmodul).
- **Hobbyprojekt:** kostenlos, ohne Werbung und ohne Käufe. Code öffentlich auf GitHub.

## Spielprinzip

Jede Figur hat einen Level-Pfad aus kurzen Minispielen. Sterne treiben den Fortschritt, drei Lebenswerte geben den Entscheidungen Gewicht.

- **Level-Pfad:** eine Karte mit Stationen, wie bei klassischen Puzzle-Spielen. Jede Station ist ein Minispiel oder eine Quiz-Station. Das nächste Level öffnet sich ab 1 Stern.
- **Sterne (1–3):** messen, wie gut ein Level gelöst wurde. Gesammelte Sterne schalten neue Abschnitte frei.
- **Lebenswerte:** gelten levelübergreifend für die Figur, Skala 0–100 (Vorschlag). Sie verändern die Ausgangslage des nächsten Levels, führen aber nie zum Game Over.
- **Aufstieg:** Ist der Pfad einer Stufe abgeschlossen, kann man optional zur nächsten Stufe aufsteigen und spielt dann deren Figur. Vorschlag für „abgeschlossen“: alle Level mit mindestens 1 Stern und die letzte Quiz-Station bestanden.

| Lebenswert | steigt durch | sinkt durch | wirkt sich aus auf |
| --- | --- | --- | --- |
| Beziehungen | freundliche, souveräne Antworten, gemeinsames Kochen | Streit, Belehren, Absagen | Stimmung in Dialog-Duellen, Einladungen |
| Budget | clever einkaufen, selbst kochen | teure Ersatzprodukte, Fehlkäufe | verfügbares Geld im nächsten Einkaufslevel |
| Gelassenheit | gute Vorbereitung, Erfolge | verlorene Zeitduelle, Fehler, Konflikte | Bedenkzeit und Tempo in Reaktions- und Dialogleveln |

**Spielschleife · ein Level vom Pfad bis zur Freischaltung**

```mermaid
flowchart LR
  P["Level-Pfad<br/>nächste Station wählen"] --> M["Minispiel<br/>eine von vier Mechaniken"]
  M --> E["Ergebnis<br/>1–3 Sterne, Lebenswerte ±"]
  E -- "nächstes Level frei" --> P
  M -- "bei Fehler" --> W["Wissenskarte<br/>erklärt Fehler, ins Lexikon"]
  E -- "Abschnitt fertig" --> Q["Quiz-Station<br/>nach 4–6 Leveln, 5 Fragen"]
  Q -- "Pfad fertig" --> A["Aufstieg (optional)<br/>zur Figur der nächsten Stufe"]
```

Jedes Minispiel endet im Ergebnis. Von dort geht es zurück auf den Pfad, nach einem Abschnitt zur Quiz-Station und am Ende des Pfads zum optionalen Aufstieg.

## Erfahrungsstufen & Ensemble

Zu jeder der fünf Stufen gehört eine feste Figur. Die fünf sind ein Freundeskreis und tauchen gegenseitig in ihren Pfaden auf. Namen und Charaktere sind Vorschläge.

| Stufe | Figur (Vorschlag) | Perspektive | Typische Herausforderungen |
| --- | --- | --- | --- |
| 1 Allesesser | **Tom**, 38, Hobby-Grillmeister, Kollege von Jonas | neugierig-skeptisch, probiert zum ersten Mal vegan | erstes veganes Gericht, Grillfest, Sprüche im Büro selbst erleben |
| 2 Vegetarier | **Mia**, 29, Grundschullehrerin, Partnerin von Jonas, liebt Käse | kennt Verzicht, hängt an Milchprodukten | versteckte Zutaten (Gelatine, Lab), Käse ersetzen, Bäckerei |
| 3 Im Umstieg | **Jonas**, 31, IT-Berater, plant alles in Listen | will es richtig machen, hat noch keine Routinen | Einkauf, Rezepte umbauen, Familienessen bei Mias Eltern |
| 4 Frisch vegan | **Aylin**, 26, Hobby-Foodbloggerin, Begeisterung pur | überzeugt, aber noch unsicher im Gegenwind | Restaurant, Date, Kantine, Fragen schlagfertig beantworten |
| 5 Langjährig vegan | **Helga**, 61, seit 25 Jahren vegan, Gemüsegarten | hat alles schon gehört, gelassene Mentorin | Info-Stand, Kosmetik und Kleidung, Neulinge begleiten |

- **Gleiche Situation, andere Rolle:** Szenarien kommen in mehreren Perspektiven vor. Beim Grillfest kämpft Tom mit seinem ersten Gemüsespieß, Aylin verteidigt ihren Teller, Helga bringt den Salat mit, über den alle reden.
- **Aufstieg:** Beim Wechsel in die nächste Stufe übernimmt man deren Figur. Die bisherige bleibt als Nebenfigur im Ensemble.

## Minispiele & Lebensbereiche

Vier wiederverwendbare Mechaniken tragen alle Level. Ein neues Level ist im Kern ein neuer Datensatz, kein neuer Code.

| Mechanik | So spielt es sich | Dauer (Richtwert) | Beispiel |
| --- | --- | --- | --- |
| Reaktion & Geschick | unter Zeitdruck greifen, sortieren, scannen | 45–90 s | Produkte ziehen am Regal vorbei: vegane in den Wagen, der Rest bleibt liegen |
| Puzzle & Kombinieren | Zutaten und Teile kombinieren, ohne Zeitdruck | 2–3 min | Kuchenrezept: Ei, Butter und Milch passend ersetzen |
| Dialog-Duell | aus drei Antworten die passende wählen, ein Stimmungsbalken reagiert | 3–5 min | Onkel am Esstisch: „Und wo kriegst du dein Protein her?“ |
| Such- & Wimmelbild | versteckte Details in einer Szene finden | 1–2 min | Zutatenliste nach tierischen Inhaltsstoffen absuchen |

| Lebensbereich | Szenarien (Auswahl) |
| --- | --- |
| Einkaufen & Kochen | Supermarkt, Wochenmarkt, Kochen für Gäste, Meal-Prep |
| Soziales Umfeld | Familienessen, Grillfest, Date, WG-Kühlschrank, Geburtstag |
| Unterwegs | Kantine, Bäckerei, Restaurant, Raststätte, Urlaub |
| Gesellschaft & Konsum | Info-Stand in der Fußgängerzone, Kleidung & Kosmetik, Diskussion im Büro, Social Media |

Die Aktivismus-Aktion bleibt im Ton der Leitplanken: ein freundlicher Info-Stand mit Kostproben und neugierigen Passanten, keine Schockbilder.

## Wissensmodul

Wissen kommt in zwei Formen ins Spiel: eingebettet in die Minispiele und gebündelt in Quiz-Stationen am Ende eines Abschnitts. Jede Aussage ist belegt.

- **Themen:** Produktwissen, Ernährung & Nährstoffe, Umwelt & Klima, Tiere. Tiere kommen nur positiv vor, etwa mit Fähigkeiten, Sozialverhalten und Kuriositäten.
- **Eingebettet:** Das Wissen ist Teil der Aufgabe, z. B. erkennen, dass Molkenpulver tierisch ist. Nach einem Fehler erscheint eine kurze Wissenskarte (höchstens etwa 40 Wörter, mit Quelle). Jede gesehene Karte landet im Lexikon.
- **Quiz-Stationen:** alle 4–6 Level eine Station mit 5 Fragen aus den Karten des Abschnitts. Formate: Multiple Choice, Richtig/Falsch, Zuordnen. 3, 4 oder 5 richtige Antworten ergeben 1, 2 oder 3 Sterne.
- **Hinweis im Spiel:** Das Spiel ersetzt keine Ernährungsberatung. Karten zu Nährstoffen verweisen auf ärztlichen Rat.

| Bereich | Orientierung | Rolle |
| --- | --- | --- |
| Ernährung & Nährstoffe | DGE, BfR, Fachstudien | Pflichtquelle für Gesundheitsaussagen |
| Umwelt & Klima | Umweltbundesamt, begutachtete Studien | Pflichtquelle für Zahlen |
| Produktwissen | Verbraucherzentrale, Lebensmittelrecht, V-Label | Zutaten, Siegel, E-Nummern |
| Praxistipps | ProVeg, The Vegan Society | Ersatzprodukte, Rezepte, Alltagstipps |
| Tiere | zoologische Fachquellen | positive Fakten |

**Quellenpflicht technisch:** Jede Wissenskarte ist ein Datensatz mit Feld `source` (URL, Titel, Abrufdatum). Fehlt es, schlägt der CI-Check fehl. Claude Code recherchiert Karten mit Quelle, du gibst sie im Pull Request frei.

## Look & Feel

V Quest sieht aus wie ein flacher 2D-Cartoon in kräftigen, freundlichen Farben und mit runden Formen. Grafik und Sound stammen aus freien Asset-Packs.

- **Asset-Quellen:** Basis ist Kenney (CC0), ergänzt durch itch.io und OpenGameArt. Erlaubt sind nur CC0 oder CC-BY. Jede Datei bekommt einen Eintrag in `assets/CREDITS.md` mit Quelle und Lizenz.
- **Figuren:** Sie werden aus modularen Charakter-Packs zusammengesetzt, jede Figur mit eigener Farbe als Erkennungszeichen. Reichen die Packs nicht, kommt hier zuerst eine eigene Illustration ins Spiel.
- **Sound:** CC0-Effekte für Treffer, Fehler und Sterne, dazu ein ruhiger Loop pro Lebensbereich. Ton ist von Beginn an abschaltbar.
- **Bedienung:** Mobile-first im Browser, mit großen Touch-Zielen. Auf dem Desktop funktioniert auch die Maus.

## MVP: Vertical Slice „Im Umstieg zu vegan“

Der erste spielbare Stand zeigt Jonas’ Pfad mit vier Minispielen (je eins pro Mechanik) und einer Quiz-Station. Ziel ist, dass er nach 2–3 Wochen auf GitHub Pages läuft.

| # | Level | Mechanik | Bereich | Inhalt | Lebenswerte |
| --- | --- | --- | --- | --- | --- |
| 1 | Der große Wocheneinkauf | Reaktion & Geschick | Einkaufen | Produkte ziehen vorbei. Vegane kommen in den Wagen, das Budget läuft mit. | Budget, Gelassenheit |
| 2 | Das Kleingedruckte | Such- & Wimmelbild | Einkaufen | Auf Zutatenlisten versteckte tierische Zutaten finden, z. B. Molkenpulver, Gelatine, Schellack | Gelassenheit |
| 3 | Kuchen ohne Ei | Puzzle & Kombinieren | Kochen | Mias Geburtstagskuchen: Ei, Butter und Milch passend ersetzen | Beziehungen, Budget |
| 4 | Sonntagsessen bei Mias Eltern | Dialog-Duell | Soziales Umfeld | Fragen und Sprüche der Familie freundlich parieren, mit Tom als Gast am Tisch | Beziehungen, Gelassenheit |
| 5 | Quiz-Station „Die erste Woche“ | Quiz | – | 5 Fragen aus den Wissenskarten der Level 1–4 | – |

**Außerdem im MVP:** Startbildschirm mit Stufenwahl (alle fünf Figuren sichtbar, vier davon als „bald verfügbar“), Level-Pfad, Sterne, Lebenswerte-Anzeige, Wissenskarten mit Lexikon, lokaler Spielstand, deutsche Texte über i18n, automatisches Deployment.

**Nicht im MVP:** weitere Stufen, Aufstieg, Englisch, Barrierefreiheit, Konto, App.

**Fertig, wenn:**

- [ ] Das Spiel läuft im mobilen Browser und auf dem Desktop über den GitHub-Pages-Link.
- [x] Alle vier Level und die Quiz-Station sind durchspielbar und vergeben 1–3 Sterne.
- [x] Lebenswerte ändern sich nachvollziehbar und beeinflussen das jeweils nächste Level.
- [x] Jede Wissenskarte hat eine Quelle, das Lexikon zeigt alle gesehenen Karten.
- [x] Nach einem Neuladen ist der Spielstand noch da.
- [x] Kein Text steht fest im Code, alles kommt aus `de.json`.
- [ ] Drei Testspieler aus unterschiedlichen Stufen haben gespielt, ihr Feedback ist erfasst (Vorlage: [playtest.md](playtest.md)).

## Technik & Architektur

Empfehlung: Phaser mit TypeScript und Vite. Inhalte liegen als Datendateien vor, der Spielstand im Browser hinter einer austauschbaren Schnittstelle. Bei jedem Merge deployen GitHub Actions auf GitHub Pages.

| Baustein | Wahl | Warum |
| --- | --- | --- |
| Engine | Phaser (aktuelle stabile Version, beim Setup prüfen) | ausgereifte 2D-Web-Engine; ihr Szenen-Modell passt zu Minispielen; viele Beispiele, mit denen Claude Code gut arbeitet |
| Sprache & Build | TypeScript (strict), Vite | Typsicherheit für Inhaltsdaten, schneller Dev-Server, statischer Build für Pages |
| Inhalte | JSON-Dateien mit JSON-Schema | Level, Dialoge und Wissenskarten lassen sich ohne Codeänderung pflegen; die CI prüft sie |
| Texte | i18next, `locales/de.json`, später `en.json` | keine Texte im Code, Englisch ohne Umbau |
| Spielstand | `localStorage` hinter einem `SaveRepository`-Interface | ein späteres Konto mit Sync tauscht nur die Implementierung |
| Tests | Vitest für die Spiellogik, Playwright für den Smoke-Test im Browser | du testest als PO das Spielgefühl, Regeln prüft die Maschine |
| CI/CD | GitHub Actions: Lint, Typecheck, Tests, Schema- und Quellen-Check, Deploy auf Pages | nur ein grüner Build geht live |
| Apps (später) | Capacitor | verpackt den Web-Build für iOS und Android |

Godot wäre für native Apps stark. Sein Web-Export ist aber schwerer und lädt langsamer, deshalb ist für Web-first Phaser der direktere Weg.

**Kernprinzip der Architektur:** Jede Mechanik ist ein wiederverwendbares Minispiel-Modul mit gleicher Schnittstelle. Es bekommt Leveldaten und den Zustand der Lebenswerte und liefert ein Ergebnis zurück: Sterne, Änderungen der Lebenswerte und ausgelöste Wissenskarten. Der Spielkern verbucht das Ergebnis, speichert und gibt das nächste Level frei.

| Modul | Aufgabe |
| --- | --- |
| `core` | Spielstand, Lebenswerte, Sterne, Fortschritt, `SaveRepository` |
| `content` | Schemas und Daten für Figuren, Level, Dialoge, Wissenskarten, Quizfragen |
| `minigames` | Rahmen (Start, Pause, Ergebnis) und die vier Mechaniken |
| `scenes` | Start, Stufenwahl, Level-Pfad, Ergebnis, Lexikon |
| `ui` | wiederverwendbare Elemente: Buttons, Lebenswerte-Leiste, Wissenskarte |

## Entwicklungsprozess

> **Stand 2026-12-05:** Der Ablauf ist inzwischen agentisch. Du gibst nur Richtung vor und nimmst live ab; siehe [docs/workflow.md](workflow.md). Der folgende Abschnitt beschreibt den ursprünglichen Plan.

Du steuerst als Product Owner über OpenSpec-Proposals und testest den Stand auf GitHub Pages. Claude Code schreibt Specs, Code und Tests.

**Einmalig zum Start**

1. Öffentliches Repo `v-quest` auf GitHub anlegen und lokal in Claude Code (Desktop) öffnen.
2. OpenSpec im Repo initialisieren. Den Projektkontext aus den Abschnitten Vision, Look & Feel und Technik befüllen.
3. Dieses Dokument als `docs/game-design.md` ablegen. Es bleibt die Produktvision, die Specs sind die verbindliche Detailebene.
4. Eine `CLAUDE.md` mit Konventionen anlegen: Leitplanken zum Ton, Quellenpflicht, keine Texte im Code, ein Change pro Pull Request.

**Pro Change**

1. Du nennst das nächste Thema aus dem Change-Schnitt unten. Claude Code erstellt das Proposal mit Tasks und Spec-Szenarien.
2. Du prüfst das Proposal und gibst es frei oder kommentierst es. Es wird erst gebaut, wenn du zugestimmt hast.
3. Claude Code setzt den Change auf einem Branch um und öffnet einen Pull Request. Die CI muss grün sein.
4. Du mergst. GitHub Pages aktualisiert sich, du spielst den neuen Stand an.
5. Der Change wird archiviert, die Specs zeigen danach den aktuellen Stand des Spiels.

**Change-Schnitt für das MVP**

| # | Change | Inhalt |
| --- | --- | --- |
| 1 | `project-setup` | Phaser, TypeScript, Vite, i18n-Grundgerüst, CI, Deploy auf Pages, leere Startszene online |
| 2 | `game-core` | Spielstand, Lebenswerte, Sterne, Fortschritt, `SaveRepository`, Unit-Tests |
| 3 | `content-pipeline` | Schemas für Figuren, Level, Dialoge, Wissenskarten und Quiz, Quellen-Check in der CI |
| 4 | `level-path` | Stufenwahl, Level-Pfad für Jonas, Lebenswerte-Leiste |
| 5 | `minigame-framework` | gemeinsame Schnittstelle, Ergebnis-Screen, Wissenskarte, Lexikon |
| 6 | `minigame-reaction` | Level 1 „Der große Wocheneinkauf“ |
| 7 | `minigame-hidden-object` | Level 2 „Das Kleingedruckte“ |
| 8 | `minigame-puzzle` | Level 3 „Kuchen ohne Ei“ |
| 9 | `minigame-dialogue` | Level 4 „Sonntagsessen bei Mias Eltern“ |
| 10 | `quiz-station` | Station 5 „Die erste Woche“ |
| 11 | `assets-and-sound` | Asset-Packs einbinden, Sounds, Credits, Feinschliff |

## Roadmap nach dem MVP

Nach dem MVP wächst V Quest in vier weiteren Phasen. Zuerst kommt Jonas’ Pfad in voller Länge, dann folgen die übrigen Stufen, danach Englisch und Barrierefreiheit, zuletzt Konto und Apps. Termine legen wir nach dem MVP fest.

```mermaid
flowchart TB
  P1["Phase 1 · MVP<br/>Vertical Slice: Jonas mit 4 Leveln und einer Quiz-Station<br/>Web, Deutsch, lokaler Spielstand · Ziel: 2–3 Wochen"]
  G1{{"Gate: Playtest mit drei Spielern aus verschiedenen Stufen ausgewertet"}}
  P2["Phase 2 · Pfad Jonas komplett<br/>10–12 Level über alle vier Lebensbereiche<br/>Aufstieg zur nächsten Stufe, Balancing der Lebenswerte"]
  G2{{"Gate: Ein Pfad ist von Anfang bis Ende spielbar, der Aufstieg funktioniert"}}
  P3["Phase 3 · Weitere Stufen<br/>Pfade für Tom, Mia, Aylin und Helga<br/>gleiche Mechaniken, neue Leveldaten und Perspektiven"]
  G3{{"Gate: Alle fünf Stufen sind spielbar"}}
  P4["Phase 4 · Englisch und Barrierefreiheit<br/>Englische Texte über die vorhandene i18n-Struktur<br/>Zeitdruck abschaltbar, Schriftgrößen, Farbkontraste"]
  G4{{"Gate: Entscheidung, ob Konto und Apps den Aufwand lohnen"}}
  P5["Phase 5 · Konto und Apps<br/>Optionales Konto mit Spielstand-Sync<br/>iOS- und Android-App per Capacitor"]
  P1 --> G1 --> P2 --> G2 --> P3 --> G3 --> P4 --> G4 --> P5
```

Jede Raute steht für ein Gate. Die nächste Phase beginnt erst, wenn dessen Kriterium erfüllt ist.

## Offene Punkte & Risiken

Vier Entscheidungen sind noch offen. Das größte Risiko ist der Zeitrahmen, gefolgt vom Ton.

**Offen**

- [x] Figurennamen und -charaktere bestätigen oder ändern
- [ ] Was nach „Langjährig vegan“ kommt: Endlos-Modus, Mentor-Rolle oder Ende
- [ ] Formeln für die Lebenswerte nach dem ersten Playtest feinjustieren
- [ ] Prüfen, ob die freien Charakter-Packs für fünf unterscheidbare Figuren reichen

| Risiko | Gegenmaßnahme |
| --- | --- |
| 2–3 Wochen sind knapp für vier Mechaniken | Mechaniken bewusst einfach halten, Grafik-Feinschliff als letzter Change |
| Der Ton kippt ins Belehrende | Leitplanken in der `CLAUDE.md`, Dialoge im Pull Request gegenlesen, Testspieler aus mehreren Stufen |
| Fehler bei Gesundheitsaussagen | Quellenpflicht mit CI-Check, Faktencheck jeder Karte durch den Inhalts-Agenten, Sammelliste zum Gegenlesen |
| Lizenzprobleme bei Assets | nur CC0 oder CC-BY, Pflege der Credits-Datei |
| Ruckeln im mobilen Browser | früh auf einem echten Smartphone testen, Assets klein halten |
