## Why

Feedback #44: Auf dem iPhone des PO (Safari) sind weder Effekte noch Loops zu hören, egal ob Ton-Schalter, Neuladen oder Lautschalter. Die Tests waren grün, weil sie nur prüfen, ob das Spiel einen Ton abspielen *will* (Zähler im Hook), nicht ob der Audio-Kontext läuft und ein Sound tatsächlich spielt. Zwei wahrscheinliche Ursachen: Die Effekte liegen nur als `.ogg` vor (Safari meldet für Ogg Vorbis keine Unterstützung, Phaser überspringt die Datei still), und das Entsperren des Audio-Kontexts hängt allein an Phasers einmaligem Handler, der unter iOS nach einem erfolglosen `resume()` aufgibt.

## What Changes

- Jede Tondatei liegt in zwei Formaten vor (`.m4a` AAC für Safari/iOS, `.ogg` für die übrigen); Phaser wählt per Gerätefähigkeit. Loops werden dabei mono und auf höchstens 200 KB je Datei gebracht (Design-Vorgabe aus `assets-and-sound`). Das Umwandeln übernimmt ein Skript mit `ffmpeg-static` (Dev-Abhängigkeit).
- Eigenes, robustes Entsperren: Bei jeder Eingabe (`touchend`, `pointerup`, `click`, `keydown`), solange der Audio-Kontext nicht läuft: `resume()` und ein stiller Puffer innerhalb der Geste. Zustände `suspended` und `interrupted` (iOS nach Anruf oder App-Wechsel) werden beim Zurückkehren erneut entsperrt.
- Der Loop startet, sobald der Kontext läuft, unabhängig von Phasers `UNLOCKED`-Ereignis.
- Der Test-Hook meldet den echten Zustand: `contextState` und ob der Loop wirklich spielt. E2E prüft nach einem Tipp `running` und einen spielenden Loop.
- Diagnose für Tests am Gerät: Mit `?tondiagnose` zeigt das Spiel unten eine kleine Zeile mit Kontext-Zustand, Format und geladenen Sounds (Texte aus `de.json`).

## Capabilities

### New Capabilities

### Modified Capabilities
- `game-audio`: neue Anforderungen zu Formaten, Entsperren auf iOS und Diagnose.

## Impact

`src/audio/`, `src/main.ts`, `src/testHook.ts`, `public/assets/audio/`, `assets/CREDITS.md` (Formate), `scripts/`, `package.json` (Dev-Abhängigkeit `ffmpeg-static`), `locales/de.json`, `tests/`.

## Annahmen

- Schnellspur für Bugfixes: kein Refinement mit Produkt und Kritiker, Proposal vom Orchestrator; QA prüft wie gewohnt. Abnahme erst durch den PO am iPhone.
- Kein `navigator.audioSession.type = 'playback'`: Das Spiel soll den Lautlos-Schalter des iPhones respektieren.
