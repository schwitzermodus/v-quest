# Credits für Grafik und Ton

Jede Datei unter `public/assets/` steht hier mit Quelle, Urheber und Lizenz. Erlaubt sind nur CC0 und CC-BY, für Schriften und ihren Lizenztext zusätzlich OFL-1.1; die Inhaltsprüfung (`npm run content:check`) schlägt sonst fehl. Pfade der Spalte „Datei“ sind relativ zu `public/assets/`. Fremde Rohdateien unter `assets/` (nicht ausgeliefert) stehen mit dem Pfad `assets/…` ebenfalls hier. Lizenz und Urheber je Quellseite vom Product Owner bestätigt (Stand 11.12.2026, Issue #41). Schriften (SIL Open Font License, `OFL-1.1`) stammen aus dem offiziellen Repo google/fonts; ihr Lizenztext liegt als `OFL-<Name>.txt` neben der Schrift und zusätzlich unter `assets/licenses/`. Jeder Sound liegt als `.m4a` (AAC, für Safari/iOS) und `.ogg` (Vorbis) vor, erzeugt mit `node scripts/assets/convert-audio.mjs`; Loops mono und höchstens 200 KB je Datei.

| Datei | Quelle | Urheber | Lizenz |
| --- | --- | --- | --- |
| characters/player.png | https://opengameart.org/content/platformer-characters-1-5-characters | Kenney (kenney.nl), Pack „Platformer Characters 1“, Pose player_stand | CC0 |
| characters/female.png | https://opengameart.org/content/platformer-characters-1-5-characters | Kenney (kenney.nl), Pack „Platformer Characters 1“, Pose female_stand | CC0 |
| characters/adventurer.png | https://opengameart.org/content/platformer-characters-1-5-characters | Kenney (kenney.nl), Pack „Platformer Characters 1“, Pose adventurer_stand | CC0 |
| characters/soldier.png | https://opengameart.org/content/platformer-characters-1-5-characters | Kenney (kenney.nl), Pack „Platformer Characters 1“, Pose soldier_stand | CC0 |
| audio/hit.m4a | https://opengameart.org/content/interface-sounds | Kenney (kenney.nl), Pack „Interface Sounds“, confirmation_001, Format AAC (.m4a, umgewandelt) | CC0 |
| audio/hit.ogg | https://opengameart.org/content/interface-sounds | Kenney (kenney.nl), Pack „Interface Sounds“, confirmation_001, Format Ogg Vorbis (Original) | CC0 |
| audio/miss.m4a | https://opengameart.org/content/interface-sounds | Kenney (kenney.nl), Pack „Interface Sounds“, drop_001, Format AAC (.m4a, umgewandelt) | CC0 |
| audio/miss.ogg | https://opengameart.org/content/interface-sounds | Kenney (kenney.nl), Pack „Interface Sounds“, drop_001, Format Ogg Vorbis (Original) | CC0 |
| audio/star.m4a | https://opengameart.org/content/interface-sounds | Kenney (kenney.nl), Pack „Interface Sounds“, glass_003, Format AAC (.m4a, umgewandelt) | CC0 |
| audio/star.ogg | https://opengameart.org/content/interface-sounds | Kenney (kenney.nl), Pack „Interface Sounds“, glass_003, Format Ogg Vorbis (Original) | CC0 |
| audio/tap.m4a | https://opengameart.org/content/interface-sounds | Kenney (kenney.nl), Pack „Interface Sounds“, click_001, Format AAC (.m4a, umgewandelt) | CC0 |
| audio/tap.ogg | https://opengameart.org/content/interface-sounds | Kenney (kenney.nl), Pack „Interface Sounds“, click_001, Format Ogg Vorbis (Original) | CC0 |
| audio/loop-shopping.m4a | https://opengameart.org/content/calm-loop | wipics, „Calm Loop“ (relaxing.mp3), Format AAC (.m4a, mono, umgewandelt) | CC0 |
| audio/loop-shopping.ogg | https://opengameart.org/content/calm-loop | wipics, „Calm Loop“ (relaxing.mp3), Format Ogg Vorbis (mono, umgewandelt) | CC0 |
| audio/loop-cooking.m4a | https://opengameart.org/content/happy-lullaby-song17 | cynicmusic, „Happy Lullaby (song17)“, Format AAC (.m4a, mono, umgewandelt) | CC0 |
| audio/loop-cooking.ogg | https://opengameart.org/content/happy-lullaby-song17 | cynicmusic, „Happy Lullaby (song17)“, Format Ogg Vorbis (mono, umgewandelt) | CC0 |
| audio/loop-social.m4a | https://opengameart.org/content/jrpg-piano | Joth, „JRPG Piano“, Format AAC (.m4a, mono, umgewandelt) | CC0 |
| audio/loop-social.ogg | https://opengameart.org/content/jrpg-piano | Joth, „JRPG Piano“, Format Ogg Vorbis (mono, umgewandelt) | CC0 |
| fonts/lilita-one-400.woff2 | https://github.com/google/fonts/tree/main/ofl/lilitaone | Juan Montoreano, „Lilita One“ (Regular 400), Originaldatei LilitaOne-Regular.ttf unverändert nach WOFF2 gepackt (reservierter Name „Lilita“), Lizenz auch unter assets/licenses/lilita-one.txt | OFL-1.1 |
| fonts/OFL-LilitaOne.txt | https://github.com/google/fonts/tree/main/ofl/lilitaone | Juan Montoreano, Lizenztext OFL.txt der Schrift „Lilita One“ | OFL-1.1 |
| fonts/nunito-700.woff2 | https://github.com/google/fonts/tree/main/ofl/nunito | The Nunito Project Authors (Vernon Adams, Cyreal, Jacques Le Bailly), „Nunito“, aus Nunito[wght].ttf auf Gewicht 700 festgelegt und auf den Zeichensatz aus docs/stil.md beschränkt (scripts/assets/build-fonts.mjs), Lizenz auch unter assets/licenses/nunito.txt | OFL-1.1 |
| fonts/nunito-900.woff2 | https://github.com/google/fonts/tree/main/ofl/nunito | The Nunito Project Authors (Vernon Adams, Cyreal, Jacques Le Bailly), „Nunito“, aus Nunito[wght].ttf auf Gewicht 900 festgelegt und auf den Zeichensatz aus docs/stil.md beschränkt (scripts/assets/build-fonts.mjs), Lizenz auch unter assets/licenses/nunito.txt | OFL-1.1 |
| fonts/OFL-Nunito.txt | https://github.com/google/fonts/tree/main/ofl/nunito | The Nunito Project Authors, Lizenztext OFL.txt der Schrift „Nunito“ | OFL-1.1 |
