// Minispiel Reaktion & Geschick („Der große Wocheneinkauf“) in Phaser.
// Hier steht keine Spielregel: je Bild `advance`, je Tipp `tap`, gezeichnet wird nach dem Zustand
// (rules.ts). Das Ergebnis geht nach dem Abschluss-Banner genau einmal an `host.finish`.
import Phaser from 'phaser';
import { COLORS } from '../../config';
import type { ReactionProduct } from '../../content';
import { t } from '../../i18n';
import { makeTappable, type Tappable } from '../../ui/tapTarget';
import type { MinigameHost, ReactionHookItem } from '../host';
import type { MinigameHandle, MinigameInput, MinigameModule } from '../types';
import { createProductCard, type ProductCard } from './productView';
import {
  advance,
  CARD_HEIGHT,
  CARD_WIDTH,
  createConfig,
  createRound,
  formatClock,
  isFullyVisible,
  pause,
  remainingSeconds,
  resume,
  speedAt,
  start,
  tap,
  toResult,
  type EndReason,
  type ReactionState,
} from './rules';

const CENTER_X = 360;
/** Lage der Bereiche relativ zur Oberkante der Spielfläche (design.md, Entscheidung 5). */
const BAR = { top: 10, height: 100 } as const;
const TIME_PILL = { left: 20, width: 230 } as const;
const MONEY_PILL = { left: 262, width: 230 } as const;
const PAUSE_BUTTON = { left: 510, width: 190, height: 100 } as const;
const SHELF = { top: 130, bottom: 730 } as const;
const HINT = { top: 745, height: 90, wrap: 680 } as const;
const CART = { top: 840, height: 260, width: 440 } as const;
const INTRO = { top: 150, height: 620, titleY: 190, textY: 270, textWrap: 600, buttonY: 640 } as const;
const START_BUTTON = { width: 400, height: 100 } as const;
const PANEL = { width: 560, height: 380 } as const;
const RESUME_BUTTON = { width: 320, height: 100 } as const;

/** Dauer des Abschluss-Banners, danach das Ergebnis. */
const BANNER_MS = 1000;
/** Sichtdauer eines Hinweises. */
const HINT_MS = 1600;
const FLY_MS = 280;
const WOBBLE_MS = 240;
const WOBBLE_PX = 8;
const REJECTED_ALPHA = 0.5;
/** Meldung an den Test-Hook in der Runde spätestens nach so viel Spielzeit. */
const PUBLISH_EVERY_MS = 80;

const BAR_CONTAINER = 'reaction:bar';
const HINT_CONTAINER = 'reaction:hint';
const CART_CONTAINER = 'reaction:cart';
const INTRO_CONTAINER = 'reaction:intro';
const PAUSE_CONTAINER = 'reaction:pause';
const BANNER_CONTAINER = 'reaction:banner';

const END_KEYS: Readonly<Record<EndReason, string>> = {
  goal: 'reaction.endGoal',
  time: 'reaction.endTime',
  money: 'reaction.endMoney',
};

interface CardView {
  readonly card: ProductCard;
  /** Fliegt gerade in den Wagen (Lage nicht mehr aus dem Zustand). */
  flying: boolean;
  rejected: boolean;
}

/** Antippbare Schaltfläche mit eigenem Container, damit sie wieder verschwinden kann. */
function addButton(
  host: MinigameHost,
  parent: Phaser.GameObjects.Container,
  options: { id: string; x: number; y: number; width: number; height: number; label: string; container: string; fill: number; onTap: () => void },
): { readonly object: Phaser.GameObjects.Container; readonly tappable: Tappable } {
  const { scene, ui } = host;
  const object = scene.add.container(options.x, options.y);
  const bg = scene.add.graphics();
  bg.fillStyle(options.fill, 1);
  bg.fillRoundedRect(-options.width / 2, -options.height / 2, options.width, options.height, 28);
  object.add(bg);
  ui.addText(object, 0, 0, options.label, options.container, { fontStyle: 'bold', color: COLORS.whiteText }).setOrigin(0.5);
  parent.add(object);
  const tappable = makeTappable(ui, object, { id: options.id, width: options.width, height: options.height, onTap: options.onTap });
  return { object, tappable };
}

