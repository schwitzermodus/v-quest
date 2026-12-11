// Minispiel Quiz-Station („Die erste Woche“) in Phaser.
// Hier steht keine Spielregel: Tipps rufen die Regeln (rules.ts), gezeichnet wird nach dem Zustand.
// Kein Zeitdruck; nach der letzten Rückmeldung folgt das Abschluss-Banner, danach genau ein `host.finish`.
import type Phaser from 'phaser';
import { COLORS } from '../../config';
import { getCard, getQuiz, type QuizQuestion } from '../../content';
import { t } from '../../i18n';
import type { Tappable } from '../../ui/tapTarget';
import type { MinigameHost, QuizHookField, Rect } from '../host';
import { addRoundButton, bindAutoPause, drawPill, showEndBanner, showPausePanel } from '../shared/roundUi';
import type { MinigameHandle, MinigameInput, MinigameModule } from '../types';
import {
  canCheck,
  check,
  chooseOption,
  chooseTruth,
  choiceMark,
  correctCount,
  createRound,
  currentCorrect,
  currentOrder,
  currentQuestion,
  leftMark,
  leftOfRight,
  next,
  rightMark,
  start,
  tapLeft,
  tapRight,
  toResult,
  type QuizState,
} from './rules';
import {
  buttonRect,
  CARD_CONTAINER,
  columnRect,
  createField,
  createQuestionCard,
  feedbackRect,
  LAYOUT,
  optionRect,
  truthRect,
  type FieldView,
  type QuestionCard,
} from './quizView';

const CENTER_X = 360;
const START_BUTTON = { width: 400, height: 100 } as const;
const PANEL = { width: 560, height: 380, radius: 32 } as const;
const RESUME_BUTTON = { width: 360, height: 100 } as const;
/** Die Pause-Fläche verdeckt Fragekarte, Felder, Rückmeldung und Knöpfe ganz (kein Lesen in der Pause). */
const PAUSE_COVER = { top: LAYOUT.card.top - 4, bottom: LAYOUT.button.top + LAYOUT.button.height } as const;
const PAUSE_DIM_ALPHA = 1;
/** Banner mittig über den Feldern. */
const BANNER_Y = 600;
/** Deckkraft von „Prüfen“, solange noch nicht alle Paare gebildet sind. */
const LOCKED_CHECK_ALPHA = 0.45;
/** Dauer des Abschluss-Banners, danach das Ergebnis. */
const BANNER_MS = 1000;

const BAR_CONTAINER = 'quiz:bar';
const FEEDBACK_CONTAINER = 'quiz:feedback';
/** „Prüfen“ und „Weiter“ liegen am selben Platz, jede mit eigener Fläche für ihren Text. */
const CHECK_CONTAINER = 'quiz:nav:check';
const NEXT_CONTAINER = 'quiz:nav:next';
const INTRO_CONTAINER = 'quiz:intro';
const PAUSE_CONTAINER = 'quiz:pause';
const BANNER_CONTAINER = 'quiz:banner';

/** Ziel-IDs der Felder (design.md, Entscheidung 6). */
export const optionTargetId = (index: number): string => `quiz:option:${index}`;
export const leftTargetId = (index: number): string => `quiz:left:${index}`;
export const rightTargetId = (index: number): string => `quiz:right:${index}`;
export const TRUE_TARGET = 'quiz:true';
export const FALSE_TARGET = 'quiz:false';
export const CHECK_TARGET = 'quiz:check';
export const NEXT_TARGET = 'quiz:next';
/** Textschlüssel der Richtig/Falsch-Felder. */
const TRUE_KEY = 'quiz.true';
const FALSE_KEY = 'quiz.false';

interface Field {
  readonly view: FieldView;
  /** Art und Platz: Option bzw. linkes Feld (Platz in den Daten), rechtes Feld (Anzeigeplatz) oder Wahrheit. */
  readonly role: { readonly kind: 'option'; readonly dataIndex: number } | { readonly kind: 'truth'; readonly value: boolean } | { readonly kind: 'left'; readonly index: number } | { readonly kind: 'right'; readonly displayIndex: number; readonly dataIndex: number };
}

