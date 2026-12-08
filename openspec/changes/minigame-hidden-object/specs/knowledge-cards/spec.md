# Spec Delta

## ADDED Requirements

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
