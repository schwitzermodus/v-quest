// Minispiel Dialog-Duell („Sonntagsessen bei Mias Eltern“) in Phaser.
// Hier steht keine Spielregel: je Bild `tick`, je Tipp `answer`, „Weiter“ ruft `next`; gezeichnet wird
// nach dem Zustand (rules.ts). Das Ergebnis geht nach dem Abschluss-Banner genau einmal an `host.finish`.
import Phaser from 'phaser';
import { COLORS } from '../../config';
import { getCharacterData, getDialogue } from '../../content';
import { t } from '../../i18n';
import { makeTappable, type Tappable } from '../../ui/tapTarget';
import type { DialogueHookAnswer, MinigameHost, Rect } from '../host';
import { formatClock } from '../shared/clock';
import { addRoundButton, bindAutoPause, drawPill, showEndBanner, showPausePanel } from '../shared/roundUi';
import type { MinigameHandle, MinigameInput, MinigameModule } from '../types';
import {
  answer,
  ANSWER_HEIGHT,
  ANSWER_WIDTH,
  answerRect,
  createConfig,
  createRound,
  currentAnswers,
  currentRound,
  markOf,
  next,
  pause,
  remainingSeconds,
  resume,
  roundId,
  start,
  tick,
  toResult,
  type AnswerMark,
  type DialogueState,
} from './rules';
import { CARD, createTableView, type TableView } from './tableView';

/** Figuren am Tisch, von rechts nach links. */
const TABLE_FIGURE_IDS = ['mia', 'tom'] as const;
const CENTER_X = 360;
/** Lage der Bereiche relativ zur Oberkante der Spielfläche (design.md, Entscheidung 4). */
const BAR = { top: 10, height: 100 } as const;
const ROUND_PILL = { left: 20, width: 230 } as const;
const TIME_PILL = { left: 262, width: 230 } as const;
const PAUSE_BUTTON = { left: 510, width: 190, height: 100 } as const;
/** Zeitstreifen unter der Kopfleiste. */
const TIME_STRIP = { left: 20, width: 680, top: 116, height: 8 } as const;
const REACTION = { top: 912, height: 88, wrap: 680 } as const;
const NEXT_BUTTON = { top: 1008, width: 400, height: 100 } as const;
/** Der Titel bricht in zwei Zeilen um, daher beginnt die Regel tiefer als in den anderen Minispielen. */
const INTRO = { top: 150, height: 620, titleY: 190, textY: 310, textWrap: 600, buttonY: 660 } as const;
const START_BUTTON = { width: 400, height: 100 } as const;
const PANEL = { width: 560, height: 380, radius: 32 } as const;
const RESUME_BUTTON = { width: 360, height: 100 } as const;
/** Die Pause-Fläche verdeckt Spruch-Karte, Antworten und Reaktion ganz (kein Lesen in der Pause). */
const PAUSE_COVER = { top: CARD.top - 4, bottom: NEXT_BUTTON.top + NEXT_BUTTON.height } as const;
const PAUSE_DIM_ALPHA = 1;
/** Banner mittig über den Antwortfeldern. */
const BANNER_Y = 655;

/** Antwortfeld: Text mittig, höchstens drei Zeilen. */
const ANSWER_WRAP = 600;
const ANSWER_RADIUS = 24;
const ANSWER_BORDER = 4;
const CHOSEN_BORDER = 8;
const LOCKED_ALPHA = 0.45;

/** Dauer des Abschluss-Banners, danach das Ergebnis. */
const BANNER_MS = 1000;
/** Meldung an den Test-Hook in einer offenen Runde spätestens nach so viel Spielzeit. */
const PUBLISH_EVERY_MS = 100;

const BAR_CONTAINER = 'dialogue:bar';
const REACTION_CONTAINER = 'dialogue:reaction';
const NAV_CONTAINER = 'dialogue:nav';
const INTRO_CONTAINER = 'dialogue:intro';
const PAUSE_CONTAINER = 'dialogue:pause';
const BANNER_CONTAINER = 'dialogue:banner';

