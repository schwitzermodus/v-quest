## Context

Alle Szenen zeichnen bisher mit Phaser-Formen (`Graphics`, `Text`); es gibt weder `assets/` noch Ton. Figurenfarben stehen schon im JSON (`color`). Der Spielstand hat Version 1 und soll nicht migriert werden.

## Goals / Non-Goals

**Goals:** Grafik und Ton aus freien Quellen, Ton abschaltbar, Lizenzen maschinell geprüft, nichts bricht, wenn ein Asset fehlt.
**Non-Goals:** Lautstärkeregler, Hintergrundbilder, eigene Illustrationen.

## Decisions

1. **`src/audio/audioService.ts` ohne Phaser-Abhängigkeit im Kern.** Schnittstelle `play(effect)`, `setLoop(area | null)`, `muted`, `toggleMute()`, `unlock()`. Die Wiedergabe steckt hinter einem kleinen `AudioBackend`-Interface (Phaser-Sound im Spiel, Fake im Unit-Test). So sind Stummschaltung, Loop-Wechsel und Zählung der Effekte ohne Browser testbar.
2. **Ton-Zustand im eigenen localStorage-Schlüssel `vquest.audio`**, nicht im Spielstand: kein Versionssprung, Lesefehler führen zu „Ton an“.
3. **Auslöser zentral:** Effekte hängen an bereits vorhandenen Rückmeldungen (Feedback-Hook von `sceneUi`, Ergebnis-Screen), nicht in jedem Minispiel einzeln. Die Minispiel-Schnittstelle bleibt unverändert.
4. **Autoplay:** `unlock()` beim ersten `pointerdown`; davor sind Aufrufe wirkungslos.
5. **Figuren per Tint:** Ein Atlas mit weißem/grauem Charakter-Körper, Einfärbung über `setTint(hexColor(character.color))`. Ein gemeinsamer Helfer `drawCharacter(scene, id, x, y, size)` mit Formen als Rückfall, wenn die Textur fehlt (`scene.textures.exists`).
6. **Preload in einer `BootScene`-losen Variante:** `main.ts` lädt Atlas und Sounds vor dem Start der ersten Szene; Ladefehler (`loaderror`) werden protokolliert und ignoriert.
7. **Credits-Prüfung** als Teil der bestehenden Inhaltsprüfung (`content-validation`): liest `assets/CREDITS.md` (Markdown-Tabelle) und vergleicht mit dem Dateibaum.
8. **Ton-Schalter** oben rechts im Streifen neben dem Zurück-Knopf; Position als Konstante in `config.ts`, Layout-Prüfung des Test-Hooks fängt Überlappungen.

## Risks / Trade-offs

- Ein Pack für fünf Figuren wirkt womöglich zu ähnlich → Farbe als Erkennungszeichen, Rest offen als GDD-Punkt.
- Loops erhöhen die Ladezeit → nur drei Loops, Mono, höchstens 200 KB je Datei, Budget 1,5 MB.
- Echte Audiowiedergabe lässt sich in CI nicht hören → E2E prüft über den Test-Hook Zustand und ausgelöste Ereignisse, nicht Klang.
