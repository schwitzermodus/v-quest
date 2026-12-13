## 1. Stilleitfaden, Tokens und Schriften

- [x] 1.1 `docs/stil.md` schreiben (Charakter, Formen, Farben, Schrift, Rückmeldung und Bewegung, Tabelle der Tokens in Spielpixeln, Verweis auf #45); Test `tests/unit/styleTokens.test.ts` liest die Token-Tabelle und vergleicht sie mit `STYLE` und `PALETTE` in `src/config.ts`; Prüfung: Test grün
- [x] 1.2 Tokens `STYLE`, `PALETTE`, `FONT_DISPLAY`, `FONT_BODY` in `src/config.ts`, `COLORS` und `FONT_FAMILY` als Alias; Prüfung: Typcheck und bestehende Unit-Tests grün
- [x] 1.3 Schriften Lilita One 400 und Nunito 700/900 (Latin-Subset, woff2) unter `public/assets/fonts/`, je `OFL-<Name>.txt`, Einträge in `assets/CREDITS.md` mit `OFL-1.1`, Paket-Lizenz unter `assets/licenses/`; Zeichensatz: Basis-Latein, Latin-1, „ “ ‚ ’ – — … × − → €; Prüfung: `npm run content:check` besteht, Unit-Test summiert die woff2-Größe auf höchstens 150 KB und prüft, dass jedes Zeichen aus `locales/de.json` plus `×` im Zeichensatz liegt
- [x] 1.4 Laden vor dem ersten Zeichnen: `src/ui/fonts.ts` (`loadFonts` mit `FontFace`, 3-s-Zeitgrenze, Rückfall mit Warnung), Aufruf in `src/main.ts` vor `new Phaser.Game`, Preload-Links und Seitenfarbe in `index.html`; Unit-Test mit Fake-`FontFace` (Erfolg, Zeitüberschreitung); E2E: `document.fonts` enthält je Schnitt ein `FontFace` mit Status `loaded` (nicht `check`), `style.fonts`/`fontsReady` stimmen, Textbreite Lilita One weicht von der Rückfallschrift ab, Rückfall bei blockierten Dateien (`page.route`), keine Anfragen an Fremdserver
- [x] 1.5 `src/ui/motion.ts` (`prefersReducedMotion`, reagiert auf Änderung) und Feld `style` im Test-Hook (`src/testHook.ts`: `fonts`, `fontsReady`, `reducedMotion`, `background`, `panels` mit `pressed`/`offsetY`/`shadow`, `pulse`, `lockedShakes`, `stamped`, `shakes`, `cheers`, `wobbles`); Unit-Test mit Fake-`matchMedia` und Hook-Kopie

## 2. Gemeinsame Zeichenbausteine

- [x] 2.1 `src/ui/stickerPanel.ts`: `stickerGeometry` (rein) und `drawStickerPanel` (Schatten, Fläche, Kontur, Radius), Meldung über `SceneUi.trackPanel`; Unit-Test der Geometrie (Kontur 6, Schatten 8/12, Radius 24–30)
- [x] 2.2 `src/ui/dotBackground.ts`: Textur-Kachel 22 px, `TileSprite` hinter allem, nicht interaktiv, Meldung `style.background`; Unit-Test der Farbableitung (12 % dunkler); E2E: Start meldet `#FFE97A` mit Raster, Tipp auf Karte über dem Raster funktioniert
- [x] 2.3 `SceneUi.addText` mit `role: 'display' | 'body'` (Standard `body`, Nunito 700) und Großschreibung für `display`; `makeTappable` mit Pressen (2 nach unten, Schatten 2, Rückkehr bei Loslassen und Abbrechen) für Knöpfe; Unit-Test `tapBounce`/Pressen-Logik (Aufsetzen, Loslassen, Wegziehen), Mindestschrift und Tippfläche bleiben
- [x] 2.4 `src/ui/stickers.ts` (`StickerLayer`, `comboScale`, `stickerTimeline`, Zacken-Polygon), Schlüssel `sticker.zack` und `sticker.combo` in `locales/de.json`, ohne Hook-Meldung und ohne Einsatz im Spiel; Unit-Tests mit `tests/unit/fakeScene.ts` (gesteuerte Zeit und Tweens): Skalierungen 1,0/1,1/1,2/1,5, n < 2 ohne Sticker, höchstens 3 Zack-Sticker, Ersetzen des Combo-Stickers, Selbstaufräumen nach 1,2 s, reduzierte Bewegung ohne Pop
- [x] 2.5 Hüpfende Figuren: `drawCharacter` mit `idle` und `cheer`, Tippfläche ruhig, `style.cheers`; Unit-Test des Zeitplans, reduzierte Bewegung ohne Idle

## 3. Szenen und Bausteine im Stil

- [x] 3.1 Startszene: Gelb mit Raster, Titel in Lilita One, fünf schräge weiße Sticker-Karten mit Figurenakzent, hüpfende Figuren, Sprechblase für nicht verfügbare Figur; E2E: Karten schräg (1–5°), Texte gerade, Idle-Höhe ändert sich, Tippfläche nicht, Layout in 375 × 635 und 390 × 844 bestehen
- [x] 3.2 Hinweis-Sprechblase und Overlays (`hint.ts`, `comingSoonOverlay.ts`): Sticker-Fläche, Schwanz, Pop beim Öffnen; bestehende Tests zu Overlay und Hinweis bleiben grün, neue Prüfung: Hinweis fängt keine Tipps ab
- [x] 3.3 Level-Pfad (`PathScene.ts`, `pathView.ts` nur Darstellung): Stationen als Sticker, gesperrt `#F4EFDF`, nächste Station hervorgehoben (Schatten 12, Puls, `style.pulse`), gesperrte Station wackelt (`style.lockedShakes`), Knöpfe gedrückt, Kopfzeile in Lilita One; Unit-Test `pathView` unverändert, E2E: Schatten der nächsten Station 12 und der anderen 8, Puls und Wackeln gemeldet und bei `emulateMedia({ reducedMotion: 'reduce' })` aus, alle Stationen im Feld
- [x] 3.4 Lebenswerte-Leiste (`lifeValuesBar.ts`): Kontur, weißer Grund, E2E: Werte 50/50/50 und Füllstände unverändert, Update zeigt neue Werte
- [x] 3.5 Ergebnis-Screen (`resultScreen.ts`): Sterne per `stampSchedule` einstempeln mit Kamera-Wackeln und Ton, Knöpfe als gedrückte Sticker („Nochmal“ größter Akzent), Jubeln oder Wippen der Figur (`cheers`/`wobbles`); Unit-Test `stampSchedule` (300/120, reduziert, 0 Sterne); E2E: `style.stamped` 1, 2, 3 nacheinander, `shakes` steigt, Endzustand 3 gefüllte Sterne, „Weiter“ während des Stempelns ohne Konsolenfehler, reduzierte Bewegung ohne Wackeln
- [x] 3.6 (trennbar, sonst eigenes Issue) Wissenskarte und Lexikon (`knowledgeCardView.ts`, `LexiconScene.ts`, `lexiconView.ts`): Hellblau mit Raster, Sticker-Flächen; bestehende Lexikon-Tests grün, Layoutprüfung der Karte
- [x] 3.7 `PlayScene` setzt nur Hintergrund (Hellblau mit Raster) und Rahmenbausteine; Prüfung: alle bestehenden Minispiel-E2E-Tests bestehen ohne geänderte Erwartungen, Hook meldet `style.background` `#CFEAF4`

## 4. Abschluss

- [x] 4.1 `src/ui/README.md` um neue Bausteine, Hook-Felder und Regeln ergänzen; Credits und Doku-Verweise prüfen (`CLAUDE.md` verweist bereits auf `docs/stil.md`)
- [ ] 4.2 `bash .claude/skills/vq/scripts/check.sh` grün, danach einmal `--e2e=all`; `screens.sh` erzeugt Bilder von Start, Pfad, Ergebnis mit dem neuen Stil; die Bilder werden angesehen und gegen `docs/stil.md` geprüft (Gelb mit Raster, Kontur, harte Schatten, Lilita One sichtbar) und liegen im PR-Bericht
- Archivierung des Changes erledigt der Orchestrator nach dem Merge.
