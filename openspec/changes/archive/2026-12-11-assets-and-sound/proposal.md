## Why

Das MVP ist spielbar, sieht aber noch nach Platzhaltern aus und ist stumm. Roadmap-Issue #14 schließt den Vertical Slice ab: freie Grafik für die Figuren, Sounds mit Stummschaltung, saubere Lizenznachweise und ein Feinschliff, damit der Playtest mit drei Spielern aussagekräftig ist.

## What Changes

- Neue Capability `game-audio`: kurze CC0-Effekte für Treffer, Fehler und Sterne, ein ruhiger Loop pro Lebensbereich, eine Stummschaltung auf jedem Bildschirm, die den Neustart überdauert.
- Neue Capability `character-art`: Figuren werden aus einem freien Charakter-Pack (Kenney, CC0) gezeichnet und mit der Figurenfarbe aus den Leveldaten eingefärbt (Start, Pfad, Dialog-Minispiel).
- Neue Capability `asset-credits`: `assets/CREDITS.md` führt jede Asset-Datei mit Quelle und Lizenz; ein Test in der Inhaltsprüfung schlägt fehl, wenn eine Datei unter `public/assets/` fehlt oder die Lizenz nicht CC0/CC-BY ist.
- Feinschliff (begrenzt): Mindest-Touch-Ziele und Textgrößen aller Szenen einmal prüfen, Ladefehler von Assets abfangen (Fallback auf die bisherigen Formen, kein Absturz), Playtest-Vorlage `docs/playtest.md`.
- Neue Texte nur als Schlüssel in `locales/de.json` (Ton-Schalter, Beschriftungen).

## Capabilities

### New Capabilities
- `game-audio`: Effekte, Loops, Stummschaltung, Browser-Autoplay-Regeln.
- `character-art`: Figurengrafik mit eigener Farbe, Rückfall auf Formen.
- `asset-credits`: Credits-Pflicht und automatische Prüfung der Lizenzen.

### Modified Capabilities
- `app-shell`: Ton-Schalter als dauerhaft sichtbares Bedienelement.

## Annahmen

- Der Ton-Zustand liegt unter einem eigenen localStorage-Schlüssel und nicht im Spielstandformat (kein Versionssprung von `save-game`).
- Standard ist Ton an, startet aber erst nach der ersten Eingabe (Browser-Regel). Loops laufen leise (Lautstärke 0,3), Effekte mit 0,6.
- Lebensbereiche mit Loop im MVP: Einkaufen, Kochen, Soziales Umfeld (je ein Loop, Level 1+2 teilen sich einen). Die Quiz-Station nutzt keinen Loop.
- Kenney-Pakete (alle CC0): Charakter-Pack für Figuren, Interface-/Digital-Audio-Packs für Effekte, Musik-Loops aus Kenney oder OpenGameArt (CC0 bevorzugt). Konkrete Dateien wählt die Umsetzung und trägt sie in `CREDITS.md` ein; CC-BY nur, wenn kein CC0 passt, dann mit Namensnennung im Spiel-Impressum-Text (Schlüssel in `de.json`).
- Quelldateien und Hilfsdateien in `assets/` (zum Beispiel Atlas-Rohdaten) werden nicht ausgeliefert, tragen aber ebenfalls einen Credits-Eintrag, sofern sie fremde Werke sind; die Prüfung erzwingt nur `public/assets/`.
- Gesamtgröße neuer Assets höchstens 1,5 MB (Sounds als OGG/MP3, Grafik als ein Atlas).
- Die fünf Figuren sind mit einem Pack plus Farbton unterscheidbar; reicht das nicht, bleibt die Figur bei Form plus Farbe und es entsteht ein Issue (offener GDD-Punkt).

## Nicht im Scope

- Der eigentliche Playtest mit drei Spielern und seine Auswertung (Mensch, danach eigener Change für Anpassungen).
- Hintergrundgrafiken je Level, Animationen über Hüpfen hinaus, Lautstärkeregler, getrennte Schalter für Musik und Effekte.
- Eigene Illustrationen.

## Impact

- Neu: `src/audio/`, `assets/`, `public/assets/`, `assets/CREDITS.md`, `docs/playtest.md`.
- Geändert: `src/scenes/*`, `src/ui/*`, `src/minigames/dialogue/tableView.ts`, `src/main.ts` (Preload), `locales/de.json`, `src/content` (Inhaltsprüfung für Credits).
