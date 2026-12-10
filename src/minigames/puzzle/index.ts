// Minispiel Puzzle & Kombinieren („Kuchen ohne Ei“) in Phaser.
// Hier steht keine Spielregel: je Tipp `pick`, gezeichnet wird nach dem Zustand (rules.ts). Keine Uhr,
// keine Pause. Das Ergebnis geht nach dem Abschluss-Banner genau einmal an `host.finish`.
import type Phaser from 'phaser';
import { COLORS } from '../../config';
import { t } from '../../i18n';
import { makeTappable, type Tappable } from '../../ui/tapTarget';
import type { MinigameHost, PuzzleHookTile, Rect } from '../host';
import { addRoundButton, drawPill, showEndBanner } from '../shared/roundUi';
import { breakAtHyphens } from '../shared/text';
import type { MinigameHandle, MinigameInput, MinigameModule } from '../types';
import { createRecipeView, type RecipeView } from './recipeView';
import {
  createConfig,
  createRound,
  currentOptions,
  currentSlot,
  isAffordable,
  optionById,
  pick,
  start,
  TILE_HEIGHT,
  TILE_WIDTH,
  tileRect,
  toResult,
  type PuzzleState,
  type TileMark,
} from './rules';

const CENTER_X = 360;
/** Lage der Bereiche relativ zur Oberkante der Spielfläche (design.md, Entscheidung 1). */
const BAR = { top: 10, height: 100 } as const;
const STEP_PILL = { left: 20, width: 330 } as const;
const MONEY_PILL = { left: 370, width: 330 } as const;
const PROMPT = { top: 495, height: 80, wrap: 680 } as const;
const HINT = { top: 925, height: 150, wrap: 680 } as const;
const INTRO = { top: 150, height: 620, titleY: 190, textY: 270, textWrap: 600, buttonY: 640 } as const;
const START_BUTTON = { width: 400, height: 100 } as const;
/** Banner nach dem letzten Schritt mittig über dem Raster der Felder. */
const BANNER_Y = 750;

/** Feld: Name oben, Preis unten (relativ zur Feldmitte). */
const TILE_NAME_Y = -20;
const TILE_PRICE_Y = 48;
const TILE_WRAP = 290;
const TILE_RADIUS = 24;
const TILE_BORDER = 4;
const WRONG_FILL = 0xe6e3ec;
const WRONG_ALPHA = 0.5;
/** Wackeln nach einem Fehlgriff. */
export const WOBBLE_MS = 240;
const WOBBLE_PX = 8;

/** Dauer des Abschluss-Banners, danach das Ergebnis. */
const BANNER_MS = 1000;
/**
 * Nach einem Schrittwechsel sind die neuen Felder so lange gesperrt (ein Doppeltipp trifft sie nicht);
 * nach jedem anderen wirksamen Tipp meldet das Spiel nach dieser Zeit den ruhenden Stand erneut.
 */
export const STEP_LOCK_MS = 300;

const BAR_CONTAINER = 'puzzle:bar';
const PROMPT_CONTAINER = 'puzzle:prompt';
const HINT_CONTAINER = 'puzzle:hint';
const INTRO_CONTAINER = 'puzzle:intro';
const BANNER_CONTAINER = 'puzzle:banner';

/** Ziel-ID und Fläche eines Feldes. */
export function tileId(index: number): string {
  return `puzzle:tile:${index}`;
}

interface TileView {
  readonly root: Phaser.GameObjects.Container;
  readonly body: Phaser.GameObjects.Container;
  readonly bg: Phaser.GameObjects.Graphics;
  readonly texts: readonly Phaser.GameObjects.Text[];
  readonly tappable: Tappable;
  readonly container: string;
  mark: TileMark;
}

/** Zeichnet ein Feld; offene Felder sehen bis auf Name und Preis gleich aus. */
function drawTile(graphics: Phaser.GameObjects.Graphics, mark: TileMark): void {
  graphics.clear();
  graphics.fillStyle(mark === 'wrong' ? WRONG_FILL : COLORS.card, 1);
  graphics.fillRoundedRect(-TILE_WIDTH / 2, -TILE_HEIGHT / 2, TILE_WIDTH, TILE_HEIGHT, TILE_RADIUS);
  graphics.lineStyle(TILE_BORDER, COLORS.cardMutedBorder, 1);
  graphics.strokeRoundedRect(-TILE_WIDTH / 2, -TILE_HEIGHT / 2, TILE_WIDTH, TILE_HEIGHT, TILE_RADIUS);
}

