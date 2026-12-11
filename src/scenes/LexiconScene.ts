import Phaser from 'phaser';
import { AUDIO_TOGGLE_LEFT, COLORS, GAME_HEIGHT, GAME_WIDTH, SWITCH_DELAY_MS } from '../config';
import { getCard } from '../content';
import { t } from '../i18n';
import { publishTestState, resetSceneTestState } from '../testHook';
import { addAudioToggle } from '../ui/audioToggle';
import { buildKnowledgeCard, type KnowledgeCardView } from '../ui/knowledgeCardView';
import { buildLexiconPages, clampPage, LEXICON_LAYOUT, type LexiconPages } from '../ui/lexiconView';
import { navigationLock } from '../ui/navigation';
import { addPreviewStrip, SceneUi } from '../ui/sceneUi';
import { makeTappable } from '../ui/tapTarget';
import type { GameContext } from './context';

export interface LexiconSceneData {
  readonly characterId: string;
  /** Karte, die gleich geöffnet wird (Vorwärts des Browsers). */
  readonly cardId?: string;
}

/** Mitte des Titels: zwischen Zurück-Knopf und Kartenzahl, die vor dem Ton-Schalter endet. */
const HEADER_TITLE_X = 300;
const BACK_WIDTH = 172;
const BACK_HEIGHT = 76;
const {
  headerHeight: HEADER_HEIGHT,
  listTop: LIST_TOP,
  rowWidth: ROW_WIDTH,
  rowHeight: ROW_HEIGHT,
  rowGap: ROW_GAP,
  navY: NAV_Y,
  navButtonWidth: NAV_BUTTON_WIDTH,
  navButtonHeight: NAV_BUTTON_HEIGHT,
  pageTextY: PAGE_TEXT_Y,
} = LEXICON_LAYOUT;
const LIST_AREA = 'lexicon';

/** Lexikon: alle gesehenen Karten, 6 je Seite, Tipp öffnet die Karte als Vollbild. */
export class LexiconScene extends Phaser.Scene {
  private readonly context: GameContext;
  private characterId = '';
  private pendingCard: string | null = null;
  private ui!: SceneUi;
  private top = 0;
  private built = false;
  private pages: LexiconPages = { pages: [], total: 0 };
  private page = 0;
  private listLayer: Phaser.GameObjects.Container | null = null;
  private entryIds: string[] = [];
  private openCardId: string | null = null;
  private cardView: KnowledgeCardView | null = null;

  constructor(context: GameContext) {
    super('lexicon');
    this.context = context;
  }

  init(data: LexiconSceneData): void {
    this.characterId = data.characterId;
    this.pendingCard = data.cardId ?? null;
    this.page = 0;
    this.built = false;
    this.listLayer = null;
    this.cardView = null;
    this.openCardId = null;
    this.entryIds = [];
  }

