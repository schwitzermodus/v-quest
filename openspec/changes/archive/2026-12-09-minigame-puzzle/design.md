## Context

Zwei Minispiele laufen schon (`reaction`, `hidden-object`) mit gemeinsamen Bausteinen in `src/minigames/shared/`. Station 3 (`jonas-03`) hat Titel, Mechanik `puzzle` und Lebenswerte, aber keinen Spielblock. Das GDD beschreibt nur: „Kuchenrezept: Ei, Butter und Milch passend ersetzen“, 2–3 min, ohne Zeitdruck.

## Goals / Non-Goals

**Goals:** ein spielbares, ruhiges Puzzle mit echter Abwägung (Geld), reproduzierbar per Startwert, nur Daten und Texte aus Level und `de.json`.
**Non-Goals:** Ziehen und Ablegen, mehrere Rezepte, Zeitdruck, neue Assets.

## Decisions

1. **Schritt-für-Schritt statt Drag-and-drop.** Je Schritt Frage („Was ersetzt das Ei?“) und 2 × 2 Felder 320 × 150, Mitten x 190/530, Lücken 20; Rezeptkarte oben mit drei Plätzen, Kopfleiste (Schritt, Geld), Hinweiszeile darunter. Tippflächen und 32-px-Schrift passen auf 720 × 1280. Alternative Ziehen: auf Touch fehleranfällig und mit Mindestgrößen schwer.
2. **Daten.** `puzzle: { baseMoney, slots: [{ id, labelKey, promptKey, options: [{ id, nameKey, fit, price, cardId? }] }] }`. Schema: genau 4 Zutaten je Schritt, 1–4 Schritte, Preis 0–9. Validierung zusätzlich: je Schritt ≥ 2 passende und ≥ 1 nicht passende, Karte nur an nicht passenden, Summe der billigsten passenden ≤ `baseMoney`. Neues Feld → Schema, Typen (`PuzzleLevelData`, `PuzzleSlot`, `PuzzleOption`) und Prüfung zusammen, Testdaten unter `tests/fixtures/content`.
3. **Regeln in `puzzle/rules.ts` ohne Phaser.** Zustandsautomat ohne Uhr: `createConfig` (Geld = baseMoney + ⌊Budget/10⌋), `createRound` (Reihenfolge der Felder je Schritt per `shuffle` aus einer `mulberry32`-Folge des Startwerts, Schritte in Datenreihenfolge), `start`, `pick`, `toResult`, `starsOf`, `lifeValueChangesOf`. Nur `import type` aus `src/content` und `src/core`. Phasen: `intro`, `picking`, `done`.
4. **„Zu teuer“-Regel.** Wählbar, wenn `price ≤ Geld − Summe der billigsten passenden Zutaten der noch offenen Schritte danach`. Das garantiert Lösbarkeit; gleichzeitig zwingt es zum Abwägen (Seidentofu + Kokosöl lässt bei 9 € nur noch Haferdrink). Alternative „Zurücknehmen“ verworfen: mehr Zustand, mehr UI.
5. **Fehlgriffe.** Nur nicht passende Zutaten zählen; grau, nicht mehr antippbar. Höchstens 3 Fehlgriffe (eine je Schritt), daher Sterne = 3 − Fehlgriffe. Der Hinweis nennt nur den Fakt („… ist ein Milchprodukt“), kein Urteil über die Person.
6. **Gemeinsame Bausteine.** `addRoundButton`, `drawPill`, `showEndBanner`, `breakAtHyphens`. Pause entfällt (keine Uhr), Auto-Pause nicht gebunden.
7. **Hook.** `PuzzleHookState` mit `kind: 'puzzle'` in `host.ts`; `MinigameHookState` wird um ihn erweitert. Texte der Felder nur in `picking`.
8. **Texte.** Alle unter `puzzle.*` (Einführung, Kopfleiste, Hinweise mit `{{name}}`), Zutaten `puzzleOptions.<id>`, Schrittnamen `puzzleSlots.<id>` in `locales/de.json`; Karten `cards.<id>.title/.text`.
9. **Karten.** `egg-substitutes`, `butter-substitutes`, `milk-substitutes` (Thema `practice`, je ≤ 40 Wörter, Quelle mit `accessed` = Tag des Öffnens). Die Inhalte entwirft der Inhalts-Agent aus den geprüften Quellen; keine Gesundheits- oder Klimazahlen, kein Tierleid.
10. **Umzug „Kommt bald!“.** Tests, die Station 3 als Beispiel für „Kommt bald!“ nutzen, ziehen auf Station 4 (`seedSave` mit `jonas-01`, `jonas-02`, `jonas-03` je 1 Stern). Lexikon-Größentests laufen mit 10 Karten.

## Risks / Trade-offs

- [Zutatenliste fachlich falsch] → Inhalts-Agent prüft jede Zeile (passt/tierisch) mit Quelle; unsichere Zutat wird gestrichen, die Mindestzahlen der Validierung bleiben.
- [Spielfeld zu voll bei 375 × 635] → Layout in `sizes.spec.ts` für Einführung, jeden Schritt (mit Hinweis, grauem Feld) und Banner.
- [Zu leicht] → Es ist ein ruhiges Level; Reiz kommt aus Geld und Karten. Feintuning (Preise) später per Daten.
- [Doppelter Code mit hidden-object] → nur Gemeinsames in `shared/` nutzen, nichts kopieren.
