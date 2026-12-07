# Proposal

## Why

Der Minispiel-Rahmen steht, aber im veröffentlichten Spiel zeigt jede Station noch „Kommt bald!“, und das Lexikon bleibt leer. `minigame-reaction` (Roadmap-Issue #9, Change 6) baut das erste echte Minispiel: Level 1 „Der große Wocheneinkauf“ mit der Mechanik Reaktion & Geschick. Damit ist Jonas’ Pfad zum ersten Mal spielbar, Sterne und Lebenswerte entstehen aus echtem Spiel, und die Wissenskarte zu Whey taucht dort auf, wo der Fehler passiert.

## What Changes

- **Neues Minispiel „Der große Wocheneinkauf“ (Reaktion & Geschick):** Produkte ziehen auf drei Regalböden von rechts nach links vorbei. Antippen (oder ein Wisch, der auf dem Produkt beginnt) legt ein Produkt in den Wagen. Vegane Produkte zählen für Jonas’ Liste (15 Sachen) und kosten Spielgeld; nicht vegane Produkte sind ein Fehlgriff und wandern freundlich zurück ins Regal. Die Runde endet, wenn die Liste voll ist, die Zeit (75 s) abläuft oder das Geld für nichts mehr reicht. Das Tempo steigt im Lauf der Runde um 20 %. Maus und Touch wirken gleich.
- **Ablauf einer Runde:** kurze Einführung mit „Los geht’s!“, laufende Runde mit Zeit, Geld, Pause-Schaltfläche und Wagen-Zähler, kurzes Abschluss-Banner („Liste komplett!“, „Zeit um!“, „Das Geld ist alle!“), danach meldet das Spiel sein Ergebnis an den Rahmen. Wissenskarten, Ergebnis-Screen, „Nochmal“ und „Weiter“ kommen unverändert aus dem Rahmen.
- **Nachvollziehbare Regeln (Phaser-frei, mit Unit-Tests):** Sterne aus Treffern minus doppelten Fehlgriffen, Lebenswert-Änderungen für Budget und Gelassenheit, ausgelöste Karten, Rundenende. Alle Zahlen stehen in den Leveldaten bzw. in design.md.
- **Lebenswerte wirken auf die Runde:** Budget bestimmt das Spielgeld (20 € + 1 € je 10 Punkte), Gelassenheit das Tempo (±10 %). So wirkt ein Lebenswert spürbar ins nächste Einkaufslevel, wie im GDD beschrieben.
- **Wissenskarten nach Fehlgriffen:** Wer „Whey-Pulver“ in den Wagen legen will, bekommt nach der Runde die vorhandene Karte `whey-is-milk`. Die Zuordnung steht in den Leveldaten, nicht im Code. Durchrutschen, Geldmangel und Zeitablauf lösen keine Karte aus.
- **Pause:** Pause-Schaltfläche in der Runde; das Spiel pausiert außerdem von selbst, wenn die Seite in den Hintergrund geht oder das Fenster den Fokus verliert. Weiter geht es nur per „Weiter“. Zurück (Schaltfläche, Taste, Wischgeste) bricht wie bisher ab und verbucht nichts.
- **Darstellung bis `assets-and-sound`:** Produkte sind runde Kärtchen mit einer gezeichneten Packungsform (Flasche, Block, Schachtel, Dose, Becher, Ecke, Beutel, Rund) in Produktfarbe, Name und Spielpreis. Keine Emojis, keine Tiere. Farbe, Form und Preis verraten nicht, ob ein Produkt vegan ist.
- **Leveldaten statt Code:** `jonas-01.json` bekommt einen Block `reaction` mit Produkten (Name als Schlüssel, vegan ja/nein, Spielpreis, Form, Farbe, optional Karte), Listenziel, Dauer, Grundgeld und Temposteigerung. Das Level-Schema und die Inhaltsprüfung lernen den Block.
- **Deterministisch testbar:** Der Rahmen gibt jedem Minispiel einen Startwert (Seed) mit. Ohne Angabe ist er zufällig; mit `seed=<Zahl>` in der Adresse ist er fest, sodass E2E-Tests einen Lauf genau vorhersagen. Spielende sehen davon nichts. Der nur lesende Test-Hook meldet Phase, Zeit, Geld, Zähler und die Produkte mit Lage.
- **Registry und Pfad:** Reaktion & Geschick ist registriert. Station 1 startet im normalen Spiel direkt das Spiel. In der Vorschau öffnet sie weiter ein Overlay, jetzt mit „Spiel starten“ zusätzlich zu den Abkürzungsknöpfen 0–3 ★ und „Rahmen ausprobieren“.
- **Tests:** Unit-Tests der Regeln und Daten, E2E-Läufe (fehlerfrei, mit Whey-Fehlgriff, Pause, Fokusverlust, Abbruch, Vorschau) in Touch und Maus, Layouttests bei 375 × 635. Bestehende Tests, die das „Kommt bald!“-Overlay an Station 1 im normalen Spiel nutzen, ziehen auf Station 2 um.

**Nicht im Scope:**
- Echte Grafiken, Sounds, Musik und Credits (`assets-and-sound`, Change 11); Animationen über einfache Tweens hinaus
- Neue Wissenskarten (es wird nur `whey-is-milk` genutzt; Karten zu Gelatine, Schellack o. Ä. und die Nutzung von `vegan-label` kommen mit `minigame-hidden-object`)
- Fleisch- und Fischprodukte sowie Grenzfälle (Honig, Äpfel, Brot, Margarine, Nudeln, Sojajoghurt, Schokolade): bewusst weggelassen, siehe Annahme 5
- Weitere Reaktions-Level, Schwierigkeitsstufen, Highscores, Bestzeit
- Zeitdruck abschaltbar (Barrierefreiheit, Phase 4 der Roadmap)
- Balancing nach Playtest; die Werte sind Startwerte in den Leveldaten
- Pause-Dienst im Rahmen für alle Minispiele: Die Pause gehört in diesem Change dem Reaktionsspiel; ein gemeinsamer Dienst entsteht, wenn ein zweites Minispiel mit Zeitdruck kommt

## Annahmen

1. **Spielziel als Einkaufsliste:** Jonas „plant alles in Listen“. Ziel sind 15 vegane Produkte; die Runde endet sofort, wenn die Liste voll ist. Die Dauer ist höchstens 75 s (GDD: 45–90 s). Weil das Geld (25 €) nicht für alle veganen Produkte reicht, lässt man die 4-€-Produkte meist liegen; damit kommt etwa die Hälfte aller Produkte infrage, und ein fehlerfreier, kluger Lauf dauert rechnerisch etwa 45–50 s (15 Treffer bei ≈ 0,49 passenden Produkten je 1,4 s, plus Laufweg). Das Tempo steigt über die Runde um 20 % (Leveldatenwert), damit es nicht gemächlich wirkt.
2. **Sterne:** Punktzahl = Produkte im Wagen − 2 × Fehlgriffe. Ab 15 Punkten (Listenziel) 3 ★, ab 10 2 ★, ab 5 1 ★, darunter 0 ★. 3 ★ heißt also: Liste voll und kein Fehlgriff. Ein Fehlgriff kostet bei voller Liste genau einen Stern. Vorbeiziehende Produkte und am Geld gescheiterte Käufe sind keine Fehlgriffe.
3. **Lebenswerte (GDD „Vorschlag“, begründete Startwerte):**
   - Budget +5, wenn die Liste voll ist und mindestens 3 € übrig sind („clever eingekauft“); Budget −5, wenn mindestens ein Kauf am Geld gescheitert ist („teure Ersatzprodukte, Fehlkäufe“); sonst 0. Scheitert ein Kauf und ist die Liste trotzdem voll mit 3 € Rest, gilt −5 (nicht beides).
   - Gelassenheit +5, wenn die Liste voll ist und kein Fehlgriff passiert ist („Erfolge“); Gelassenheit −5 bei mindestens 3 Fehlgriffen oder wenn die Zeit vor voller Liste abläuft („verlorene Zeitduelle, Fehler“); sonst 0.
   - Beziehungen bleibt unverändert (die Station betrifft sie nicht).
4. **Wirkung ins nächste Level:** Spielgeld = 20 € + ⌊Budget / 10⌋ € (Budget 50 → 25 €, 0 → 20 €, 100 → 30 €). Tempo-Faktor = 1,1 − 0,2 × Gelassenheit / 100 (50 → 1,0; 0 → 1,1; 100 → 0,9). Wenig Gelassenheit macht es also etwas hektischer, nie unspielbar.
5. **Produktauswahl konservativ:** Nur Produkte, deren Zuordnung eindeutig ist und deren Name sie verrät oder allgemein bekannt ist. Vegan: Haferflocken, Linsen, Reis, Kartoffeln, Zwiebeln, Karotten, Kichererbsen, Haferdrink, Tofu, Erbsen-Protein, Veganer Käse, Vegane Würstchen. Nicht vegan: Kuhmilch, Butter, Eier, Gouda, Whey-Pulver. Kein Fleisch, kein Fisch, kein Honig, keine Äpfel (Obstüberzüge wie Schellack oder Bienenwachs sind möglich, Thema von Level 2): Der Level spielt in Jonas’ Umstiegsphase (Milch und Ei sind die typischen Stolpersteine), und so braucht es keine Darstellung, die in die Nähe von Tierleid kommt. Die endgültige Liste prüft der Inhalts-Agent; streicht er ein Produkt, ändern sich nur Daten.
6. **Spielpreise sind Fantasiepreise in ganzen Euro** (1, 2 oder 4 €) und keine Aussage über reale Preise. Grundnahrungsmittel kosten 1–2 €, Ersatzprodukte, Käse und Proteinpulver 4 €. Jeder Preis eines nicht veganen Produkts kommt auch bei einem veganen vor, damit der Preis nichts verrät. So entsteht der Budget-Druck des GDD („teure Ersatzprodukte“), ohne eine Preisbehauptung zu belegen.
7. **Karten nur nach Fehlgriffen:** Fehlgriff „Whey-Pulver“ → `whey-is-milk` (die Karte erklärt genau das). Durchrutschen ist kein Fehler (wer aufs Budget achtet, lässt teure Produkte bewusst liegen) und löst keine Karte aus. `vegan-label` passt besser zu Level 2 („Das Kleingedruckte“), `b12-supplement` zu keinem Fehler dieses Levels; beide werden hier nicht ausgelöst. Keine neue Karte, daher keine neue Quelle; die Produktliste trägt der Inhalts-Agent trotzdem als geprüfte Zuordnung in `docs/faktencheck.md` ein.
8. **Pause automatisch, Weiter nur per Tipp:** Geht die Seite in den Hintergrund oder verliert das Fenster den Fokus, pausiert die laufende Runde. Sie läuft erst nach „Weiter“ wieder, damit niemand beim Zurückkehren überrascht wird. Einführung und Abschluss-Banner pausieren nicht (dort läuft keine Spielzeit).
9. **Zeit nach echter Zeit, mit Sicherung:** Die Spielzeit folgt der echten Zeit (`smoothStep: false`). Ein einzelnes Bild bringt die Runde aber höchstens 100 ms weiter, damit ein Ruckler kein Produkt überspringt. Unter 10 Bildern pro Sekunde läuft die Spielzeit daher langsamer als die Uhr; das ist gewollt.
10. **Wischen = Tippen am Wischbeginn:** Beginnt ein Wisch auf einem Produkt, zählt er wie ein Tipp. Ein Wisch, der neben einem Produkt beginnt, nimmt nichts. So gibt es keine versehentlichen Fehlgriffe beim Wischen über das Regal.
11. **Vorschau behält das Overlay an Station 1.** Im normalen Spiel startet Station 1 direkt. In der Vorschau öffnet sie das Overlay mit „Spiel starten“, den Abkürzungsknöpfen 0–3 ★ und „Rahmen ausprobieren“, damit der PO weiterhin in Sekunden Station 2–5 freischalten und den Rahmen testen kann. Der Platzhalter bleibt deshalb auch für Station 1 erreichbar, nur in der Vorschau und gekennzeichnet.
12. **Seed nur über die Adresse:** `seed` ist eine ganze Zahl von 0 bis 4294967295; jeder andere Wert wird ignoriert (dann zufällig). Ein fester Seed ändert nur die Reihenfolge der Produkte, nie Regeln, Sterne oder Speicher. „Nochmal“ nutzt mit festem Seed denselben Ablauf, sonst einen neuen.
13. **Texte** sind Vorschläge in design.md, Entscheidung 10; der Inhalts-Agent prüft sie, die PR-Beschreibung listet sie auf.

## Capabilities

### New Capabilities

- `minigame-reaction`: Mechanik Reaktion & Geschick am Beispiel „Der große Wocheneinkauf“: Ablauf, Steuerung, Regeln für Geld, Rundenende, Sterne, Lebenswerte und Karten, Wirkung der Lebenswerte, Pause, Darstellung, Lesbarkeit, Startwert und Test-Hook.

### Modified Capabilities

- `minigame-interface`: Eingabe enthält einen Startwert; Reaktion & Geschick ist registriert; Start aus dem Vorschau-Overlay ersetzt den Overlay-Eintrag.
- `level-path-view`: Station 1 startet ihr Spiel direkt; „Kommt bald!“ nur für Stationen ohne Minispiel; veraltete Overlay-Einträge von Stationen mit Minispiel führen zum Pfad.
- `preview-mode`: Overlay einer Station mit Minispiel bietet in der Vorschau „Spiel starten“; Abkürzungsknöpfe und „Rahmen ausprobieren“ gelten für das Overlay jeder offenen Station; die Vorschau-Formel gilt nur für Abkürzungsknöpfe und Platzhalter, nicht für das echte Spiel.
- `game-content`: Level `jonas-01` trägt die Daten des Wocheneinkaufs.
- `content-validation`: Aufbau von Reaktions-Leveln wird geprüft.

## Impact

- Neu: `src/minigames/reaction/` (`rules.ts` und `random.ts` Phaser-frei, `index.ts` mit dem `MinigameModule`, `productView.ts`), `src/seed.ts` (Startwert aus der Adresse), Unit-Tests `tests/unit/reaction*.test.ts`, E2E `tests/e2e/reaction.spec.ts`, Helfer in `tests/e2e/helpers.ts`.
- Geändert: `src/content/schemas/level.schema.json`, `src/content/types.ts`, `src/content/data/levels/jonas-01.json`, `scripts/content/validateContent.ts`, `locales/de.json`, `src/minigames/types.ts` (`seed`), `host.ts` (Test-Hook-Meldung), `registry.ts`, `src/scenes/PlayScene.ts`, `src/scenes/PathScene.ts`, `src/ui/pathView.ts`, `src/ui/comingSoonOverlay.ts`, `src/ui/navigation.ts` (`effectiveRoute`), `src/testHook.ts`, `tests/unit/minigames-guardrails.test.ts` (rekursiv), bestehende E2E-Tests (`level-path.spec.ts`, `sizes.spec.ts`), READMEs, `docs/faktencheck.md`.
- Keine neuen Abhängigkeiten, keine Änderung am Spielstandformat.
