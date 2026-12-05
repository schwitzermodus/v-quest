# Design

## Context

Motivation: siehe proposal.md, Abschnitt Why. Stand nach `project-setup`: `src/core/` enthält nur eine README. `src/main.ts` startet Phaser direkt mit der `StartScene`. Die Startszene legt ihren Zustand über `publishTestState` in `window.__VQUEST__` ab, und der Playwright-Smoke-Test liest ihn dort aus. Vitest läuft mit `environment: 'node'`, es gibt also kein `window` und kein `localStorage` in Unit-Tests. ESLint ist flach konfiguriert (`eslint.config.js`) und kennt bereits eine lokale Regel für `src/scenes`, `src/ui` und `src/minigames`.

## Goals / Non-Goals

**Goals:**
- Spielregeln als reine Funktionen, die Vitest ohne Browser und ohne Phaser vollständig abdeckt.
- Eine einzige Stelle im Code, die `localStorage` anfasst.
- Ein Spielstandformat, das spätere Changes (Lexikon, Abschnitte, Aufstieg) über eine Versionsnummer erweitern können.

**Non-Goals:**
- Kein Zustandsmanagement für Szenen (Events, Observer). `level-path` entscheidet, wie Szenen den Kern abfragen.
- Keine Schema-Bibliothek. Die Prüfung des Spielstands ist handgeschrieben; `content-pipeline` bringt JSON-Schema für Inhalte, nicht für den Spielstand.

## Decisions

**1. Aufbau von `src/core/`**

```
src/core/lifeValues.ts      LifeValueKey, LifeValues, DEFAULT_LIFE_VALUES, applyLifeValueChanges()
src/core/progress.ts        Stars (0|1|2|3), isUnlocked(), totalStars()
src/core/gameState.ts       GameState, createInitialState(), getCharacter(), bookResult()
src/core/saveFormat.ts      SAVE_VERSION, toSaveData(), parseSaveData() mit Prüfung
src/core/saveRepository.ts  SaveRepository-Interface, StorageSaveRepository, InMemorySaveRepository
src/core/gameSession.ts     GameSession: hält GameState + SaveRepository, speichert nach bookResult
src/core/index.ts           öffentliche API des Moduls
src/session.ts              Browser-Anbindung: einzige Stelle mit window.localStorage
```
Lebenswert-Schlüssel im Code: `relationships`, `budget`, `serenity` (Beziehungen, Budget, Gelassenheit).

**2. Reine Funktionen plus dünne Session**
`bookResult(state, input)` ist rein: Sie bekommt den alten Zustand und liefert einen neuen, den alten verändert sie nie. Die `GameSession` ist die einzige Klasse mit Zustand. Sie ruft `bookResult` auf, übernimmt bei Erfolg den neuen Zustand und ruft `repository.save()` auf.
*Alternative:* eine veränderliche Klasse `GameState` mit Methoden. Das ist kürzer, aber „abgelehnt heißt unverändert“ ließe sich schwerer garantieren und testen.

**3. Ablehnung als Rückgabewert statt Exception**
`bookResult` liefert `{ ok: true, state } | { ok: false, reason }`. `reason` ist ein Code für die Entwicklung (`invalid-stars`, `invalid-life-value-change`, `unknown-station`, `station-locked`, `invalid-character`), kein Text für Spielende. So kann ein Fehler in einem Minispiel keine Phaser-Szene abstürzen lassen.
*Alternative:* `throw`. Der Aufrufer müsste jede Verbuchung in `try/catch` packen, und vergessene Fänger beenden die Szene.

**4. Eingabe von `bookResult`**
```ts
interface ResultInput {
  characterId: string;            // z. B. 'jonas'
  path: readonly string[];        // geordnete Stations-IDs, kommt später aus content
  stationId: string;
  stars: number;                  // wird auf 0|1|2|3 geprüft
  lifeValueChanges?: Partial<Record<string, number>>; // wird auf bekannte Schlüssel geprüft
}
```
Der Pfad wird übergeben statt im Kern hinterlegt. So kennt der Kern keine Inhalte, und `content-pipeline` muss den Kern nicht ändern. Leere Figuren-IDs werden abgelehnt. Die Reihenfolge der Prüfungen ist fest: Figur, Sterne, Lebenswert-Änderungen, Station im Pfad, Station offen. Das ergibt bei mehreren Fehlern einen eindeutigen Grund.

**5. Rechenregel Lebenswerte**
`neu = min(100, max(0, Math.round(alt + änderung)))`. Gerundet wird die Summe, nicht die Änderung allein. `Math.round` rundet halbe Werte in Richtung +∞ (47,5 → 48, 52,5 → 53), genau wie es die Spec `life-values` festlegt. Kaufmännisches Runden (weg von 0) wäre bei negativen Änderungen anders (47,5 → 47) und bräuchte eigenen Code ohne Mehrwert. Fehlt eine Figur im Zustand, gelten `DEFAULT_LIFE_VALUES` (50/50/50). Ein Lesezugriff legt keinen Eintrag an.

**6. Spielstandformat Version 1**
Speicherschlüssel `vquest.save`, Inhalt JSON:
```json
{
  "version": 1,
  "characters": {
    "jonas": {
      "lifeValues": { "relationships": 50, "budget": 45, "serenity": 60 },
      "stars": { "jonas-01": 3, "jonas-02": 0 }
    }
  }
}
```
`stars` enthält nur gespielte Stationen. Ein fehlender Eintrag bedeutet „nicht gespielt“, `0` bedeutet „gespielt, nicht bestanden“. `parseSaveData(unknown)` prüft Version (genau 1), Typen, ganze Zahlen 0–100 bzw. 0–3 und liefert bei jedem Verstoß `null`. Unbekannte zusätzliche Felder werden ignoriert. Später ergänzt ein neuer Change eine Version 2 plus Migration 1→2 in `parseSaveData`.
*Alternative:* ungültige Einzelwerte reparieren (auf 0–100 begrenzen). Das verschleiert Fehler und rettet in der Praxis wenig, weil ungültige Werte nur durch Fehler oder Manipulation entstehen.

