## Why

Station 3 „Kuchen ohne Ei“ zeigt noch „Kommt bald!“. Mit dem Puzzle-Minispiel ist die dritte der vier Mechaniken spielbar: ein ruhiges Level ohne Zeitdruck, in dem Ersatz-Zutaten für Ei, Butter und Milch gewählt werden und das Geld (Budget) eine echte Abwägung ist. Issue #11.

## What Changes

- Neue Mechanik `puzzle` als Minispiel „Kuchen ohne Ei“: drei Schritte (Ei, Butter, Milch), je vier Zutaten zur Auswahl (drei passen mit unterschiedlichem Preis, eine ist tierisch), Spielgeld aus Budget, Sterne aus Fehlgriffen, Lebenswerte Beziehungen und Budget, Wissenskarten nach Fehlgriffen.
- Level `jonas-03` bekommt einen Puzzle-Block (Daten statt Code); Schema, Typen und Inhaltsprüfung werden erweitert.
- Drei neue Wissenskarten mit Quelle (`egg-substitutes`, `butter-substitutes`, `milk-substitutes`).
- Registry trägt das Minispiel ein; „Kommt bald!“ wandert in Tests und Specs von Station 3 auf Station 4.

## Capabilities

### New Capabilities
- `minigame-puzzle`: Ablauf, Geld, Auswahl, Sterne, Lebenswerte, Karten, Darstellung und Test-Hook des Backspiels.

### Modified Capabilities
- `content-validation`: Prüfung des Puzzle-Blocks.
- `game-content`: Daten von `jonas-03`.
- `minigame-interface`: Registry nennt Puzzle & Kombinieren als registriert.
- `level-path-view`: „Kommt bald!“-Beispiel und Vorwärts-Szenario beziehen sich auf Station 4.
- `preview-mode`: Szenario „Ohne Vorschau“ bezieht sich auf Station 4.

## Impact

- `src/minigames/puzzle/` (neu: `rules.ts`, `recipeView.ts`, `index.ts`), `registry.ts`, `host.ts` (Hook-Typ `puzzle`), `shared/` wiederverwendet.
- `src/content/` (Schema, Typen, `jonas-03.json`, drei Karten, README), `scripts/content/validateContent.ts`, `locales/de.json`.
- Tests: Unit (Regeln, Ansicht, Registry, Inhalt), E2E `puzzle.spec.ts`, Anpassung von `level-path`, `framework`, `preview`, `sizes`, Lexikon (10 statt 7 Karten), `docs/faktencheck.md`.

## Annahmen

1. Das GDD nennt keine Zahlen; Grundgeld 4 € plus 1 € je 10 Budget (Budget 50 = 9 €), Preise 1 bis 4 € laut Spec. Die billigste Kombination (4 €) ist mit Budget 0 gerade bezahlbar, die teuerste (10 €) nie mit Budget 50.
2. Die Wahl ist ein Schritt-für-Schritt-Ablauf mit je 4 Feldern (2 × 2), nicht Ziehen und Ablegen: mobil verlässlicher, Mindestgrößen einhaltbar.
3. Pro Schritt passen drei Zutaten, eine ist tierisch; alle passenden sind pflanzlich und eindeutig. Zutatenliste ist ein Entwurf, der Inhalts-Agent streicht Unsicheres.
4. Sterne: 3 − Fehlgriffe, mindestens 0. Es gibt keine Zeit, also keine Gelassenheit-Änderung.
5. Lebenswerte in 5er-Schritten wie bei den anderen Spielen: Beziehungen +5 ohne Fehlgriff, −5 bei 3; Budget +5 bei ≥ 3 € Rest, −5 bei 0 € Rest.
6. Zu teure Zutaten sind kein Fehlgriff (Tipp ohne Folgen), und die Rest-Regel verhindert Sackgassen.
7. Quellen für die Karten (Kandidaten: Verbraucherzentrale, ProVeg) öffnet der Inhalts-Agent selbst; Karten nur mit geprüfter Quelle.
8. Level-Spezifisches Fachwissen (Quark, Butterschmalz, Buttermilch = Milchprodukt) ist eindeutig, wird aber im Faktencheck belegt.

## Nicht im Scope

- Ziehen und Ablegen, Rezeptvarianten, mehrere Kuchen pro Runde.
- Dialog-Duell (Station 4) und Quiz (Station 5).
- Ton, Animationen über Wackeln und Banner hinaus, neue Assets.
- Spielstand-Änderungen (nur Rahmen-Verbuchung wie bisher).