function pill(scene: Phaser.Scene, parent: Phaser.GameObjects.Container, left: number, top: number, width: number, height: number): void {
  const g = scene.add.graphics();
  g.fillStyle(COLORS.card, 1);
  g.fillRoundedRect(left, top, width, height, height / 2);
  g.lineStyle(3, COLORS.cardMutedBorder, 1);
  g.strokeRoundedRect(left, top, width, height, height / 2);
  parent.add(g);
}

function drawCart(scene: Phaser.Scene, parent: Phaser.GameObjects.Container, top: number): void {
  const g = scene.add.graphics();
  const half = CART.width / 2;
  const basketTop = top + 30;
  const basketBottom = top + 180;
  g.fillStyle(COLORS.card, 1);
  g.lineStyle(8, COLORS.lockedDark, 1);
  const basket = [
    new Phaser.Math.Vector2(CENTER_X - half, basketTop),
    new Phaser.Math.Vector2(CENTER_X + half, basketTop),
    new Phaser.Math.Vector2(CENTER_X + half - 40, basketBottom),
    new Phaser.Math.Vector2(CENTER_X - half + 40, basketBottom),
  ];
  g.fillPoints(basket, true);
  g.strokePoints(basket, true);
  // Griff links oben
  g.lineBetween(CENTER_X - half, basketTop, CENTER_X - half - 10, basketTop - 24);
  // Räder
  g.fillStyle(COLORS.lockedDark, 1);
  g.fillCircle(CENTER_X - half + 80, basketBottom + 40, 22);
  g.fillCircle(CENTER_X + half - 80, basketBottom + 40, 22);
  parent.add(g);
}

