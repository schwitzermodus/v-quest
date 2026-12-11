# asset-credits Specification

## Purpose

Jede ausgelieferte Grafik- und Tondatei ist mit Quelle, Urheber und freier Lizenz (CC0 oder CC-BY) belegt, und die Inhaltsprüfung erzwingt das zusammen mit einem Größenbudget.

## Requirements

### Requirement: Credits für jede Asset-Datei
`assets/CREDITS.md` SHALL für jede Datei unter `public/assets/` einen Eintrag mit Dateiname, Quelle (URL), Urheber und Lizenz enthalten; erlaubt sind ausschließlich CC0 und CC-BY.

#### Scenario: Vollständig
- **WHEN** die Inhaltsprüfung läuft und jede Asset-Datei einen Eintrag mit URL und Lizenz CC0 oder CC-BY hat
- **THEN** besteht die Prüfung

#### Scenario: Fremde Quelldateien
- **WHEN** unter `assets/` fremde Rohdateien liegen, die nicht ausgeliefert werden
- **THEN** stehen sie ebenfalls in `CREDITS.md`; die automatische Prüfung verlangt dies nur für `public/assets/`

#### Scenario: Eintrag fehlt
- **WHEN** eine Datei unter `public/assets/` keinen Eintrag hat
- **THEN** schlägt die Prüfung fehl und nennt die Datei

#### Scenario: Unzulässige Lizenz
- **WHEN** ein Eintrag eine andere Lizenz als CC0 oder CC-BY nennt (zum Beispiel CC-BY-NC)
- **THEN** schlägt die Prüfung fehl

### Requirement: Namensnennung bei CC-BY
Das Spiel SHALL für jedes CC-BY-Asset den Urheber im Spiel nennen, sofern das Asset verwendet wird.

#### Scenario: Nur CC0 im Einsatz
- **WHEN** alle Einträge CC0 sind
- **THEN** ist keine Namensnennung im Spiel nötig und die Prüfung verlangt keine

#### Scenario: CC-BY im Einsatz
- **WHEN** ein CC-BY-Asset eingebunden ist
- **THEN** nennt ein Text aus `locales/de.json` auf dem Startbildschirm den Urheber