/** Ziel-ID und Fläche eines Antwortfeldes. */
export function answerTargetId(index: number): string {
  return `dialogue:answer:${index}`;
}

interface AnswerView {
  readonly root: Phaser.GameObjects.Container;
  readonly bg: Phaser.GameObjects.Graphics;
  readonly tappable: Tappable;
  readonly container: string;
  readonly answerId: string;
  mark: AnswerMark;
}

/** Zeichnet ein Feld; offene Felder sehen bis auf den Text gleich aus. */
function drawAnswer(graphics: Phaser.GameObjects.Graphics, mark: AnswerMark): void {
  graphics.clear();
  graphics.fillStyle(COLORS.card, 1);
  graphics.fillRoundedRect(-ANSWER_WIDTH / 2, -ANSWER_HEIGHT / 2, ANSWER_WIDTH, ANSWER_HEIGHT, ANSWER_RADIUS);
  if (mark === 'chosen') graphics.lineStyle(CHOSEN_BORDER, COLORS.primary, 1);
  else graphics.lineStyle(ANSWER_BORDER, COLORS.cardMutedBorder, 1);
  graphics.strokeRoundedRect(-ANSWER_WIDTH / 2, -ANSWER_HEIGHT / 2, ANSWER_WIDTH, ANSWER_HEIGHT, ANSWER_RADIUS);
}

