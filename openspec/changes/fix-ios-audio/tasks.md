## 1. Formate

- [x] 1.1 `ffmpeg-static` als Dev-Abhängigkeit, Skript `scripts/assets/convert-audio.mjs`: aus den vorhandenen Dateien `.m4a` (AAC) und `.ogg` erzeugen, Loops mono, höchstens 200 KB
- [x] 1.2 `assetManifest`/`preloadAssets` laden je Sound `[m4a, ogg]`; Credits-Einträge für alle neuen Dateien (gleiche Quelle, Format im Urheber-Feld), alte `.mp3` entfernen
- [x] 1.3 Inhaltsprüfung: Loop höchstens 200 KB (Unit-Test mit Fixture)

## 2. Entsperren

- [x] 2.1 Eigener Entsperr-Helfer in `src/audio/`: bei `touchend`, `pointerup`, `click`, `keydown` (capture) solange Kontext nicht `running`: `resume()` und stiller Puffer; bei `visibilitychange` zurück erneut bereit
- [x] 2.2 `PhaserAudioBackend.startLoop` wartet auf laufenden Kontext statt auf `UNLOCKED`; Effekte vor dem Entsperren entfallen still
- [x] 2.3 Unit-Tests mit Fake-Kontext: erster Versuch scheitert, zweiter klappt; `interrupted` nach Rückkehr

## 3. Hook, Diagnose, Tests

- [x] 3.1 Hook: `audio.contextState`, `audio.loopPlaying`, `audio.format`
- [x] 3.2 `?tondiagnose`: Diagnosezeile, Texte in `locales/de.json`
- [x] 3.3 E2E `audio.spec.ts`: nach Tipp `running` und `loopPlaying` wahr in Level 1; Diagnosezeile mit Parameter sichtbar, ohne nicht
- [x] 3.4 `bash .claude/skills/vq/scripts/check.sh --e2e=tests/e2e/audio.spec.ts,tests/e2e/assets.spec.ts`
