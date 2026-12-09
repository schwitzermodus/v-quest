# Spec Delta

## ADDED Requirements

### Requirement: Daten von Kuchen ohne Ei
Das Level `jonas-03` SHALL die Daten seines Puzzle-Spiels tragen: Grundgeld 4 € und drei Schritte (Ei, Butter, Milch) mit je vier Zutaten (ID, Namensschlüssel, passt ja/nein, Preis, optionale Karte). Nicht passende Zutaten sind eindeutig tierisch, passende eindeutig pflanzlich.

#### Scenario: Regelwerte abfragen
- **WHEN** das Spiel das Level `jonas-03` abfragt
- **THEN** enthält es das Grundgeld 4 € und genau drei Schritte mit je vier Zutaten, je Schritt drei passende und eine nicht passende

#### Scenario: Zutaten und Preise
- **WHEN** das Spiel die Zutaten von `jonas-03` abfragt
- **THEN** sind es beim Ei „Apfelmus“ (1 €), „Leinsamen-Ei“ (2 €), „Seidentofu“ (3 €) und „Quark“ (2 €, nicht passend), bei der Butter „Rapsöl“ (2 €), „Pflanzenmargarine“ (3 €), „Kokosöl“ (4 €) und „Butterschmalz“ (3 €, nicht passend), bei der Milch „Haferdrink“ (1 €), „Sojadrink“ (2 €), „Mandeldrink“ (3 €) und „Buttermilch“ (1 €, nicht passend), sofern der Faktencheck keine streicht

#### Scenario: Karten an den Zutaten
- **WHEN** das Spiel die Karten der Zutaten von `jonas-03` abfragt
- **THEN** verweisen Quark auf `egg-substitutes`, Butterschmalz auf `butter-substitutes` und Buttermilch auf `milk-substitutes`, und keine passende Zutat verweist auf eine Karte

#### Scenario: Neues Puzzle-Level ohne Code
- **WHEN** eine weitere gültige Level-Datei mit Mechanik Puzzle & Kombinieren und eigenem Puzzle-Block im Level-Ordner liegt und in einem Pfad steht
- **THEN** spielt das Spiel dieses Level nach dem nächsten Build mit dessen Schritten, ohne Codeänderung
