# Spec Delta

## ADDED Requirements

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