export const puzzleMinigame: MinigameModule = {
  mechanic: 'puzzle',
  start(host: MinigameHost, input: MinigameInput): MinigameHandle {
    const { scene, ui, area } = host;
    const top = area.y;
    const config = createConfig(input.level, input.lifeValues);
    let state: PuzzleState = createRound(config, input.seed);
    let destroyed = false;
    let finished = false;
    let ready = false;
    let tiles: TileView[] = [];
    let recipe: RecipeView | null = null;
    let lockTimer: { remove(): void } | null = null;

    const root = scene.add.container(0, 0);
    const boardLayer = scene.add.container(0, 0);
    const uiLayer = scene.add.container(0, 0);
    root.add([boardLayer, uiLayer]);
    const ownContainers = new Set<string>();
    const setContainer = (id: string, rect: Rect | null): void => {
      ui.setContainer(id, rect);
      if (rect === null) ownContainers.delete(id);
      else ownContainers.add(id);
    };

    // --- Einführung ----------------------------------------------------------------------------
    const intro = scene.add.container(0, 0);
    uiLayer.add(intro);
    setContainer(INTRO_CONTAINER, { x: 40, y: top + INTRO.top, width: 640, height: INTRO.height });
    ui.addText(intro, CENTER_X, top + INTRO.titleY, t(input.level.titleKey), INTRO_CONTAINER, {
      fontSize: '44px',
      fontStyle: 'bold',
      align: 'center',
      color: COLORS.primaryText,
      wordWrap: { width: INTRO.textWrap, useAdvancedWrap: false },
    }).setOrigin(0.5, 0);
    ui.addText(intro, CENTER_X, top + INTRO.textY, t('puzzle.intro', { money: config.money }), INTRO_CONTAINER, {
      align: 'center',
      lineSpacing: 6,
      wordWrap: { width: INTRO.textWrap, useAdvancedWrap: false },
    }).setOrigin(0.5, 0);
    addRoundButton(host, intro, {
      id: 'puzzle:start',
      x: CENTER_X,
      y: top + INTRO.buttonY,
      ...START_BUTTON,
      label: t('puzzle.start'),
      container: INTRO_CONTAINER,
      fill: COLORS.primary,
      onTap: () => onStart(),
    });

    // --- Runde: Kopfleiste, Frage, Hinweis (erst nach „Los geht’s!“ sichtbar) --------------------
    const round = scene.add.container(0, 0).setVisible(false);
    uiLayer.add(round);
    drawPill(scene, round, STEP_PILL.left, top + BAR.top, STEP_PILL.width, BAR.height);
    drawPill(scene, round, MONEY_PILL.left, top + BAR.top, MONEY_PILL.width, BAR.height);
    const barY = top + BAR.top + BAR.height / 2;
    const stepText = ui.addText(round, STEP_PILL.left + STEP_PILL.width / 2, barY, '', BAR_CONTAINER, { fontStyle: 'bold' }).setOrigin(0.5);
    const moneyText = ui.addText(round, MONEY_PILL.left + MONEY_PILL.width / 2, barY, '', BAR_CONTAINER, { fontStyle: 'bold' }).setOrigin(0.5);
    const promptText = ui
      .addText(round, CENTER_X, top + PROMPT.top + PROMPT.height / 2, '', PROMPT_CONTAINER, {
        fontSize: '44px',
        fontStyle: 'bold',
        align: 'center',
        color: COLORS.primaryText,
        wordWrap: { width: PROMPT.wrap, useAdvancedWrap: false },
      })
      .setOrigin(0.5);
    const hintText = ui
      .addText(round, CENTER_X, top + HINT.top + HINT.height / 2, '', HINT_CONTAINER, {
        fontStyle: 'bold',
        align: 'center',
        wordWrap: { width: HINT.wrap, useAdvancedWrap: false },
      })
      .setOrigin(0.5);

    const barRect = { x: 0, y: top + BAR.top, width: 720, height: BAR.height };
    const promptRect = { x: CENTER_X - PROMPT.wrap / 2, y: top + PROMPT.top, width: PROMPT.wrap, height: PROMPT.height };
    const hintRect = { x: CENTER_X - HINT.wrap / 2, y: top + HINT.top, width: HINT.wrap, height: HINT.height };

    // --- Anzeige nach dem Zustand --------------------------------------------------------------
    function hintOf(): string {
      const option = state.hintOptionId === null ? undefined : optionById(config, state.hintOptionId);
      const name = option === undefined ? '' : t(option.nameKey);
      switch (state.hint) {
        case 'fit':
          return t('puzzle.fit', { name });
        case 'notFit':
          return t('puzzle.notFit', { name });
        case 'tooExpensive':
          return t('puzzle.tooExpensive', { name });
        case null:
          return '';
      }
    }

    function updateTexts(): void {
      stepText.setText(t('puzzle.step', { index: state.stepIndex + 1, count: config.slots.length }));
      moneyText.setText(t('puzzle.money', { money: state.moneyLeft }));
      const slot = currentSlot(state);
      promptText.setText(state.phase === 'picking' && slot !== undefined ? t(slot.promptKey) : '');
      hintText.setText(hintOf());
    }

    function destroyTiles(): void {
      for (const tile of tiles) {
        scene.tweens.killTweensOf(tile.body);
        ui.setContainer(tile.container, null);
        ui.setTextsReported(tile.container, true);
        tile.root.destroy();
      }
      tiles = [];
    }

    /** Baut die vier Felder des aktuellen Schritts neu auf. */
    function showTiles(): void {
      destroyTiles();
      tiles = currentOptions(state).map((option, index) => {
        const rect = tileRect(index);
        const container = tileId(index);
        const tileRoot = scene.add.container(rect.x + rect.width / 2, top + rect.y + rect.height / 2);
        const body = scene.add.container(0, 0);
        tileRoot.add(body);
        const bg = scene.add.graphics();
        drawTile(bg, 'open');
        body.add(bg);
        // Umbruch nur an Leerzeichen; ein einzelnes zu breites Wort nur am Bindestrich
        const name = ui.addText(body, 0, TILE_NAME_Y, t(option.nameKey), container, {
          align: 'center',
          wordWrap: { width: TILE_WRAP, useAdvancedWrap: false },
        });
        name.setOrigin(0.5);
        if (name.width > TILE_WRAP) name.setText(breakAtHyphens(t(option.nameKey)));
        const price = ui
          .addText(body, 0, TILE_PRICE_Y, t('puzzle.price', { price: option.price }), container, {
            fontStyle: 'bold',
            color: COLORS.textMuted,
          })
          .setOrigin(0.5);
        boardLayer.add(tileRoot);
        setContainer(container, { x: rect.x, y: top + rect.y, width: rect.width, height: rect.height });
        const tappable = makeTappable(ui, tileRoot, {
          id: container,
          width: TILE_WIDTH,
          height: TILE_HEIGHT,
          onTap: () => onTapTile(option.id),
        });
        return { root: tileRoot, body, bg, texts: [name, price], tappable, container, mark: 'open' as TileMark };
      });
    }

    /** Markierungen, Bedienbarkeit und Meldung nach dem Zustand. */
    function syncTiles(): void {
      tiles.forEach((tile, index) => {
        const mark = state.marks[index] ?? 'open';
        if (mark !== tile.mark) {
          tile.mark = mark;
          drawTile(tile.bg, mark);
          for (const text of tile.texts) text.setColor(COLORS.textMuted);
          tile.body.setAlpha(mark === 'wrong' ? WRONG_ALPHA : 1);
        }
        tile.tappable.setEnabled(ready && state.phase === 'picking' && mark === 'open');
      });
    }

    function wobble(index: number): void {
      const tile = tiles[index];
      if (tile === undefined) return;
      scene.tweens.killTweensOf(tile.body);
      tile.body.x = 0;
      scene.tweens.add({ targets: tile.body, x: WOBBLE_PX, duration: WOBBLE_MS / 4, yoyo: true, repeat: 1, ease: 'Sine.easeInOut' });
    }

    /**
     * Neue Felder erst nach kurzer Sperre bedienbar, damit ein Doppeltipp nicht in den nächsten Schritt
     * durchschlägt (`lock`). Ohne Sperre meldet das Zeitglied nur einen ruhenden Stand nach Hüpfen
     * und Wackeln an den Test-Hook.
     */
    function settleBriefly(lock: boolean): void {
      if (lock) ready = false;
      lockTimer?.remove();
      lockTimer = scene.time.delayedCall(STEP_LOCK_MS, () => {
        lockTimer = null;
        if (destroyed || state.phase !== 'picking') return;
        ready = true;
        syncTiles();
        publish();
      });
    }

    // --- Test-Hook -----------------------------------------------------------------------------
    function publish(): void {
      if (destroyed) return;
      const picking = state.phase === 'picking';
      const options = currentOptions(state);
      const hookTiles: PuzzleHookTile[] = picking
        ? options.map((option, index) => {
            const rect = tileRect(index);
            return {
              index,
              optionId: option.id,
              fit: option.fit,
              price: option.price,
              affordable: isAffordable(state, option),
              x: rect.x,
              y: top + rect.y,
              width: rect.width,
              height: rect.height,
              state: state.marks[index] ?? 'open',
            };
          })
        : [];
      host.publish({
        kind: 'puzzle',
        phase: state.phase,
        seed: input.seed,
        stepIndex: state.stepIndex,
        stepCount: config.slots.length,
        slotId: currentSlot(state)?.id ?? '',
        money: config.money,
        moneyLeft: state.moneyLeft,
        mistakes: state.mistakes,
        endReason: state.endReason,
        hint: state.hint,
        chosen: state.chosen.map((choice) => ({ ...choice })),
        ready: picking && ready,
        publishedAt: performance.now(),
        tiles: hookTiles,
      });
    }

    // --- Abläufe -------------------------------------------------------------------------------
    function onStart(): void {
      if (destroyed || state.phase !== 'intro') return;
      state = start(state);
      intro.destroy();
      setContainer(INTRO_CONTAINER, null);
      round.setVisible(true);
      setContainer(BAR_CONTAINER, barRect);
      setContainer(PROMPT_CONTAINER, promptRect);
      setContainer(HINT_CONTAINER, hintRect);
      recipe = createRecipeView(scene, ui, {
        top,
        title: t('puzzle.recipe'),
        emptyText: t('puzzle.empty'),
        rows: config.slots.map((slot) => ({ label: t('puzzle.slotLabel', { slot: t(slot.labelKey) }), value: null })),
      });
      boardLayer.add(recipe.root);
      recipe.report(true);
      ready = true;
      showTiles();
      updateTexts();
      syncTiles();
      publish();
    }

    function onTapTile(optionId: string): void {
      if (destroyed || !ready) return;
      const before = state;
      const result = pick(state, optionId);
      if (result.event === 'none') return;
      state = result.state;
      ui.outcome(result.event === 'fit' || result.event === 'end' ? 'hit' : 'miss');
      if (result.event === 'notFit') wobble(before.order[before.stepIndex]?.indexOf(optionId) ?? -1);
      if (result.event === 'fit' || result.event === 'end') {
        const option = optionById(config, optionId);
        recipe?.setValue(before.stepIndex, option === undefined ? '' : t(option.nameKey));
      }
      if (result.event === 'fit') {
        showTiles();
        settleBriefly(true);
      } else if (result.event !== 'end') {
        settleBriefly(false);
      }
      updateTexts();
      syncTiles();
      if (result.event === 'end') onEnd();
      publish();
    }

    function onEnd(): void {
      ready = false;
      destroyTiles();
      setContainer(PROMPT_CONTAINER, null);
      showEndBanner(host, uiLayer, {
        x: CENTER_X,
        y: top + BANNER_Y,
        text: t('puzzle.end'),
        fill: COLORS.primary,
        container: BANNER_CONTAINER,
        setContainer,
        durationMs: BANNER_MS,
        onDone: () => {
          if (destroyed || finished) return;
          finished = true;
          host.finish(toResult(state));
        },
      });
    }

    publish();

    return {
      destroy() {
        if (destroyed) return;
        destroyed = true;
        lockTimer?.remove();
        destroyTiles();
        recipe?.destroy();
        recipe = null;
        for (const id of [...ownContainers]) ui.setContainer(id, null);
        scene.tweens.killTweensOf(root);
        root.destroy();
      },
    };
  },
};