**7. `SaveRepository` mit injiziertem Speicher**
```ts
interface SaveRepository {
  load(): GameState | null;   // null = nichts Gültiges vorhanden
  save(state: GameState): boolean; // false = Speichern fehlgeschlagen
}
```
`StorageSaveRepository` bekommt ein Objekt mit `getItem`/`setItem` (Teilmenge des DOM-Typs `Storage`) und den Schlüssel. Es fängt Ausnahmen von `getItem`, `setItem` und `JSON.parse` ab. `InMemorySaveRepository` dient als Rückfall und für Tests. Unit-Tests übergeben eine kleine Fake-Storage, die auch Fehler werfen kann. So braucht Vitest weder jsdom noch eine neue Abhängigkeit.
Ein späteres Konto mit Sync ist eine weitere Implementierung desselben Interfaces.

**8. Browser-Anbindung `src/session.ts`**
Exportiert die Fabrik `createBrowserSession(getStorage: () => StorageLike)` und eine damit erzeugte Instanz `session = createBrowserSession(() => window.localStorage)`. Der Zugriff auf `window.localStorage` selbst kann werfen (SecurityError bei gesperrtem Speicher). Deshalb ruft die Fabrik den Getter in `try/catch` auf und nutzt bei einer Ausnahme `InMemorySaveRepository`. Durch den Getter lässt sich dieser Rückfall in Vitest ohne Browser testen: Ein werfender Getter muss eine funktionierende Session mit neuem Spielstand liefern, in der sich Ergebnisse verbuchen lassen. Fehlschläge werden mit `console.warn` gemeldet, nie mit `console.error`, damit der Smoke-Test „keine Konsolenfehler“ auch bei beschädigtem Spielstand gilt. `src/main.ts` importiert die Session vor dem Start von Phaser.

**9. Test-Hook und Browser-Test**
`VQuestTestState` bekommt ein optionales Feld `save` mit dem geladenen `GameState`. `publishTestState` führt neue Felder mit dem vorhandenen Objekt zusammen, statt es zu ersetzen. So überschreibt die Startszene den Spielstand nicht. Der Playwright-Test schreibt per `page.evaluate` einen gültigen Spielstand unter `vquest.save`, lädt neu und vergleicht `window.__VQUEST__.save`. Ein zweiter Fall schreibt Müll und erwartet Startszene, neuen Spielstand und keine Konsolenfehler. Ein dritter Fall lässt per `page.addInitScript` den Getter `window.localStorage` mit einem `SecurityError` werfen und erwartet ebenfalls Startszene, neuen Spielstand in `window.__VQUEST__.save` und keine Konsolenfehler. So ist der Rückfall aus Entscheidung 8 einmal in Vitest und einmal im echten Browser abgesichert.

**10. Leitplanken per Lint**
- `src/core/**`: `no-restricted-imports` für `phaser`, `no-restricted-globals` für `window`, `document`, `localStorage`.
- `src/**` außer `src/session.ts`: `no-restricted-globals` für `localStorage` und `no-restricted-properties` für `window.localStorage`.
Damit setzt die CI die Regel aus `CLAUDE.md` („Spielstand nur über `SaveRepository`“) automatisch durch.
Damit die Leitplanke nicht unbemerkt wegfällt (etwa durch einen falschen `files`-Glob), prüft ein dauerhafter Vitest-Test `tests/unit/core-guardrails.test.ts` die echte Konfiguration über die ESLint-API: `new ESLint({ cwd: <Repo-Wurzel> })` und `lintText(code, { filePath })` mit virtuellen Dateipfaden. Erwartet wird ein Fehler für `localStorage` in `src/scenes/x.ts`, kein Fehler für `localStorage` in `src/session.ts`, und je ein Fehler für `import Phaser from 'phaser'` und für `window` in `src/core/x.ts`. Vorbild für Aufbau und Stil ist `tests/unit/no-literal-ui-text.test.ts`; anders als dort wird nicht eine einzelne Regel per `RuleTester` getestet, sondern die Zuordnung der Regeln zu den Pfaden.
*Alternative:* nur Prüfung von Hand beim Umsetzen. Die wäre nach dem nächsten Umbau der Konfiguration wertlos.

## Risks / Trade-offs

- [Wiederholungen können Lebenswerte „farmen“, weil Änderungen bei jedem Versuch wirken] → bewusst so (Annahme 4 im Proposal). Balancing nach dem Playtest, ohne Formatänderung.
- [Eine ältere, gecachte Spielversion trifft auf einen Spielstand einer neueren Version und ersetzt ihn beim nächsten Speichern] → im MVP gibt es nur Version 1. Bevor das Format zum ersten Mal wechselt, legt der betreffende Change fest, dass unbekannte neuere Versionen nicht überschrieben werden.
- [Ein beschädigter Spielstand verschwindet still] → akzeptiert. Er entsteht nur durch Fehler oder Manipulation, und es gibt noch keine Oberfläche für eine Meldung.
- [Speicherfehler bleiben für Spielende unsichtbar] → im MVP akzeptiert; der Warnhinweis in der Konsole hilft beim Debuggen.

## Migration Plan

Kein bestehender Spielstand. Beim ersten Aufruf nach dem Deploy startet jede Person mit einem neuen Spielstand. Rückweg: Revert des PRs; der Eintrag `vquest.save` stört ältere Stände nicht, weil sie ihn nicht lesen.
