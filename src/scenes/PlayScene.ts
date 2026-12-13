import Phaser from 'phaser';
import { currentAudio } from '../audio/current';
import { loopForLevel } from '../audio/loops';
import { COLORS, GAME_HEIGHT, GAME_WIDTH, PALETTE } from '../config';
import { getCard, getCards, getCharacterData, getLevel, getPathStationIds, type LevelData } from '../content';
import { t } from '../i18n';
import { getMinigame } from '../minigames/registry';
import { createPlaceholderMinigame } from '../minigames/placeholder';
import type { ButtonOptions, LabelOptions, MinigameHookState, MinigameHost, Rect } from '../minigames/host';
import type { MinigameHandle, MinigameInput, MinigameModule } from '../minigames/types';
import { nextSeed, readSeed } from '../seed';
import { publishTestState, resetSceneTestState, type VQuestTestState } from '../testHook';
import { addAudioToggle } from '../ui/audioToggle';
import { addDotBackground, setDotBackground } from '../ui/dotBackground';
import { buildKnowledgeCard } from '../ui/knowledgeCardView';
import { navigationLock } from '../ui/navigation';
import { finishMinigame } from '../ui/playFlow';
import { buildResultScreen, type ResultScreen } from '../ui/resultScreen';
import type { ResultView } from '../ui/resultView';
import { addPreviewStrip, SceneUi } from '../ui/sceneUi';
import { addStickerButton } from '../ui/stickerButton';
import { drawStickerPanel } from '../ui/stickerPanel';
import { createTapLock } from '../ui/tapGuard';
import type { Tappable } from '../ui/tapTarget';
import type { GameContext } from './context';

export interface PlaySceneData {
  readonly characterId: string;
  readonly stationId: string;
  /** Platzhalter-Minispiel „Rahmen ausprobieren“, nur in der Vorschau. */
  readonly placeholder?: boolean;
}

type Phase = 'playing' | 'card' | 'result' | 'error';

const HEADER_HEIGHT = 120;
const BACK_WIDTH = 172;
const BACK_HEIGHT = 76;
/** Neue Phasen nehmen Tipps erst nach dieser Zeit an, damit ein Doppeltipp nichts überspringt. */
const PHASE_ARMING_MS = 250;
const ERROR_BUTTON_WIDTH = 400;
const ERROR_BUTTON_HEIGHT = 100;

const LABEL_COLORS = {
  text: COLORS.text,
  muted: COLORS.textMuted,
  white: COLORS.whiteText,
  accent: COLORS.accent,
} as const;

/**
 * Spielrahmen einer Station: startet das Minispiel, prüft und verbucht sein Ergebnis sofort beim
 * Spielende und führt danach durch Wissenskarten und Ergebnis-Screen. Phasen sind Zustand dieser
 * Szene und legen keine Verlaufseinträge an.
 */
export class PlayScene extends Phaser.Scene {
  private readonly context: GameContext;
  private characterId = '';
  private stationId = '';
  private placeholder = false;
  private level: LevelData | undefined;
  private path: readonly string[] = [];
  private module: MinigameModule | undefined;
  private ui!: SceneUi;
  private top = 0;
  private phase: Phase = 'playing';
  private round = 0;
  private finished = false;
  private input_: MinigameInput | null = null;
  private minigameState: MinigameHookState | null = null;
  private handle: MinigameHandle | null = null;
  private gameLayer: Phaser.GameObjects.Container | null = null;
  private phaseView: { destroy(): void } | null = null;
  private resultView: ResultView | null = null;
  private cardIndex = 0;
  private armed: Tappable[] = [];
  private built = false;

  constructor(context: GameContext) {
    super('play');
    this.context = context;
  }

  init(data: PlaySceneData): void {
    this.characterId = data.characterId;
    this.stationId = data.stationId;
    this.placeholder = data.placeholder === true;
    this.level = getLevel(data.stationId);
    this.path = getPathStationIds(data.characterId);
    this.module = undefined;
    this.phase = 'playing';
    this.round = 0;
    this.finished = false;
    this.input_ = null;
    this.minigameState = null;
    this.handle = null;
    this.gameLayer = null;
    this.phaseView = null;
    this.resultView = null;
    this.armed = [];
    this.built = false;
  }