  create(): void {
    const { preview, session } = this.context;
    resetSceneTestState({ scene: 'lexicon', preview, save: session.state });
    this.ui = new SceneUi(this);
    this.top = addPreviewStrip(this.ui, preview);
    this.pages = buildLexiconPages(session.state.seenCards, getCard);
    this.buildHeader();
    addAudioToggle(this.ui, this.top);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.built = false;
    });
    this.built = true;
    const card = this.pendingCard;
    this.pendingCard = null;
    if (card !== null && getCard(card) !== undefined) this.showCard(card);
    else this.buildList();
    this.publish();
  }

  /** Öffnet die Karte sofort (von der Navigation, nach dem verzögerten Tipp oder per Vorwärts). */
  showCard(cardId: string): void {
    if (!this.built) {
      this.pendingCard = cardId;
      return;
    }
    const card = getCard(cardId);
    if (card === undefined) return;
    this.destroyList();
    this.cardView?.destroy();
    this.openCardId = cardId;
    this.cardView = buildKnowledgeCard({
      ui: this.ui,
      top: this.top,
      card,
      isNew: null,
      progress: null,
      buttonKey: 'card.close',
      buttonId: 'card:close',
      lock: navigationLock(this.context.navigation),
      onTap: () => this.context.navigation.requestBack('card'),
    });
    this.publish();
  }

  /** Schließt die Karte sofort; die Liste steht auf derselben Seite wie vorher. */
  hideCard(): void {
    if (!this.built) {
      this.pendingCard = null;
      return;
    }
    if (this.openCardId === null) return;
    this.cardView?.destroy();
    this.cardView = null;
    this.openCardId = null;
    this.buildList();
    this.publish();
  }

  private buildHeader(): void {
    const top = this.top;
    const centerY = top + HEADER_HEIGHT / 2;
    this.ui.setContainer('header', { x: 0, y: top, width: GAME_WIDTH, height: HEADER_HEIGHT });
    const back = this.add.container(20 + 180 / 2, centerY);
    const bg = this.add.graphics();
    bg.fillStyle(COLORS.card, 1);
    bg.fillRoundedRect(-BACK_WIDTH / 2, -BACK_HEIGHT / 2, BACK_WIDTH, BACK_HEIGHT, BACK_HEIGHT / 2);
    bg.lineStyle(3, COLORS.cardMutedBorder, 1);
    bg.strokeRoundedRect(-BACK_WIDTH / 2, -BACK_HEIGHT / 2, BACK_WIDTH, BACK_HEIGHT, BACK_HEIGHT / 2);
    back.add(bg);
    this.ui.addText(back, 0, 0, t('path.back'), 'header', { fontStyle: 'bold' }).setOrigin(0.5);
    makeTappable(this.ui, back, {
      id: 'back',
      width: BACK_WIDTH,
      height: BACK_HEIGHT,
      tapWidth: 180,
      tapHeight: 100,
      lock: navigationLock(this.context.navigation),
      onTap: () => this.context.navigation.requestBack(this.openCardId === null ? 'lexicon' : 'card'),
    });
    this.ui
      .addText(null, HEADER_TITLE_X, top + HEADER_HEIGHT / 2, t('lexicon.title'), 'header', { fontSize: '40px', fontStyle: 'bold' })
      .setOrigin(0.5);
    this.ui
      .addText(null, AUDIO_TOGGLE_LEFT - 12, centerY, t('lexicon.count', { count: this.pages.total }), 'header', {
        fontStyle: 'bold',
      })
      .setOrigin(1, 0.5);
  }

  private destroyList(): void {
    if (this.listLayer === null) return;
    this.ui.forgetTexts(LIST_AREA);
    for (const id of this.entryIds) {
      this.ui.forgetTexts(`lexicon:entry:${id}`);
      this.ui.setContainer(`lexicon:entry:${id}`, null);
    }
    this.entryIds = [];
    this.ui.setContainer(LIST_AREA, null);
    this.listLayer.destroy();
    this.listLayer = null;
  }

  private buildList(): void {
    this.destroyList();
    const layer = this.add.container(0, 0);
    this.listLayer = layer;
    const top = this.top;
    this.ui.setContainer(LIST_AREA, {
      x: 0,
      y: top + HEADER_HEIGHT,
      width: GAME_WIDTH,
      height: GAME_HEIGHT - top - HEADER_HEIGHT,
    });
    this.page = clampPage(this.page, this.pages.pages);

    if (this.pages.total === 0) {
      this.ui
        .addText(layer, GAME_WIDTH / 2, top + 330, t('lexicon.empty'), LIST_AREA, {
          align: 'center',
          wordWrap: { width: 560, useAdvancedWrap: true },
        })
        .setOrigin(0.5, 0);
      return;
    }

    const entries = this.pages.pages[this.page] ?? [];
    entries.forEach((entry, index) => {
      const card = getCard(entry.id);
      if (card === undefined) return;
      const id = `lexicon:entry:${entry.id}`;
      const y = top + LIST_TOP + index * (ROW_HEIGHT + ROW_GAP);
      const row = this.add.container(GAME_WIDTH / 2, y + ROW_HEIGHT / 2);
      const bg = this.add.graphics();
      bg.fillStyle(COLORS.card, 1);
      bg.fillRoundedRect(-ROW_WIDTH / 2, -ROW_HEIGHT / 2, ROW_WIDTH, ROW_HEIGHT, 24);
      bg.lineStyle(3, COLORS.cardMutedBorder, 1);
      bg.strokeRoundedRect(-ROW_WIDTH / 2, -ROW_HEIGHT / 2, ROW_WIDTH, ROW_HEIGHT, 24);
      row.add(bg);
      const title = this.ui
        .addText(row, -ROW_WIDTH / 2 + 24, -ROW_HEIGHT / 2 + 8, t(card.titleKey), id, {
          fontSize: '36px',
          fontStyle: 'bold',
          wordWrap: { width: ROW_WIDTH - 48, useAdvancedWrap: true },
        })
        .setOrigin(0, 0);
      this.ui
        .addText(row, -ROW_WIDTH / 2 + 24, -ROW_HEIGHT / 2 + 8 + title.height, t(`topics.${card.topic}`), id, {
          color: COLORS.textMuted,
        })
        .setOrigin(0, 0);
      layer.add(row);
      this.ui.setContainer(id, { x: GAME_WIDTH / 2 - ROW_WIDTH / 2, y, width: ROW_WIDTH, height: ROW_HEIGHT });
      this.entryIds.push(entry.id);
      makeTappable(this.ui, row, {
        id,
        width: ROW_WIDTH,
        height: ROW_HEIGHT,
        lock: navigationLock(this.context.navigation),
        onTap: () =>
          this.context.navigation.open(
            { view: 'card', characterId: this.characterId, cardId: entry.id },
            SWITCH_DELAY_MS,
          ),
      });
    });

    if (this.pages.pages.length > 1) this.buildPager(layer);
  }

  private buildPager(layer: Phaser.GameObjects.Container): void {
    const total = this.pages.pages.length;
    const addButton = (id: string, label: string, x: number, enabled: boolean, delta: number): void => {
      const button = this.add.container(x, NAV_Y);
      const bg = this.add.graphics();
      bg.fillStyle(enabled ? COLORS.primary : COLORS.locked, 1);
      bg.fillRoundedRect(-NAV_BUTTON_WIDTH / 2, -NAV_BUTTON_HEIGHT / 2, NAV_BUTTON_WIDTH, NAV_BUTTON_HEIGHT, NAV_BUTTON_HEIGHT / 2);
      button.add(bg);
      this.ui.addText(button, 0, 0, label, LIST_AREA, { fontStyle: 'bold', color: COLORS.whiteText }).setOrigin(0.5);
      layer.add(button);
      if (!enabled) return;
      makeTappable(this.ui, button, {
        id,
        width: NAV_BUTTON_WIDTH,
        height: NAV_BUTTON_HEIGHT,
        onTap: () => {
          this.page = clampPage(this.page + delta, this.pages.pages);
          this.buildList();
          this.publish();
        },
      });
    };
    addButton('lexicon:prev', t('lexicon.prev'), 40 + NAV_BUTTON_WIDTH / 2, this.page > 0, -1);
    addButton('lexicon:next', t('lexicon.next'), GAME_WIDTH - 40 - NAV_BUTTON_WIDTH / 2, this.page < total - 1, 1);
    this.ui
      .addText(layer, GAME_WIDTH / 2, PAGE_TEXT_Y, t('lexicon.page', { page: this.page + 1, pages: total }), LIST_AREA, {
        align: 'center',
      })
      .setOrigin(0.5);
  }

  private publish(): void {
    if (!this.built) return;
    const cardId = this.openCardId;
    const card = cardId === null ? undefined : getCard(cardId);
    this.ui.publish({
      lexicon: {
        total: this.pages.total,
        page: this.pages.pages.length === 0 ? 0 : this.page + 1,
        pages: this.pages.pages.length,
        entries: [...this.entryIds],
      },
      card:
        card === undefined
          ? null
          : { id: card.id, isNew: false, of: 1, index: 1, title: t(card.titleKey), source: card.source.title },
    });
    publishTestState({ save: this.context.session.state });
  }
}
