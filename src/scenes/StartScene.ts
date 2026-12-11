import Phaser from 'phaser';
import { currentAudio } from '../audio/current';
import { preloadAssets } from '../audio/phaserBackend';
import { COLORS, GAME_HEIGHT, GAME_WIDTH, SWITCH_DELAY_MS } from '../config';
import { getCharacters, type CharacterData } from '../content';
import { t } from '../i18n';
import { publishTestState, resetSceneTestState } from '../testHook';
import { addAudioToggle } from '../ui/audioToggle';
import { drawCharacter, hexColor } from '../ui/characterArt';
import { Hint } from '../ui/hint';
import { navigationLock } from '../ui/navigation';
import { addPreviewStrip, SceneUi } from '../ui/sceneUi';
import { makeTappable } from '../ui/tapTarget';
import type { GameContext } from './context';

const CARD_WIDTH = 640;
const CARD_GAP = 8;
const CARDS_BOTTOM = 1270;
const CARD_RADIUS = 28;
const AVATAR_RADIUS = 44;
const AVATAR_SIZE = 2 * AVATAR_RADIUS;
/** Textspalte ab Kartenrand + 130, Breite 496 (design.md, Entscheidung 4). */
const COLUMN_OFFSET = 130;
const COLUMN_WIDTH = 496;
const ROW1_HEIGHT = 48;
const BADGE_PADDING_X = 18;
const UNAVAILABLE_ALPHA = 0.55;

/** Stufenwahl: alle fünf Figuren als Karten, Jonas spielbar, die übrigen „Bald verfügbar“. */
export class StartScene extends Phaser.Scene {
  private readonly context: GameContext;
  private ui!: SceneUi;
  private hint!: Hint;
  private characters: Array<{ id: string; available: boolean; badge: string }> = [];

  constructor(context: GameContext) {
    super('start');
    this.context = context;
  }

  /** Figurengrafik und Sounds laden; Ladefehler werden nur gemeldet, das Spiel läuft weiter. */
  preload(): void {
    preloadAssets(this);
  }

  create(): void {
    const { preview, session } = this.context;
    currentAudio().setLoop(null);
    resetSceneTestState({ scene: 'start', preview, save: session.state });
    this.ui = new SceneUi(this);
    this.characters = [];
    const top = addPreviewStrip(this.ui, preview);
    const cx = GAME_WIDTH / 2;

    // Freundliche runde Deko-Kreise im Hintergrund
    this.add.circle(110, top + 120, 120, 0xffd166, 0.4);
    this.add.circle(650, top + 210, 90, 0x8ecae6, 0.4);

    const title = this.ui
      .addText(null, cx, top + 70, t('start.title'), 'screen', {
        fontSize: '80px',
        fontStyle: 'bold',
        color: COLORS.primaryText,
      })
      .setOrigin(0.5);
    const subtitle = this.ui
      .addText(null, cx, Math.max(top + 122, title.y + title.height / 2 + 6), t('start.subtitle'), 'screen', {
        align: 'center',
        wordWrap: { width: CARD_WIDTH, useAdvancedWrap: true },
      })
      .setOrigin(0.5, 0);
    const prompt = this.ui
      .addText(null, cx, 0, t('stageSelect.prompt'), 'screen', {
        fontStyle: 'bold',
        align: 'center',
        wordWrap: { width: CARD_WIDTH, useAdvancedWrap: true },
      })
      .setOrigin(0.5, 0);
    prompt.y = Math.max(top + 228 - prompt.height / 2, subtitle.y + subtitle.height + 10);
    this.ui.setContainer('screen', { x: 0, y: 0, width: GAME_WIDTH, height: GAME_HEIGHT });
    addAudioToggle(this.ui, top);

    const cardsTop = Math.max(top + 262, prompt.y + prompt.height + 12);
    const characters = getCharacters();
    const cardHeight = (CARDS_BOTTOM - cardsTop - (characters.length - 1) * CARD_GAP) / characters.length;
    characters.forEach((character, index) => {
      this.buildCard(character, cardsTop + index * (cardHeight + CARD_GAP) + cardHeight / 2, cardHeight);
    });

    this.hint = new Hint(this.ui, () => this.publish());
    const hideHint = (): void => this.hint.hide();
    this.input.on(Phaser.Input.Events.POINTER_DOWN, hideHint);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.input.off(Phaser.Input.Events.POINTER_DOWN, hideHint));