/** Text der Rückmeldung zur aktuellen Frage nach der Antwort. */
function feedbackOf(state: QuizState): string {
  const question = currentQuestion(state);
  const correct = currentCorrect(state);
  if (question === undefined || correct === null) return '';
  let line: string;
  if (correct) line = t('quiz.feedback.correct');
  else if (question.format === 'multiple-choice') line = t('quiz.feedback.wrongOption', { answer: t(question.optionKeys[question.correctIndex] ?? '') });
  else if (question.format === 'true-false') line = t(question.correct ? 'quiz.feedback.wrongTrue' : 'quiz.feedback.wrongFalse');
  else line = t('quiz.feedback.wrongMatching');
  // Nährstoff-Fragen: Hinweis auf ärztlichen Rat (das Spiel ersetzt keine Ernährungsberatung)
  if (question.cardId !== undefined && getCard(question.cardId)?.topic === 'nutrition') line = `${line} ${t('quiz.feedback.health')}`;
  return line;
}

/** Text eines Feldes nach Marker: Symbol bei richtig/falsch, Paarnummer beim Zuordnen. */
function labelOf(base: string, mark: 'offen' | 'gewählt' | 'richtig' | 'falsch', pairNumber: number | null): string {
  if (mark === 'richtig') return t('quiz.markedRight', { text: base });
  if (mark === 'falsch') return t('quiz.markedWrong', { text: base });
  if (pairNumber !== null) return t('quiz.pairLabel', { number: pairNumber, text: base });
  return base;
}

