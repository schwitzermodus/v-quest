// Wissenskarte als Vollbild-Karte, für den Spielrahmen (PlayScene) und das Lexikon (LexiconScene).
// Maße und Reihenfolge nach design.md, Entscheidung 8. Schriften werden nie verkleinert; ist eine
// Karte zu hoch, kürzt man den Text in locales/de.json.
import Phaser from 'phaser';
import { COLORS, GAME_WIDTH, PALETTE, STYLE } from '../config';
import type { CardData, CardTopic } from '../content';
import { t } from '../i18n';
import type { HookRect } from '../testHook';
import type { SceneUi } from './sceneUi';
import { addStickerButton } from './stickerButton';
import { drawStickerPanel, StickerPanel } from './stickerPanel';
import type { TapLock } from './tapGuard';
import type { Tappable } from './tapTarget';

export const CARD_CONTAINER = 'card';

/** Höchste erlaubte Kartenhöhe (design.md, Entscheidung 8). */
export const CARD_MAX_HEIGHT = 940;
const CARD_WIDTH = 640;
const CONTENT_WIDTH = 580;
const CARD_TOP_OFFSET = 120;
const PADDING_TOP = 24;
const PADDING_BOTTOM = 24;
const GAP = 16;
const ROW_GAP = 8;
const BUTTON_WIDTH = 320;
const BUTTON_HEIGHT = 100;
const BADGE_PADDING_X = 16;
const BADGE_PADDING_Y = 2;
/** Streifen in der Themenfarbe an der Oberkante der Karte. */
const TOPIC_STRIPE = 10;

const TOPIC_COLORS: Readonly<Record<CardTopic, number>> = {
  product: 0xd9641e,
  nutrition: 0x2e8b57,
  environment: 0x2f72b8,
  animals: 0xc23d6e,
  practice: 0x7a55c4,
};

export interface KnowledgeCardOptions {
  readonly ui: SceneUi;
  /** Oberkante des Bereichs unter dem Vorschau-Streifen. */
  readonly top: number;
  readonly card: CardData;
  /** `null` im Lexikon: dort entfällt „Neu im Lexikon“. */
  readonly isNew: boolean | null;
  /** „Karte i von n“, nur bei mehr als einer Karte. */
  readonly progress: { readonly index: number; readonly total: number } | null;
  /** Schlüssel der Beschriftung der Schaltfläche. */
  readonly buttonKey: 'card.next' | 'card.toResult' | 'card.close';
  readonly buttonId: 'card:next' | 'card:close';
  readonly lock?: TapLock;
  readonly onTap: () => void;
}

export interface KnowledgeCardView {
  readonly rect: HookRect;
  readonly button: Tappable;
  destroy(): void;
}

function addBadge(
  ui: SceneUi,
  layer: Phaser.GameObjects.Container,
  y: number,
  label: string,
  color: number,
): number {
  const text = ui.addText(layer, 0, 0, label, CARD_CONTAINER, { fontStyle: '900', color: COLORS.whiteText });
  const width = text.width + 2 * BADGE_PADDING_X;
  const height = text.height + 2 * BADGE_PADDING_Y;
  // Plakette als kleiner Sticker (Kontur 4, Schatten 4)
  const badge = drawStickerPanel(ui.scene, null, {
    width,
    height,
    fill: color,
    radius: height / 2,
    shadow: 4,
    outline: 4,
    x: -CONTENT_WIDTH / 2 + width / 2,
    y: y + height / 2,
  });
  layer.addAt(badge.object, layer.getIndex(text)); // direkt unter die eigene Beschriftung
  text.setOrigin(0, 0).setPosition(-CONTENT_WIDTH / 2 + BADGE_PADDING_X, y + BADGE_PADDING_Y);
  return height;
}

export function buildKnowledgeCard(options: KnowledgeCardOptions): KnowledgeCardView {
  const { ui, card, top } = options;
  const scene = ui.scene;
  const root = scene.add.container(GAME_WIDTH / 2, top + CARD_TOP_OFFSET);
  const wrap = { wordWrap: { width: CONTENT_WIDTH, useAdvancedWrap: true } } as const;
  const color = TOPIC_COLORS[card.topic];

  let y = PADDING_TOP;
  y += addBadge(ui, root, y, t(`topics.${card.topic}`), color) + ROW_GAP;
  if (options.isNew !== null) {
    y += addBadge(ui, root, y, t(options.isNew ? 'card.new' : 'card.known'), options.isNew ? COLORS.primary : 0x6b6480);
  } else {
    y -= ROW_GAP;
  }
  y += GAP;

  const addBlock = (content: string, style: Phaser.Types.GameObjects.Text.TextStyle, gapAfter: number): void => {
    const text = ui.addText(root, -CONTENT_WIDTH / 2, y, content, CARD_CONTAINER, { ...wrap, ...style });
    text.setOrigin(0, 0);
    y += text.height + gapAfter;
  };
  const title = ui.addText(root, -CONTENT_WIDTH / 2, y, t(card.titleKey), CARD_CONTAINER, { ...wrap, fontSize: '40px' }, 'title');
  title.setOrigin(0, 0);
  y += title.height + GAP;
  addBlock(t(card.textKey), {}, GAP);
  addBlock(t('card.source', { title: card.source.title }), { color: COLORS.textMuted }, GAP);
  if (options.progress !== null) {
    addBlock(t('card.progress', { index: options.progress.index, total: options.progress.total }), { color: COLORS.textMuted }, GAP);
  }

  const tappable = addStickerButton(ui, root, {
    id: options.buttonId,
    x: 0,
    y: y + BUTTON_HEIGHT / 2,
    width: BUTTON_WIDTH,
    height: BUTTON_HEIGHT,
    label: t(options.buttonKey),
    container: CARD_CONTAINER,
    fill: PALETTE.success,
    lock: options.lock,
    onTap: options.onTap,
  }).tappable;
  y += BUTTON_HEIGHT + PADDING_BOTTOM;

  // Weiße Sticker-Fläche mit Kontur und hartem Schatten, oben ein Streifen in der Themenfarbe
  const height = y;
  const panel = new StickerPanel(scene, { width: CARD_WIDTH, height, fill: PALETTE.white, radius: STYLE.radiusLarge, x: 0, y: height / 2 });
  root.addAt(panel.object, 0);
  ui.trackPanel(CARD_CONTAINER, panel);
  const stripe = scene.add.graphics();
  stripe.fillStyle(color, 1);
  stripe.fillRect(-CARD_WIDTH / 2 + STYLE.radiusLarge, STYLE.outline / 2, CARD_WIDTH - 2 * STYLE.radiusLarge, TOPIC_STRIPE);
  root.addAt(stripe, 1);
  const rect: HookRect = { x: GAME_WIDTH / 2 - CARD_WIDTH / 2, y: top + CARD_TOP_OFFSET, width: CARD_WIDTH, height };
  ui.setContainer(CARD_CONTAINER, rect);

  return {
    rect,
    button: tappable,
    destroy() {
      ui.forgetTexts(CARD_CONTAINER);
      ui.setContainer(CARD_CONTAINER, null);
      root.destroy();
    },
  };
}