  create(): void {
    const { preview, session } = this.context;
    resetSceneTestState({ scene: 'play', preview, save: session.state });
    this.ui = new SceneUi(this);
    this.top = addPreviewStrip(this.ui, preview);
    // Spielfläche Hellblau mit Raster; Minispiele erben das, ohne davon zu wissen
    addDotBackground(this.ui, PALETTE.sky);
    this.buildBackButton();
    addAudioToggle(this.ui, this.top);
    // Loop des Lebensbereichs: beim Verlassen des Levels endet er sofort
    currentAudio().setLoop(loopForLevel(this.level));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      currentAudio().setLoop(null);
      this.built = false;
      this.handle?.destroy();
      this.handle = null;
    });

    const level = this.level;
    this.module = level === undefined ? undefined : this.placeholder ? createPlaceholderMinigame(level.mechanic) : getMinigame(level.mechanic);
    this.built = true;
    if (level === undefined || this.module === undefined) {
      this.showError();
      return;
    }
    this.startRound();
  }

  private get area(): Rect {
    const y = this.top + HEADER_HEIGHT;
    return { x: 0, y, width: GAME_WIDTH, height: GAME_HEIGHT - y };
  }

  private buildBackButton(): void {
    const centerY = this.top + HEADER_HEIGHT / 2;
    this.ui.setContainer('header', { x: 0, y: this.top, width: GAME_WIDTH, height: HEADER_HEIGHT });
    addStickerButton(this.ui, null, {
      id: 'back',
      x: 20 + 180 / 2,
      y: centerY,
      width: BACK_WIDTH,
      height: BACK_HEIGHT,
      tapWidth: 180,
      tapHeight: 100,
      label: t('path.back'),
      container: 'header',
      fontSize: 32,
      lock: navigationLock(this.context.navigation),
      onTap: () => this.context.navigation.requestBack('play'),
    });
  }

  /** Grundfarbe der Phase: Hellblau im Spiel und auf Wissenskarten, Gelb im Ergebnis. */
  private setBackgroundColor(color: number): void {
    if (!this.built) return;
    setDotBackground(this.ui, color);
  }

  /** (Neu) starten: auch für „Nochmal“, ohne Verlaufseintrag. */
  private startRound(): void {
    const level = this.level;
    const module = this.module;
    if (level === undefined || module === undefined) return;
    this.clearPhase();
    this.teardownGame();
    this.round += 1;
    this.finished = false;
    this.phase = 'playing';
    this.resultView = null;
    this.setBackgroundColor(PALETTE.sky);

    const round = this.round;
    const area = this.area;
    this.gameLayer = this.add.container(0, 0);
    this.ui.setContainer('game', area);
    this.ui.setContainer('placeholder', this.placeholder ? area : null);
    const input: MinigameInput = {
      characterId: this.characterId,
      level,
      lifeValues: Object.freeze({ ...this.context.session.getCharacter(this.characterId).lifeValues }),
      // Je Runde neu: fest mit `seed=<Zahl>` in der Adresse (auch bei „Nochmal“), sonst zufällig
      seed: readSeed(window.location.search) ?? nextSeed(),
    };
    this.input_ = input;
    this.minigameState = null;
    const host: MinigameHost = {
      scene: this,
      ui: this.ui,
      area,
      addLabel: (options) => this.addLabel(options),
      addButton: (options) => this.addButton(options),
      finish: (raw) => this.onFinish(round, raw),
      publish: (state) => {
        if (round !== this.round || this.phase !== 'playing') return;
        this.minigameState = state;
        this.publish();
      },
    };
    this.handle = module.start(host, input);
    this.publish();
  }

  private teardownGame(): void {
    this.handle?.destroy();
    this.handle = null;
    this.minigameState = null;
    this.gameLayer?.destroy();
    this.gameLayer = null;
    this.ui.forgetTexts('game');
    this.ui.forgetTexts('placeholder');
    this.ui.setContainer('game', null);
    this.ui.setContainer('placeholder', null);
  }

  private clearPhase(): void {
    this.phaseView?.destroy();
    this.phaseView = null;
    this.armed = [];
  }

  private addLabel(options: LabelOptions): Rect {
    const layer = this.gameLayer;
    const padX = options.pill === undefined ? 0 : 24;
    const padY = options.pill === undefined ? 0 : 12;
    const text = this.ui.addText(layer, options.x, options.y + padY, options.text, options.container, {
      fontSize: `${options.fontSize ?? 32}px`,
      fontStyle: options.bold === true ? 'bold' : 'normal',
      color: LABEL_COLORS[options.color ?? 'text'],
      align: 'center',
      ...(options.wrapWidth === undefined ? {} : { wordWrap: { width: options.wrapWidth, useAdvancedWrap: true } }),
    });
    text.setOrigin(0.5, 0);
    const width = text.width + 2 * padX;
    const height = text.height + 2 * padY;
    if (options.pill !== undefined && layer !== null) {
      const pill = drawStickerPanel(this, null, {
        width,
        height,
        fill: PALETTE.hint,
        radius: Math.min(30, height / 2),
        shadow: 6,
        outline: 4,
        x: options.x,
        y: options.y + height / 2,
      });
      layer.addAt(pill.object, 0);
    }
    return { x: options.x - width / 2, y: options.y, width, height };
  }

  private addButton(options: ButtonOptions): void {
    const layer = this.gameLayer;
    if (layer === null) return;
    // Antwortfelder bleiben in normaler Schreibung (Nunito), sind aber gedrückte Sticker
    addStickerButton(this.ui, layer, {
      id: options.id,
      x: options.x,
      y: options.y,
      width: options.width,
      height: options.height,
      label: options.label,
      container: options.container,
      fill: options.fill === 'primary' ? PALETTE.success : PALETTE.hint,
      fontSize: 32,
      role: 'body',
      onTap: options.onTap,
    });
  }

  /** Genau einmal je Runde: prüfen und verbuchen, bevor irgendetwas angezeigt wird. */
  private onFinish(round: number, raw: unknown): void {
    const level = this.level;
    if (level === undefined || round !== this.round || this.phase !== 'playing' || this.finished) return;
    this.finished = true;
    const { session } = this.context;
    const outcome = finishMinigame({
      session,
      characterId: this.characterId,
      path: this.path,
      level,
      raw,
      knownCardIds: new Set(getCards().map((card) => card.id)),
      titleKeyOf: (stationId) => getLevel(stationId)?.titleKey,
    });
    publishTestState({ save: session.state });
    // Das Minispiel steht noch im Tipp-Handler; aufgeräumt wird im nächsten Bild
    this.time.delayedCall(0, () => {
      if (!this.built || round !== this.round) return;
      this.teardownGame();
      if (!outcome.ok) {
        this.showError();
        return;
      }
      this.resultView = outcome.view;
      if (outcome.view.cards.length > 0) this.showCard(0);
      else this.showResult();
    });
  }

  private showCard(index: number): void {
    const view = this.resultView;
    if (view === null) return;
    const entry = view.cards[index];
    const card = entry === undefined ? undefined : getCard(entry.id);
    if (entry === undefined || card === undefined) {
      this.showResult();
      return;
    }
    this.clearPhase();
    this.phase = 'card';
    this.cardIndex = index;
    const last = index === view.cards.length - 1;
    const lock = createTapLock();
    const cardView = buildKnowledgeCard({
      ui: this.ui,
      top: this.top,
      card,
      isNew: entry.isNew,
      progress: view.cards.length > 1 ? { index: index + 1, total: view.cards.length } : null,
      buttonKey: last ? 'card.toResult' : 'card.next',
      buttonId: 'card:next',
      lock,
      onTap: () => (last ? this.showResult() : this.showCard(index + 1)),
    });
    this.phaseView = cardView;
    this.arm([cardView.button]);
    this.publish();
  }

  private showResult(): void {
    const view = this.resultView;
    if (view === null) return;
    this.clearPhase();
    this.phase = 'result';
    this.setBackgroundColor(PALETTE.yellow);
    const character = getCharacterData(this.characterId);
    const screen: ResultScreen = buildResultScreen({
      ui: this.ui,
      top: this.top,
      view,
      continueLock: navigationLock(this.context.navigation),
      againLock: createTapLock(),
      onAgain: () => this.startRound(),
      onContinue: () => this.context.navigation.requestBack('play'),
      character: character === undefined ? undefined : { id: character.id, color: character.color },
    });
    this.phaseView = screen;
    this.arm([...screen.buttons]);
    this.publish();
  }

  private showError(): void {
    this.clearPhase();
    this.teardownGame();
    this.phase = 'error';
    const layer = this.add.container(0, 0);
    const area = this.area;
    this.ui.setContainer('error', { x: 0, y: area.y, width: area.width, height: area.height });
    this.ui
      .addText(layer, GAME_WIDTH / 2, area.y + 200, t('play.error'), 'error', {
        align: 'center',
        wordWrap: { width: 580, useAdvancedWrap: true },
      })
      .setOrigin(0.5, 0);
    addStickerButton(this.ui, layer, {
      id: 'error:back',
      x: GAME_WIDTH / 2,
      y: area.y + 520,
      width: ERROR_BUTTON_WIDTH,
      height: ERROR_BUTTON_HEIGHT,
      label: t('play.errorBack'),
      container: 'error',
      fill: PALETTE.success,
      lock: navigationLock(this.context.navigation),
      onTap: () => this.context.navigation.requestBack('play'),
    });
    this.phaseView = {
      destroy: () => {
        this.ui.forgetTexts('error');
        this.ui.setContainer('error', null);
        layer.destroy();
      },
    };
    this.publish();
  }

  /** Neue Schaltflächen nehmen Tipps erst nach kurzer Zeit an (kein Überspringen per Doppeltipp). */
  private arm(buttons: readonly Tappable[]): void {
    this.armed = [...buttons];
    for (const button of buttons) button.setEnabled(false);
    const mine = this.armed;
    this.time.delayedCall(PHASE_ARMING_MS, () => {
      if (this.armed !== mine || !this.built) return;
      for (const button of mine) button.setEnabled(true);
      this.publish();
    });
  }

  private publish(): void {
    if (!this.built) return;
    const view = this.resultView;
    const entry = this.phase === 'card' ? view?.cards[this.cardIndex] : undefined;
    const card = entry === undefined ? undefined : getCard(entry.id);
    const extra: VQuestTestState = {
      play: {
        phase: this.phase,
        stationId: this.stationId,
        placeholder: this.placeholder,
        ...(this.input_ === null
          ? {}
          : { input: { levelId: this.input_.level.id, lifeValues: this.input_.lifeValues } }),
        ...(this.phase === 'card' ? { cardIndex: this.cardIndex } : {}),
        ...(this.phase === 'playing' && this.minigameState !== null ? { minigame: this.minigameState } : {}),
      },
      card:
        entry === undefined || card === undefined || view === null
          ? null
          : {
              id: entry.id,
              isNew: entry.isNew,
              of: view.cards.length,
              index: this.cardIndex + 1,
              title: t(card.titleKey),
              source: card.source.title,
            },
      result:
        this.phase === 'result' && view !== null
          ? {
              stars: view.stars,
              titleKey: view.titleKey,
              lifeValueRows: view.lifeValueRows,
              unlockedStationId: view.unlockedStationId,
              bestKept: view.bestNoteKey !== null,
            }
          : null,
    };
    this.ui.publish(extra);
    publishTestState({ save: this.context.session.state });
  }
}