export const quizMinigame: MinigameModule = {
  mechanic: 'quiz',
  start(host: MinigameHost, input: MinigameInput): MinigameHandle {
    const { scene, ui, area } = host;
    const top = area.y;
    const quiz = getQuiz(input.level.quizId ?? '');
    if (quiz === undefined) throw new Error(`Level ${input.level.id} hat kein Quiz`);
    const count = quiz.questions.length;
    let state: QuizState = createRound(quiz, input.seed);
    let destroyed = false;
    let finished = false;
    let paused = false;
    let fields: Field[] = [];
    let card: QuestionCard | null = null;
    let panel: Phaser.GameObjects.Container | null = null;
    let pauseButton: Tappable | null = null;
    let checkButton: { readonly object: Phaser.GameObjects.Container; readonly tappable: Tappable } | null = null;
    let nextButton: { readonly object: Phaser.GameObjects.Container; readonly tappable: Tappable } | null = null;

    const root = scene.add.container(0, 0);
    const fieldLayer = scene.add.container(0, 0);
    const uiLayer = scene.add.container(0, 0);
    root.add([fieldLayer, uiLayer]);
    const ownContainers = new Set<string>();
    const setContainer = (id: string, rect: Rect | null): void => {
      ui.setContainer(id, rect);
      if (rect === null) ownContainers.delete(id);
      else ownContainers.add(id);
    };

    // --- Einführung ----------------------------------------------------------------------------
    const { intro: INTRO } = LAYOUT;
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
    ui.addText(intro, CENTER_X, top + INTRO.textY, t('quiz.intro', { count }), INTRO_CONTAINER, {
      align: 'center',
      lineSpacing: 6,
      wordWrap: { width: INTRO.textWrap, useAdvancedWrap: false },
    }).setOrigin(0.5, 0);
    addRoundButton(host, intro, {
      id: 'quiz:start',
      x: CENTER_X,
      y: top + INTRO.buttonY,
      ...START_BUTTON,
      label: t('quiz.start'),
      container: INTRO_CONTAINER,
      fill: COLORS.primary,
      onTap: () => onStart(),
    });

    // --- Frage: Kopfleiste, Rückmeldung (erst nach dem Start sichtbar) ---------------------------
    const round = scene.add.container(0, 0).setVisible(false);
    uiLayer.add(round);
    const { bar, questionPill, pauseButton: PAUSE } = LAYOUT;
    drawPill(scene, round, questionPill.left, top + bar.top, questionPill.width, bar.height);
    const barY = top + bar.top + bar.height / 2;
    const questionText = ui
      .addText(round, questionPill.left + questionPill.width / 2, barY, '', BAR_CONTAINER, { fontStyle: 'bold' })
      .setOrigin(0.5);
    const feedback = feedbackRect(top);
    const feedbackText = ui
      .addText(round, CENTER_X, feedback.y + feedback.height / 2, '', FEEDBACK_CONTAINER, {
        fontStyle: 'bold',
        align: 'center',
        wordWrap: { width: LAYOUT.feedback.wrap, useAdvancedWrap: false },
      })
      .setOrigin(0.5);
    const barRect = { x: 0, y: top + bar.top, width: 720, height: bar.height };

    // --- Felder --------------------------------------------------------------------------------
    function destroyFields(): void {
      for (const field of fields) {
        ownContainers.delete(field.view.id);
        field.view.destroy();
      }
      fields = [];
    }

    function buildFields(question: QuizQuestion): Field[] {
      const order = currentOrder(state);
      const make = (id: string, key: string, rect: Rect, onTap: () => void): FieldView => {
        ownContainers.add(id);
        return createField(scene, ui, fieldLayer, { id, key, rect, text: t(key), onTap });
      };
      if (question.format === 'multiple-choice') {
        return order.map((dataIndex, displayIndex) => {
          const key = question.optionKeys[dataIndex] ?? '';
          const view = make(optionTargetId(displayIndex), key, optionRect(top, displayIndex), () => onAnswer(() => chooseOption(state, displayIndex)));
          return { view, role: { kind: 'option', dataIndex } };
        });
      }
      if (question.format === 'true-false') {
        return [true, false].map((value) => {
          const view = make(value ? TRUE_TARGET : FALSE_TARGET, value ? TRUE_KEY : FALSE_KEY, truthRect(top, value), () =>
            onAnswer(() => chooseTruth(state, value)),
          );
          return { view, role: { kind: 'truth', value } };
        });
      }
      const lefts: Field[] = question.pairs.map((pair, index) => ({
        view: make(leftTargetId(index), pair.leftKey, columnRect(top, 'left', index), () => onPair(() => tapLeft(state, index))),
        role: { kind: 'left', index },
      }));
      const rights: Field[] = order.map((dataIndex, displayIndex) => ({
        view: make(rightTargetId(displayIndex), question.pairs[dataIndex]?.rightKey ?? '', columnRect(top, 'right', displayIndex), () =>
          onPair(() => tapRight(state, displayIndex)),
        ),
        role: { kind: 'right', displayIndex, dataIndex },
      }));
      return [...lefts, ...rights];
    }

    /** Nummer des Paares, zu dem ein Feld gehört (1-basiert nach dem linken Feld), oder `null`. */
    function pairNumberOf(field: Field): number | null {
      if (field.role.kind === 'left') return (state.pairs[field.role.index] ?? null) === null ? null : field.role.index + 1;
      if (field.role.kind === 'right') {
        const left = leftOfRight(state, field.role.displayIndex);
        return left === null ? null : left + 1;
      }
      return null;
    }

    function markOfField(field: Field): QuizHookField['mark'] {
      const { role } = field;
      if (role.kind === 'option') return choiceMark(state, role.dataIndex);
      if (role.kind === 'truth') return choiceMark(state, role.value);
      if (role.kind === 'left') return leftMark(state, role.index);
      return state.phase === 'feedback' ? leftMark(state, role.dataIndex) : rightMark(state, role.displayIndex);
    }

    /** Marker, Texte, Lage und Bedienbarkeit nach dem Zustand. */
    function syncView(): void {
      const asking = state.phase === 'asking' && !paused;
      const feedbackShown = state.phase === 'feedback';
      for (const field of fields) {
        const mark = markOfField(field);
        const selected = field.role.kind === 'left' && state.selectedLeft === field.role.index;
        const dimmed = feedbackShown && mark === 'offen';
        const pairNumber = feedbackShown ? null : pairNumberOf(field);
        field.view.show(mark, labelOf(t(field.view.key), mark, pairNumber), { dimmed, selected });
        // Nach dem Prüfen stehen die richtigen Paare nebeneinander (die Felder zeigen die Lösung)
        if (field.role.kind === 'right') {
          const row = feedbackShown ? field.role.dataIndex : field.role.displayIndex;
          field.view.moveTo(columnRect(top, 'right', row));
        }
        field.view.tappable.setEnabled(asking);
      }
      questionText.setText(t('quiz.question', { index: state.index + 1, count }));
      feedbackText.setText(feedbackShown ? feedbackOf(state) : '');
      pauseButton?.setEnabled(asking);
      const matching = currentQuestion(state)?.format === 'matching';
      const checkShown = state.phase === 'asking' && matching;
      checkButton?.object.setVisible(checkShown);
      checkButton?.object.setAlpha(canCheck(state) ? 1 : LOCKED_CHECK_ALPHA);
      checkButton?.tappable.setEnabled(checkShown && !paused && canCheck(state));
      nextButton?.object.setVisible(feedbackShown);
      nextButton?.tappable.setEnabled(feedbackShown && !paused);
      ui.setTextsReported(CHECK_CONTAINER, checkShown && !paused);
      ui.setTextsReported(NEXT_CONTAINER, feedbackShown);
    }

    // --- Test-Hook -----------------------------------------------------------------------------
    function publish(): void {
      if (destroyed) return;
      const fieldsShown = (state.phase === 'asking' || state.phase === 'feedback') && !paused;
      ui.setTextsReported(CARD_CONTAINER, !paused);
      for (const field of fields) ui.setTextsReported(field.view.id, !paused);
      ui.setTextsReported(FEEDBACK_CONTAINER, !paused);
      const question = state.phase === 'intro' ? undefined : currentQuestion(state);
      const hookFields: QuizHookField[] = fieldsShown
        ? fields.map((field) => {
            const left = field.role.kind === 'left' ? (state.pairs[field.role.index] ?? null) : null;
            const display = left === null ? -1 : currentOrder(state).indexOf(left);
            return {
              id: field.view.id,
              key: field.view.key,
              ...field.view.rect,
              mark: markOfField(field),
              pairedWith: display < 0 ? null : rightTargetId(display),
            };
          })
        : [];
      host.publish({
        kind: 'quiz',
        phase: state.phase,
        paused,
        seed: input.seed,
        questionNumber: state.index + 1,
        questionCount: count,
        format: question?.format ?? null,
        promptKey: question?.promptKey ?? null,
        correct: correctCount(state),
        answerCorrect: currentCorrect(state),
        canCheck: canCheck(state) && !paused,
        publishedAt: performance.now(),
        fields: hookFields,
      });
    }

    // --- Abläufe -------------------------------------------------------------------------------
    function showQuestion(): void {
      destroyFields();
      const question = currentQuestion(state);
      if (question === undefined) return;
      card?.setPrompt(t(question.promptKey));
      fields = buildFields(question);
    }

    function onStart(): void {
      if (destroyed || state.phase !== 'intro') return;
      state = start(state);
      intro.destroy();
      setContainer(INTRO_CONTAINER, null);
      round.setVisible(true);
      setContainer(BAR_CONTAINER, barRect);
      setContainer(FEEDBACK_CONTAINER, feedback);
      setContainer(CHECK_CONTAINER, buttonRect(top));
      setContainer(NEXT_CONTAINER, buttonRect(top));
      card = createQuestionCard(scene, ui, top);
      fieldLayer.add(card.root);
      pauseButton = addRoundButton(host, round, {
        id: 'quiz:pause',
        x: PAUSE.left + PAUSE.width / 2,
        y: barY,
        width: PAUSE.width,
        height: PAUSE.height,
        label: t('quiz.pause'),
        container: BAR_CONTAINER,
        fill: COLORS.accentValue,
        onTap: () => onPause(),
      }).tappable;
      const button = buttonRect(top);
      const buttonCenter = { x: CENTER_X, y: button.y + button.height / 2, width: button.width, height: button.height };
      checkButton = addRoundButton(host, round, {
        id: CHECK_TARGET,
        ...buttonCenter,
        label: t('quiz.check'),
        container: CHECK_CONTAINER,
        fill: COLORS.primary,
        onTap: () => onAnswer(() => check(state)),
      });
      nextButton = addRoundButton(host, round, {
        id: NEXT_TARGET,
        ...buttonCenter,
        label: t('quiz.next'),
        container: NEXT_CONTAINER,
        fill: COLORS.primary,
        onTap: () => onNext(),
      });
      showQuestion();
      syncView();
      publish();
    }

    function onAnswer(step: () => { state: QuizState; event: 'answered' | 'none' }): void {
      if (destroyed || paused) return;
      const result = step();
      if (result.event === 'none') return;
      state = result.state;
      ui.outcome(currentCorrect(state) === true ? 'hit' : 'miss');
      syncView();
      publish();
    }

    function onPair(step: () => { state: QuizState; event: 'changed' | 'none' }): void {
      if (destroyed || paused) return;
      const result = step();
      if (result.event === 'none') return;
      state = result.state;
      syncView();
      publish();
    }

    function onNext(): void {
      if (destroyed || paused) return;
      const result = next(state);
      if (result.event === 'none') return;
      state = result.state;
      if (result.event === 'next') showQuestion();
      syncView();
      if (result.event === 'end') onEnd();
      publish();
    }

    function onPause(): void {
      if (destroyed || paused || state.phase !== 'asking') return;
      paused = true;
      syncView();
      panel = showPausePanel(host, uiLayer, {
        rect: { x: 0, y: top + PAUSE_COVER.top, width: 720, height: PAUSE_COVER.bottom - PAUSE_COVER.top },
        dimColor: COLORS.background,
        dimAlpha: PAUSE_DIM_ALPHA,
        panelWidth: PANEL.width,
        panelHeight: PANEL.height,
        panelColor: COLORS.panel,
        panelRadius: PANEL.radius,
        title: t('quiz.pausedTitle'),
        text: t('quiz.pausedText'),
        resumeId: 'quiz:resume',
        resumeLabel: t('quiz.resume'),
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
      if (destroyed || !paused) return;
      paused = false;
      panel?.destroy();
      panel = null;
      setContainer(PAUSE_CONTAINER, null);
      syncView();
      publish();
    }

    function onEnd(): void {
      destroyFields();
      card?.destroy();
      card = null;
      feedbackText.setText('');
      showEndBanner(host, uiLayer, {
        x: CENTER_X,
        y: top + BANNER_Y,
        text: t('quiz.end'),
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

    /** Seite im Hintergrund oder Fenster ohne Fokus: pausiert nur eine offene Frage. */
    function onAutoPause(): void {
      if (state.phase === 'asking' && !paused) onPause();
    }

    const unbindAutoPause = bindAutoPause(scene, onAutoPause);

    publish();

    return {
      destroy() {
        if (destroyed) return;
        destroyed = true;
        unbindAutoPause();
        destroyFields();
        card?.destroy();
        card = null;
        for (const id of [...ownContainers]) ui.setContainer(id, null);
        for (const id of [FEEDBACK_CONTAINER, CHECK_CONTAINER, NEXT_CONTAINER]) ui.setTextsReported(id, true);
        scene.tweens.killTweensOf(root);
        root.destroy();
      },
    };
  },
};