export const reactionMinigame: MinigameModule = {
  mechanic: 'reaction',
  start(host: MinigameHost, input: MinigameInput): MinigameHandle {
    const { scene, ui, area } = host;
    const top = area.y;
    const config = createConfig(input.level, input.lifeValues);
    const products = new Map<string, ReactionProduct>(config.products.map((product) => [product.id, product]));
    let state: ReactionState = createRound(config, input.seed);
    let destroyed = false;
    let finished = false;
    let lastPublishedMs = -Infinity;

    const root = scene.add.container(0, 0);
    const shelfLayer = scene.add.container(0, 0);
    const uiLayer = scene.add.container(0, 0);
    root.add([shelfLayer, uiLayer]);
    const ownContainers = new Set<string>();
    const setContainer = (id: string, rect: { x: number; y: number; width: number; height: number } | null): void => {
      ui.setContainer(id, rect);
      if (rect === null) ownContainers.delete(id);
      else ownContainers.add(id);
    };
    const cards = new Map<string, CardView>();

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
    ui.addText(intro, CENTER_X, top + INTRO.textY, t('reaction.intro', { goal: config.goal, money: config.money }), INTRO_CONTAINER, {
      align: 'center',
      lineSpacing: 6,
      wordWrap: { width: INTRO.textWrap, useAdvancedWrap: false },
    }).setOrigin(0.5, 0);
    addButton(host, intro, {
      id: 'reaction:start',
      x: CENTER_X,
      y: top + INTRO.buttonY,
      ...START_BUTTON,
      label: t('reaction.start'),
      container: INTRO_CONTAINER,
      fill: COLORS.primary,
      onTap: () => onStart(),
    });

    // --- Runde: Kopfleiste, Regal, Hinweis, Wagen (erst nach „Los geht’s!“ sichtbar) ------------
    const round = scene.add.container(0, 0).setVisible(false);
    uiLayer.add(round);
    pill(scene, round, TIME_PILL.left, top + BAR.top, TIME_PILL.width, BAR.height);
    pill(scene, round, MONEY_PILL.left, top + BAR.top, MONEY_PILL.width, BAR.height);
    const timeText = ui
      .addText(round, TIME_PILL.left + TIME_PILL.width / 2, top + BAR.top + BAR.height / 2, '', BAR_CONTAINER, { fontStyle: 'bold' })
      .setOrigin(0.5);
    const moneyText = ui
      .addText(round, MONEY_PILL.left + MONEY_PILL.width / 2, top + BAR.top + BAR.height / 2, '', BAR_CONTAINER, { fontStyle: 'bold' })
      .setOrigin(0.5);
    let pauseButton: Tappable | null = null;

    const shelfLines = scene.add.graphics();
    shelfLines.lineStyle(10, COLORS.path, 1);
    for (const center of config.lanes) {
      const y = top + center + CARD_HEIGHT / 2 + 8;
      shelfLines.lineBetween(0, y, 720, y);
    }
    shelfLayer.add(shelfLines);
    shelfLayer.setVisible(false);

    const hintText = ui
      .addText(round, CENTER_X, top + HINT.top + HINT.height / 2, '', HINT_CONTAINER, {
        fontStyle: 'bold',
        align: 'center',
        color: COLORS.text,
        wordWrap: { width: HINT.wrap, useAdvancedWrap: false },
      })
      .setOrigin(0.5);
    let hintTimer: Phaser.Time.TimerEvent | null = null;

    drawCart(scene, round, top + CART.top);
    const cartText = ui
      .addText(round, CENTER_X, top + CART.top + 105, '', CART_CONTAINER, { fontStyle: 'bold' })
      .setOrigin(0.5);

    // --- Pause-Tafel ---------------------------------------------------------------------------
    let panel: Phaser.GameObjects.Container | null = null;

    // --- Abschluss-Banner ----------------------------------------------------------------------
    let banner: Phaser.GameObjects.Container | null = null;

    const barRect = { x: 0, y: top + BAR.top, width: 720, height: BAR.height };
    const hintRect = { x: CENTER_X - HINT.wrap / 2, y: top + HINT.top, width: HINT.wrap, height: HINT.height };
    const cartRect = { x: CENTER_X - CART.width / 2 - 20, y: top + CART.top, width: CART.width + 40, height: CART.height };

    // --- Anzeige nach dem Zustand --------------------------------------------------------------
    const lastShown = { time: '', money: '', cart: '' };
    function updateTexts(): void {
      const time = t('reaction.time', { time: formatClock(remainingSeconds(state)) });
      const money = t('reaction.money', { money: state.moneyLeft });
      const cart = t('reaction.cart', { count: state.inCart, goal: config.goal });
      if (time !== lastShown.time) timeText.setText(time);
      if (money !== lastShown.money) moneyText.setText(money);
      if (cart !== lastShown.cart) cartText.setText(cart);
      Object.assign(lastShown, { time, money, cart });
    }

    function cardCenter(lane: number): number {
      return top + (config.lanes[lane] ?? 0);
    }

    function syncCards(): void {
      const present = new Set<string>();
      for (const item of state.items) {
        present.add(item.key);
        let view = cards.get(item.key);
        if (view === undefined) {
          const product = products.get(item.productId);
          if (product === undefined) continue;
          const card = createProductCard(scene, ui, {
            key: item.key,
            shape: product.shape,
            color: product.color,
            name: t(product.nameKey),
            price: t('reaction.price', { price: product.price }),
          });
          shelfLayer.add(card.root);
          view = { card, flying: false, rejected: false };
          cards.set(item.key, view);
        }
        if (view.flying) continue;
        view.card.root.setPosition(item.x + CARD_WIDTH / 2, cardCenter(item.lane));
      }
      for (const [key, view] of cards) {
        if (present.has(key) || view.flying) continue;
        removeCard(key);
      }
    }

    function removeCard(key: string): void {
      const view = cards.get(key);
      if (view === undefined) return;
      cards.delete(key);
      setContainer(view.card.container, null);
      ui.setTextsReported(view.card.container, true);
      scene.tweens.killTweensOf([view.card.root, view.card.body]);
      view.card.root.destroy();
    }

    function flyToCart(key: string): void {
      const view = cards.get(key);
      if (view === undefined) return;
      view.flying = true;
      scene.tweens.add({
        targets: view.card.root,
        x: CENTER_X,
        y: top + CART.top + 100,
        scale: 0.3,
        alpha: 0.4,
        duration: FLY_MS,
        ease: 'Quad.easeIn',
        onComplete: () => removeCard(key),
      });
    }

    function wobble(key: string): void {
      const view = cards.get(key);
      if (view === undefined) return;
      view.rejected = true;
      view.card.root.setAlpha(REJECTED_ALPHA);
      scene.tweens.add({ targets: view.card.body, x: WOBBLE_PX, duration: WOBBLE_MS / 4, yoyo: true, repeat: 1, ease: 'Sine.easeInOut' });
    }

    function showHint(text: string): void {
      hintText.setText(text);
      hintTimer?.remove(false);
      hintTimer = scene.time.delayedCall(HINT_MS, () => {
        if (!destroyed) {
          hintText.setText('');
          publish();
        }
      });
    }

    // --- Test-Hook -----------------------------------------------------------------------------
    function publish(): void {
      if (destroyed) return;
      const covered = state.phase === 'paused' || state.phase === 'over';
      // Kärtchentexte nur bei ganz sichtbarem, unverdecktem Kärtchen im Regal
      for (const item of state.items) {
        const view = cards.get(item.key);
        if (view === undefined) continue;
        const shown = !covered && !view.flying && item.state !== 'taken' && isFullyVisible(item);
        ui.setTextsReported(view.card.container, shown);
        setContainer(
          view.card.container,
          shown ? { x: item.x, y: cardCenter(item.lane) - CARD_HEIGHT / 2, width: CARD_WIDTH, height: CARD_HEIGHT } : null,
        );
      }
      const paused = state.phase === 'paused';
      ui.setTextsReported(HINT_CONTAINER, !paused);
      ui.setTextsReported(CART_CONTAINER, !paused);
      const items: ReactionHookItem[] = state.items.map((item) => {
        const product = products.get(item.productId);
        return {
          key: item.key,
          productId: item.productId,
          vegan: product?.vegan === true,
          price: product?.price ?? 0,
          x: item.x,
          y: cardCenter(item.lane) - CARD_HEIGHT / 2,
          width: CARD_WIDTH,
          height: CARD_HEIGHT,
          state: item.state,
        };
      });
      lastPublishedMs = state.elapsedMs;
      host.publish({
        kind: 'reaction',
        phase: state.phase,
        seed: input.seed,
        elapsedMs: state.elapsedMs,
        durationMs: config.durationMs,
        moneyLeft: state.moneyLeft,
        inCart: state.inCart,
        goal: config.goal,
        mistakes: state.mistakes,
        missed: state.missed,
        failedPurchases: state.failedPurchases,
        endReason: state.endReason,
        speed: speedAt(config, state.elapsedMs),
        publishedAt: performance.now(),
        items,
      });
    }

    // --- Abläufe -------------------------------------------------------------------------------
    function onStart(): void {
      if (destroyed || state.phase !== 'intro') return;
      state = start(state);
      intro.destroy();
      setContainer(INTRO_CONTAINER, null);
      round.setVisible(true);
      shelfLayer.setVisible(true);
      setContainer(BAR_CONTAINER, barRect);
      setContainer(HINT_CONTAINER, hintRect);
      setContainer(CART_CONTAINER, cartRect);
      pauseButton = addButton(host, round, {
        id: 'reaction:pause',
        x: PAUSE_BUTTON.left + PAUSE_BUTTON.width / 2,
        y: top + BAR.top + BAR.height / 2,
        width: PAUSE_BUTTON.width,
        height: PAUSE_BUTTON.height,
        label: t('reaction.pause'),
        container: BAR_CONTAINER,
        fill: COLORS.accentValue,
        onTap: () => onPause(),
      }).tappable;
      // Erstes Produkt sofort am rechten Rand
      const step = advance(state, 1);
      state = step.state;
      updateTexts();
      syncCards();
      publish();
    }

    function onPause(): void {
      if (destroyed || state.phase !== 'running') return;
      state = pause(state);
      pauseButton?.setEnabled(false);
      const shelfMid = top + (SHELF.top + SHELF.bottom) / 2;
      panel = scene.add.container(0, 0);
      uiLayer.add(panel);
      const dim = scene.add.rectangle(CENTER_X, shelfMid, 720, SHELF.bottom - SHELF.top + 20, COLORS.backdrop, 0.45);
      // Die Fläche fängt Tipps ab, damit in der Pause kein Produkt angetippt wird
      dim.setInteractive();
      panel.add(dim);
      const panelTop = shelfMid - PANEL.height / 2;
      const board = scene.add.graphics();
      board.fillStyle(COLORS.panel, 1);
      board.fillRoundedRect(CENTER_X - PANEL.width / 2, panelTop, PANEL.width, PANEL.height, 32);
      panel.add(board);
      setContainer(PAUSE_CONTAINER, { x: CENTER_X - PANEL.width / 2, y: panelTop, width: PANEL.width, height: PANEL.height });
      ui.addText(panel, CENTER_X, panelTop + 36, t('reaction.pausedTitle'), PAUSE_CONTAINER, {
        fontSize: '44px',
        fontStyle: 'bold',
        color: COLORS.primaryText,
      }).setOrigin(0.5, 0);
      ui.addText(panel, CENTER_X, panelTop + 110, t('reaction.pausedText'), PAUSE_CONTAINER, {
        align: 'center',
        wordWrap: { width: PANEL.width - 80, useAdvancedWrap: false },
      }).setOrigin(0.5, 0);
      addButton(host, panel, {
        id: 'reaction:resume',
        x: CENTER_X,
        y: panelTop + PANEL.height - 40 - RESUME_BUTTON.height / 2,
        ...RESUME_BUTTON,
        label: t('reaction.resume'),
        container: PAUSE_CONTAINER,
        fill: COLORS.primary,
        onTap: () => onResume(),
      });
      publish();
    }

    function onResume(): void {
      if (destroyed || state.phase !== 'paused') return;
      state = resume(state);
      panel?.destroy();
      panel = null;
      setContainer(PAUSE_CONTAINER, null);
      pauseButton?.setEnabled(true);
      publish();
    }

    function onEnd(): void {
      pauseButton?.setEnabled(false);
      const reason = state.endReason ?? 'time';
      banner = scene.add.container(0, 0);
      uiLayer.add(banner);
      const text = ui
        .addText(banner, CENTER_X, top + (SHELF.top + SHELF.bottom) / 2, t(END_KEYS[reason]), BANNER_CONTAINER, {
          fontSize: '44px',
          fontStyle: 'bold',
          color: COLORS.whiteText,
        })
        .setOrigin(0.5);
      const width = text.width + 80;
      const height = text.height + 40;
      const bg = scene.add.graphics();
      bg.fillStyle(COLORS.primary, 1);
      bg.fillRoundedRect(CENTER_X - width / 2, text.y - height / 2, width, height, height / 2);
      banner.addAt(bg, 0);
      setContainer(BANNER_CONTAINER, { x: CENTER_X - width / 2, y: text.y - height / 2, width, height });
      publish();
      scene.time.delayedCall(BANNER_MS, () => {
        if (destroyed || finished) return;
        finished = true;
        host.finish(toResult(state));
      });
    }

    function onPointerDown(pointer: Phaser.Input.Pointer): void {
      if (destroyed || state.phase !== 'running') return;
      const result = tap(state, pointer.x, pointer.y - top);
      if (result.event === 'none') return;
      state = result.state;
      const product = result.productId === undefined ? undefined : products.get(result.productId);
      if (result.event === 'cart' && result.key !== undefined) flyToCart(result.key);
      if (result.event === 'notVegan' && result.key !== undefined) {
        wobble(result.key);
        if (product !== undefined) showHint(t('reaction.notVegan', { product: t(product.nameKey) }));
      }
      if (result.event === 'noMoney') showHint(t('reaction.noMoney'));
      updateTexts();
      publish();
      if (state.phase === 'over') onEnd();
    }

    function onUpdate(_time: number, delta: number): void {
      if (destroyed || state.phase !== 'running') return;
      const step = advance(state, delta);
      state = step.state;
      updateTexts();
      syncCards();
      const event = step.events.some((entry) => entry.type !== 'missed');
      if (event || state.phase !== 'running' || state.elapsedMs - lastPublishedMs >= PUBLISH_EVERY_MS) publish();
      if (state.phase === 'over') onEnd();
    }

    /** Seite im Hintergrund oder Fenster ohne Fokus: pausiert nur eine laufende Runde. */
    function onAutoPause(): void {
      if (state.phase === 'running') onPause();
    }

    scene.input.on(Phaser.Input.Events.POINTER_DOWN, onPointerDown);
    scene.events.on(Phaser.Scenes.Events.UPDATE, onUpdate);
    scene.game.events.on(Phaser.Core.Events.HIDDEN, onAutoPause);
    scene.game.events.on(Phaser.Core.Events.BLUR, onAutoPause);

    publish();

    return {
      destroy() {
        if (destroyed) return;
        destroyed = true;
        scene.input.off(Phaser.Input.Events.POINTER_DOWN, onPointerDown);
        scene.events.off(Phaser.Scenes.Events.UPDATE, onUpdate);
        scene.game.events.off(Phaser.Core.Events.HIDDEN, onAutoPause);
        scene.game.events.off(Phaser.Core.Events.BLUR, onAutoPause);
        hintTimer?.remove(false);
        for (const key of [...cards.keys()]) removeCard(key);
        for (const id of [...ownContainers]) ui.setContainer(id, null);
        for (const id of [HINT_CONTAINER, CART_CONTAINER]) ui.setTextsReported(id, true);
        scene.tweens.killTweensOf(root);
        root.destroy();
      },
    };
  },
};