export const dialogueMinigame: MinigameModule = {
  mechanic: 'dialogue',
  start(host: MinigameHost, input: MinigameInput): MinigameHandle {
    const { scene, ui, area } = host;
    const top = area.y;
    const dialogue = getDialogue(input.level.dialogueId ?? '');
    if (dialogue === undefined) throw new Error(`Level ${input.level.id} hat keinen Dialog`);
    const config = createConfig(dialogue, input.lifeValues);
    let state: DialogueState = createRound(config, input.seed);
    let destroyed = false;
    let finished = false;
    let lastPublishedLeft = Infinity;
    let answers: AnswerView[] = [];
    let table: TableView | null = null;
    let panel: Phaser.GameObjects.Container | null = null;
    let pauseButton: Tappable | null = null;
    let nextButton: { readonly object: Phaser.GameObjects.Container; readonly tappable: Tappable } | null = null;

    const root = scene.add.container(0, 0);
    const tableLayer = scene.add.container(0, 0);
    const uiLayer = scene.add.container(0, 0);
    root.add([tableLayer, uiLayer]);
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
    ui.addText(
      intro,
      CENTER_X,
      top + INTRO.textY,
      t('dialogue.intro', { rounds: config.rounds.length, time: formatClock(remainingSeconds(state)) }),
      INTRO_CONTAINER,
      { align: 'center', lineSpacing: 6, wordWrap: { width: INTRO.textWrap, useAdvancedWrap: false } },
    ).setOrigin(0.5, 0);
    addRoundButton(host, intro, {
      id: 'dialogue:start',
      x: CENTER_X,
      y: top + INTRO.buttonY,
      ...START_BUTTON,
      label: t('dialogue.start'),
      container: INTRO_CONTAINER,
      fill: COLORS.primary,
      onTap: () => onStart(),
    });

    // --- Runde: Kopfleiste, Zeitstreifen, Reaktion (erst nach „Los geht’s!“ sichtbar) ----------
    const round = scene.add.container(0, 0).setVisible(false);
    uiLayer.add(round);
    drawPill(scene, round, ROUND_PILL.left, top + BAR.top, ROUND_PILL.width, BAR.height);
    drawPill(scene, round, TIME_PILL.left, top + BAR.top, TIME_PILL.width, BAR.height);
    const barY = top + BAR.top + BAR.height / 2;
    const roundText = ui.addText(round, ROUND_PILL.left + ROUND_PILL.width / 2, barY, '', BAR_CONTAINER, { fontStyle: 'bold' }).setOrigin(0.5);
    const timeText = ui.addText(round, TIME_PILL.left + TIME_PILL.width / 2, barY, '', BAR_CONTAINER, { fontStyle: 'bold' }).setOrigin(0.5);
    const strip = scene.add.graphics();
    round.add(strip);
    const reactionText = ui
      .addText(round, CENTER_X, top + REACTION.top + REACTION.height / 2, '', REACTION_CONTAINER, {
        fontStyle: 'bold',
        align: 'center',
        wordWrap: { width: REACTION.wrap, useAdvancedWrap: false },
      })
      .setOrigin(0.5);

    const barRect = { x: 0, y: top + BAR.top, width: 720, height: BAR.height };
    const reactionRect = { x: CENTER_X - REACTION.wrap / 2, y: top + REACTION.top, width: REACTION.wrap, height: REACTION.height };
    const navRect = { x: CENTER_X - NEXT_BUTTON.width / 2, y: top + NEXT_BUTTON.top, width: NEXT_BUTTON.width, height: NEXT_BUTTON.height };

    // --- Anzeige nach dem Zustand --------------------------------------------------------------
    const lastShown = { time: '', strip: -1 };
    function drawStrip(): void {
      const share = config.thinkMs <= 0 ? 0 : state.leftMs / config.thinkMs;
      const width = Math.round(TIME_STRIP.width * share);
      if (width === lastShown.strip) return;
      lastShown.strip = width;
      strip.clear();
      strip.fillStyle(COLORS.barTrack, 1);
      strip.fillRect(TIME_STRIP.left, top + TIME_STRIP.top, TIME_STRIP.width, TIME_STRIP.height);
      strip.fillStyle(COLORS.accentValue, 1);
      strip.fillRect(TIME_STRIP.left, top + TIME_STRIP.top, width, TIME_STRIP.height);
    }

    function reactionOf(): string {
      if (state.reaction === 'silence') return t('dialogue.silence');
      if (state.reaction !== 'answer') return '';
      const chosen = currentAnswers(state).find((entry) => entry.id === state.chosenId);
      return chosen?.reactionKey === undefined ? '' : t(chosen.reactionKey);
    }

    function updateTexts(): void {
      roundText.setText(t('dialogue.round', { index: state.roundIndex + 1, count: config.rounds.length }));
      const time = t('dialogue.time', { time: formatClock(remainingSeconds(state)) });
      if (time !== lastShown.time) timeText.setText(time);
      lastShown.time = time;
      drawStrip();
      table?.setMood(state.mood, t('dialogue.mood', { mood: state.mood }));
      reactionText.setText(state.phase === 'reacting' || state.phase === 'done' ? reactionOf() : '');
    }

    function destroyAnswers(): void {
      for (const view of answers) {
        ui.setContainer(view.container, null);
        ownContainers.delete(view.container);
        ui.setTextsReported(view.container, true);
        view.root.destroy();
      }
      answers = [];
    }

    /** Baut Sprecher, Spruch und die drei Felder der aktuellen Runde neu auf. */
    function showRound(): void {
      destroyAnswers();
      const data = currentRound(state);
      if (data === undefined) return;
      table?.setRound(t(data.speakerKey), state.roundIndex, t(data.promptKey));
      answers = currentAnswers(state).map((entry, index) => {
        const rect = answerRect(index);
        const container = answerTargetId(index);
        const viewRoot = scene.add.container(rect.x + rect.width / 2, top + rect.y + rect.height / 2);
        const bg = scene.add.graphics();
        drawAnswer(bg, 'open');
        viewRoot.add(bg);
        ui.addText(viewRoot, 0, 0, t(entry.textKey), container, {
          align: 'center',
          wordWrap: { width: ANSWER_WRAP, useAdvancedWrap: false },
        }).setOrigin(0.5);
        tableLayer.add(viewRoot);
        setContainer(container, { x: rect.x, y: top + rect.y, width: rect.width, height: rect.height });
        const tappable = makeTappable(ui, viewRoot, {
          id: container,
          width: ANSWER_WIDTH,
          height: ANSWER_HEIGHT,
          onTap: () => onAnswer(entry.id),
        });
        return { root: viewRoot, bg, tappable, container, answerId: entry.id, mark: 'open' as AnswerMark };
      });
    }

    /** Markierungen, Bedienbarkeit und Sichtbarkeit nach dem Zustand. */
    function syncView(): void {
      const asking = state.phase === 'asking';
      for (const view of answers) {
        const mark = markOf(state, view.answerId);
        if (mark !== view.mark) {
          view.mark = mark;
          drawAnswer(view.bg, mark);
          view.root.setAlpha(mark === 'locked' ? LOCKED_ALPHA : 1);
        }
        view.tappable.setEnabled(asking);
      }
      pauseButton?.setEnabled(asking);
      const reacting = state.phase === 'reacting';
      nextButton?.object.setVisible(reacting);
      nextButton?.tappable.setEnabled(reacting);
      ui.setTextsReported(NAV_CONTAINER, reacting);
    }

    // --- Test-Hook -----------------------------------------------------------------------------
    function publish(): void {
      if (destroyed) return;
      const paused = state.phase === 'paused';
      const fieldsShown = state.phase === 'asking' || state.phase === 'reacting';
      table?.report(!paused);
      for (const view of answers) ui.setTextsReported(view.container, !paused);
      ui.setTextsReported(REACTION_CONTAINER, !paused);
      const hookAnswers: DialogueHookAnswer[] = fieldsShown
        ? currentAnswers(state).map((entry, index) => {
            const rect = answerRect(index);
            return {
              index,
              answerId: entry.id,
              moodChange: entry.moodChange,
              x: rect.x,
              y: top + rect.y,
              width: rect.width,
              height: rect.height,
              state: markOf(state, entry.id),
            };
          })
        : [];
      lastPublishedLeft = state.leftMs;
      host.publish({
        kind: 'dialogue',
        phase: state.phase,
        seed: input.seed,
        roundNumber: state.roundIndex + 1,
        roundId: roundId(state.roundIndex),
        roundCount: config.rounds.length,
        speakerKey: currentRound(state)?.speakerKey ?? '',
        mood: state.mood,
        startMood: config.startMood,
        leftMs: state.leftMs,
        thinkMs: config.thinkMs,
        slips: state.slips,
        endReason: state.endReason,
        reaction: state.reaction,
        chosenId: state.chosenId,
        publishedAt: performance.now(),
        answers: hookAnswers,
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
      setContainer(REACTION_CONTAINER, reactionRect);
      setContainer(NAV_CONTAINER, navRect);
      // Mia und Tom sitzen mit am Tisch, jede in ihrer Figurenfarbe aus den Daten
      const figures = TABLE_FIGURE_IDS.flatMap((id) => {
        const character = getCharacterData(id);
        return character === undefined ? [] : [{ characterId: id, color: character.color }];
      });
      table = createTableView(scene, ui, { top, figures });
      tableLayer.add(table.root);
      pauseButton = addRoundButton(host, round, {
        id: 'dialogue:pause',
        x: PAUSE_BUTTON.left + PAUSE_BUTTON.width / 2,
        y: barY,
        width: PAUSE_BUTTON.width,
        height: PAUSE_BUTTON.height,
        label: t('dialogue.pause'),
        container: BAR_CONTAINER,
        fill: COLORS.accentValue,
        onTap: () => onPause(),
      }).tappable;
      nextButton = addRoundButton(host, round, {
        id: 'dialogue:next',
        x: CENTER_X,
        y: top + NEXT_BUTTON.top + NEXT_BUTTON.height / 2,
        width: NEXT_BUTTON.width,
        height: NEXT_BUTTON.height,
        label: t('dialogue.next'),
        container: NAV_CONTAINER,
        fill: COLORS.primary,
        onTap: () => onNext(),
      });
      showRound();
      updateTexts();
      syncView();
      publish();
    }

    function onAnswer(id: string): void {
      if (destroyed) return;
      const result = answer(state, id);
      if (result.event === 'none') return;
      state = result.state;
      // Patzer (Stimmung sinkt) klingt nach Fehler, alles andere nach Treffer
      const chosen = currentAnswers(state).find((entry) => entry.id === state.chosenId);
      ui.outcome(chosen !== undefined && chosen.moodChange < 0 ? 'miss' : 'hit');
      updateTexts();
      syncView();
      publish();
    }

    function onNext(): void {
      if (destroyed) return;
      const result = next(state);
      if (result.event === 'none') return;
      state = result.state;
      if (result.event === 'next') showRound();
      updateTexts();
      syncView();
      if (result.event === 'end') onEnd();
      publish();
    }

    function onPause(): void {
      if (destroyed || state.phase !== 'asking') return;
      state = pause(state);
      syncView();
      panel = showPausePanel(host, uiLayer, {
        rect: { x: 0, y: top + PAUSE_COVER.top, width: 720, height: PAUSE_COVER.bottom - PAUSE_COVER.top },
        dimColor: COLORS.background,
        dimAlpha: PAUSE_DIM_ALPHA,
        panelWidth: PANEL.width,
        panelHeight: PANEL.height,
        panelColor: COLORS.panel,
        panelRadius: PANEL.radius,
        title: t('dialogue.pausedTitle'),
        text: t('dialogue.pausedText'),
        resumeId: 'dialogue:resume',
        resumeLabel: t('dialogue.resume'),
        resumeWidth: RESUME_BUTTON.width,
        resumeHeight: RESUME_BUTTON.height,
        resumeFill: COLORS.primary,
        container: PAUSE_CONTAINER,
        setContainer,
        onResume: () => onResume(),
      });
      publish();
    }

    function onResume(): void {
      if (destroyed || state.phase !== 'paused') return;
      state = resume(state);
      panel?.destroy();
      panel = null;
      setContainer(PAUSE_CONTAINER, null);
      syncView();
      publish();
    }

    function onEnd(): void {
      destroyAnswers();
      table?.destroy();
      table = null;
      reactionText.setText('');
      showEndBanner(host, uiLayer, {
        x: CENTER_X,
        y: top + BANNER_Y,
        text: t('dialogue.end'),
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

    function onUpdate(_time: number, delta: number): void {
      if (destroyed || state.phase !== 'asking') return;
      const step = tick(state, delta);
      state = step.state;
      updateTexts();
      if (step.event === 'silence') {
        ui.outcome('miss');
        syncView();
        publish();
      } else if (lastPublishedLeft - state.leftMs >= PUBLISH_EVERY_MS) {
        publish();
      }
    }

    /** Seite im Hintergrund oder Fenster ohne Fokus: pausiert nur eine offene Runde. */
    function onAutoPause(): void {
      if (state.phase === 'asking') onPause();
    }

    scene.events.on(Phaser.Scenes.Events.UPDATE, onUpdate);
    const unbindAutoPause = bindAutoPause(scene, onAutoPause);

    publish();

    return {
      destroy() {
        if (destroyed) return;
        destroyed = true;
        scene.events.off(Phaser.Scenes.Events.UPDATE, onUpdate);
        unbindAutoPause();
        destroyAnswers();
        table?.destroy();
        table = null;
        for (const id of [...ownContainers]) ui.setContainer(id, null);
        for (const id of [REACTION_CONTAINER, NAV_CONTAINER]) ui.setTextsReported(id, true);
        scene.tweens.killTweensOf(root);
        root.destroy();
      },
    };
  },
};

