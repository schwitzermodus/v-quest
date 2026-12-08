# Proposal

## Why

Station 1 ist spielbar, Station 2 „Das Kleingedruckte“ zeigt noch „Kommt bald!“. `minigame-hidden-object` (Roadmap-Issue #10, Change 7) baut das zweite echte Minispiel mit der Mechanik Such- & Wimmelbild: Jonas liest Zutatenlisten und findet versteckte tierische Zutaten wie Molkenpulver, Gelatine oder Schellack. Damit kommt das Produktwissen des GDD („erkennen, dass Molkenpulver tierisch ist“) dorthin, wo es am meisten Spaß macht, und der Lebenswert Gelassenheit wirkt zum ersten Mal über zwei Level.

## What Changes

- **Neues Minispiel „Das Kleingedruckte“ (Such- & Wimmelbild):** Eine Runde zeigt nacheinander sechs Zutatenlisten fiktiver Produkte, je eine Liste pro Bildschirm. Jede Zutat ist ein großes, antippbares Feld. Wer eine tierische Zutat antippt, hat sie gefunden (grün markiert); wer eine nicht tierische (pflanzlich oder mineralisch wie Meersalz) antippt, macht einen Fehlgriff (freundlicher Hinweis „… ist nicht tierisch. Genau hinschauen lohnt sich.“). Mit „Nächste Liste ›“ wird geblättert; nicht gefundene tierische Zutaten werden dabei kurz als „Übersehen“ aufgedeckt, die Uhr steht so lange. Eine Liste ist ganz pflanzlich, damit auch „nichts antippen“ eine richtige Antwort ist.
- **Bedenkzeit statt Tempo:** Die ganze Runde hat eine Bedenkzeit (Grundzeit 60 s aus den Leveldaten plus 3 s je volle 10 Punkte Gelassenheit, also 75 s bei Gelassenheit 50). Läuft sie ab, endet die Runde mit „Zeit um!“, sonst nach der letzten Liste mit „Alles gelesen!“. Mit Einführung und Aufdecken dauert eine Runde etwa 1–2 Minuten (GDD).
- **Nachvollziehbare Regeln (Phaser-frei, mit Unit-Tests, deterministisch per Seed):** Punkte = Gefundene − Fehlgriffe; 3/2/1 Sterne ab allen / zwei Dritteln / einem Drittel der tierischen Zutaten der Runde. Gelassenheit +5 bei vollständiger Runde ohne Übersehen mit höchstens 1 Fehlgriff, −5 bei Zeitablauf oder mindestens 3 Fehlern. Der Startwert bestimmt nur die Reihenfolge der Listen.
- **Wissenskarten nach Übersehen:** Vier neue, belegte Karten `gelatine`, `glazing-agents` (Bienenwachs und Schellack), `carmine` und `lactose`; Molkenpulver nutzt `whey-is-milk`. Fehlgriffe lösen keine Karte aus, nur einen Hinweis.
- **Leveldaten statt Code:** `jonas-02.json` bekommt einen Block `hiddenObject` (Grundzeit, Zutatenkatalog mit tierisch ja/nein und optionaler Karte, Listen aus Zutaten-IDs). Schema und Inhaltsprüfung lernen den Block.
- **Pause und Abbruch wie beim Wocheneinkauf:** Pause-Schaltfläche, automatische Pause bei Hintergrund oder Fokusverlust, Weiter nur per Tipp; die Pause-Tafel verdeckt die Zutatenliste ganz (kein Lesen in der Pause). Zurück verbucht nichts.
- **Gemeinsame Bausteine:** Zufall aus dem Startwert, Uhrformat und die Bausteine der Runde (Schaltfläche, Pille, Pause-Tafel, automatische Pause) wandern nach `src/minigames/shared/` und werden von beiden Minispielen genutzt, ohne Verhalten des Wocheneinkaufs zu ändern.
- **Registry, Pfad, Vorschau:** Such- & Wimmelbild ist registriert. Station 2 startet ohne Vorschau direkt (wie bisher erst ab 1 Stern an Station 1); in der Vorschau erscheint „Bereit?“ mit „Spiel starten“. Szenarien und Tests, die heute das „Kommt bald!“-Overlay an Station 2 nutzen, ziehen auf Station 3 um.
- **Tests:** Unit-Tests für Regeln, Daten und Inhaltsprüfung; schlanke E2E-Läufe ohne Wartezeiten (Bot nach Hook, keine langen Zeitläufe); Größentests aller Listen bei 375 × 635.

**Nicht im Scope:**
- Echte Grafiken, Sounds und Credits (`assets-and-sound`); Etikett und Felder werden gezeichnet
- Mehrdeutige Zutaten (Mono- und Diglyceride E 471, „Aroma“, Vitamin D3, Lecithin ohne Herkunftsangabe, Glycerin, Magnesiumstearat, Zucker) und eine Antwort „unklar, nachfragen“ (Annahme 6)
- E-Nummern als Feldbeschriftung (die Karten nennen sie; Annahme 7)
- Weitere Such-Level, Bildschirm-Wimmelbilder mit Szenen statt Listen, Zufallsauswahl von Listen
- Zeitdruck abschaltbar (Barrierefreiheit, Phase 4), Balancing nach Playtest
- Ein Pause-Dienst im Rahmen: Pause bleibt Sache des Minispiels, nur die Bausteine werden geteilt
- Änderungen am Spielstandformat, Ergebnis-Screen, Lexikon oder Spielkern

## Annahmen

1. **Sechs Listen pro Runde, alle aus den Leveldaten, Reihenfolge per Startwert.** So ist die Zahl der tierischen Zutaten je Runde fest (6), und die Sterne sind für alle gleich fair. „Nochmal“ mischt die Reihenfolge neu (mit festem `seed` gleich).
2. **Sterne:** Punkte = Gefundene − Fehlgriffe (Fehlgriff zählt einfach, nicht doppelt wie beim Wocheneinkauf: Hier ist ein Fehlgriff ein Lesemoment, kein Hektik-Fehler; wer alles antippt, landet trotzdem bei 0 Sternen). 3 ★ ab 6 Punkten (alle gefunden, kein Fehlgriff), 2 ★ ab 4, 1 ★ ab 2 (⌈⅔ T⌉ und ⌈⅓ T⌉ bei T = 6).
3. **Gelassenheit (GDD „Vorschlag“):** +5, wenn alle Listen gelesen sind, nichts übersehen und höchstens 1 Fehlgriff („gute Vorbereitung, Erfolge“); −5 bei Zeitablauf oder mindestens 3 Fehlern aus Fehlgriffen und Übersehenen („verlorene Zeitduelle, Fehler“); sonst 0. Andere Lebenswerte ändern sich nicht.
4. **Wirkung ins nächste Level:** Bedenkzeit = Grundzeit + 3 s × ⌊Gelassenheit / 10⌋ (0 → 60 s, 50 → 75 s, 100 → 90 s). Ein guter Wocheneinkauf (Gelassenheit 55) bringt also keine, 60 drei Sekunden mehr; nie unspielbar.
5. **Übersehen und nicht erreicht:** Übersehen sind tierische Zutaten einer Liste, die beim Blättern oder beim Zeitablauf auf dem Bildschirm stand und nicht gefunden war; nur sie lösen Karten aus. Listen, die wegen Zeitablauf nie erschienen sind, zählen zu den möglichen Punkten, aber nicht als Übersehen.
6. **Nur eindeutige Zutaten:** Jede Zutat ist klar tierisch oder klar nicht tierisch (pflanzlich oder mineralisch), belegt durch Verbraucherzentrale bzw. durch einen Namen, der Pflanze oder Mineral nennt. Mehrdeutige Zutaten fehlen ganz, statt als „unklar“ markiert zu werden; dazu zählen auch Säfte, weil sie mit Gelatine geklärt sein können (Karte `gelatine`). Begründung in design.md, Entscheidung 3.
7. **Felder zeigen Namen, keine E-Nummern** („Schellack“, nicht „E 904“): Wer die Nummer nicht kennt, könnte nur raten. Die Karten nennen die E-Nummern, damit man sie beim nächsten Einkauf wiedererkennt.
8. **Fiktive Produkte** mit freundlichen Namen („Fruchtgummi Regenbogen“, „Kokos-Curry Sonntagstopf“), keine Marken, keine Tiere im Namen. Die Reihenfolge der Zutaten ist erfunden und keine Mengenangabe.
9. **Lesbarkeit:** eine Liste pro Bildschirm, Blättern statt Scrollen, höchstens 8 Zutaten in zwei Spalten mit 20 Spielpixeln Lücke, Felder 320 × 110 Spielpixel, Schrift 32 Spielpixel, Namen umbrechen nur an Leerzeichen oder Bindestrich in höchstens zwei Zeilen (zu breite Wörter am Bindestrich, wie beim Wocheneinkauf).
10. **Aufdecken stoppt die Uhr:** Das kurze Aufdecken übersehener Zutaten (1,5 s) kostet keine Bedenkzeit, damit Lernen nicht bestraft wird.
11. **Gemeinsame Bausteine statt Kopie:** Der Wocheneinkauf nutzt danach dieselben Bausteine; seine Regeln, Texte, Maße und Tests bleiben unverändert und belegen, dass sich nichts verschoben hat.
12. **Texte** sind Vorschläge in design.md, Entscheidung 9; der Inhalts-Agent prüft sie, die PR-Beschreibung listet sie auf.

## Capabilities

### New Capabilities

- `minigame-hidden-object`: Mechanik Such- & Wimmelbild am Beispiel „Das Kleingedruckte“: Ablauf, Antippen, Blättern, Aufdecken, Bedenkzeit, Rundenende, Sterne, Gelassenheit, Karten, Pause, Abbruch, Darstellung, Lesbarkeit, Startwert und Test-Hook.

### Modified Capabilities

- `minigame-interface`: Such- & Wimmelbild ist registriert.
- `level-path-view`: Station 2 startet ihr Spiel direkt; Beispiele für „Kommt bald!“ ziehen auf Station 3 um.
- `preview-mode`: „Bereit?“-Overlay auch für Station 2; das Beispiel „Ohne Vorschau“ zieht auf Station 3 um.
- `game-content`: Level `jonas-02` trägt die Daten des Kleingedruckten.
- `content-validation`: Aufbau von Such-Leveln wird geprüft.
- `knowledge-cards`: vier neue Karten zu versteckten tierischen Zutaten.

## Impact

- Neu: `src/minigames/hiddenObject/` (`rules.ts` Phaser-frei, `index.ts` mit dem `MinigameModule`, `labelView.ts`), `src/minigames/shared/` (`random.ts`, `clock.ts`, `text.ts`, `roundUi.ts`), Karten `src/content/data/cards/{gelatine,glazing-agents,carmine,lactose}.json`, Unit-Tests `tests/unit/hiddenObject*.test.ts`, E2E `tests/e2e/hidden-object.spec.ts`.
- Geändert: `src/content/schemas/level.schema.json`, `src/content/types.ts`, `src/content/data/levels/jonas-02.json`, `scripts/content/validateContent.ts`, `locales/de.json`, `src/minigames/host.ts` (Hook-Typ als Vereinigung), `registry.ts`, `src/minigames/reaction/{random,rules,index,productView}.ts` (nur Umzug in gemeinsame Bausteine), `src/testHook.ts`, bestehende E2E-Tests (`level-path`, `preview`, `framework`, `sizes`), `tests/e2e/helpers.ts`, READMEs, `docs/faktencheck.md`.
- Keine neuen Abhängigkeiten, keine Änderung am Spielstandformat.