    this.publish();
  }

  private buildCard(character: CharacterData, centerY: number, height: number): void {
    const id = `character:${character.id}`;
    const color = hexColor(character.color);
    const left = -CARD_WIDTH / 2;
    const card = this.add.container(GAME_WIDTH / 2, centerY);

    const bg = this.add.graphics();
    bg.fillStyle(COLORS.card, 1);
    bg.fillRoundedRect(left, -height / 2, CARD_WIDTH, height, CARD_RADIUS);
    bg.lineStyle(character.available ? 6 : 3, character.available ? color : COLORS.cardMutedBorder, 1);
    bg.strokeRoundedRect(left, -height / 2, CARD_WIDTH, height, CARD_RADIUS);
    card.add(bg);

    const name = t(character.nameKey);
    const avatar = drawCharacter(this, card, character.id, character.color, left + 20 + AVATAR_RADIUS, 0, AVATAR_SIZE);
    if (!avatar.textured) {
      this.ui
        .addText(card, left + 20 + AVATAR_RADIUS, 0, name.charAt(0), id, {
          fontSize: '44px',
          fontStyle: 'bold',
          color: COLORS.whiteText,
        })
        .setOrigin(0.5);
    }

    const columnX = left + COLUMN_OFFSET;
    const columnRight = columnX + COLUMN_WIDTH;
    const nameText = this.ui
      .addText(card, columnX, 0, name, id, { fontSize: '40px', fontStyle: 'bold' })
      .setOrigin(0, 0.5);

    const badgeLabel = t(character.available ? 'stageSelect.play' : 'stageSelect.comingSoon');
    const badgeText = this.ui
      .addText(card, 0, 0, badgeLabel, id, {
        fontStyle: character.available ? 'bold' : 'normal',
        color: character.available ? COLORS.whiteText : COLORS.text,
      })
      .setOrigin(0.5);
    const badgeWidth = badgeText.width + 2 * BADGE_PADDING_X;
    const badge = this.add.graphics();
    badge.fillStyle(character.available ? color : COLORS.starEmpty, 1);
    badge.fillRoundedRect(-badgeWidth / 2, -ROW1_HEIGHT / 2, badgeWidth, ROW1_HEIGHT, ROW1_HEIGHT / 2);
    card.addAt(badge, card.getIndex(badgeText));

    const stage = this.ui.addText(
      card,
      columnX,
      0,
      t('stageSelect.stage', { stage: character.stage, stageName: t(character.stageNameKey) }),
      id,
      { color: COLORS.primaryText },
    );
    const description = this.ui.addText(card, columnX, 0, t(character.descriptionKey), id, {
      color: COLORS.textMuted,
      wordWrap: { width: COLUMN_WIDTH, useAdvancedWrap: true },
    });

    // Inhalt senkrecht zentrieren: Zeile 1 (Name + Plakette), Stufe, Kurzbeschreibung
    const blockHeight = ROW1_HEIGHT + 4 + stage.height + description.height;
    const row1Y = -blockHeight / 2 + ROW1_HEIGHT / 2;
    nameText.y = row1Y;
    badgeText.setPosition(columnRight - badgeWidth / 2, row1Y);
    badge.setPosition(badgeText.x, row1Y);
    stage.y = row1Y + ROW1_HEIGHT / 2 + 4;
    description.y = stage.y + stage.height;

    if (!character.available) card.setAlpha(UNAVAILABLE_ALPHA);
    this.ui.setContainer(id, { x: GAME_WIDTH / 2 + left, y: centerY - height / 2, width: CARD_WIDTH, height });

    const { navigation } = this.context;
    makeTappable(this.ui, card, {
      id,
      width: CARD_WIDTH,
      height,
      peakFactor: 1.04,
      lock: character.available ? navigationLock(navigation) : undefined,
      onTap: () => {
        if (character.available) {
          // Verlaufseintrag synchron im Tipp, sichtbarer Wechsel verzögert
          navigation.open({ view: 'path', characterId: character.id }, SWITCH_DELAY_MS);
        } else {
          this.hint.show(t('stageSelect.comingSoonHint', { name }));
        }
      },
    });
    this.characters.push({ id: character.id, available: character.available, badge: badgeLabel });
  }

  private publish(): void {
    this.ui.publish({ characters: this.characters, hint: this.hint.text });
    publishTestState({ save: this.context.session.state });
  }
}
