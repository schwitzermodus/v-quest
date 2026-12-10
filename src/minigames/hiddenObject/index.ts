// Minispiel Such- & Wimmelbild („Das Kleingedruckte“) in Phaser.
// Hier steht keine Spielregel: je Bild `advance`, je Tipp `tapIngredient`, Blättern `nextList`;
// gezeichnet wird nach dem Zustand (rules.ts). Das Ergebnis geht nach dem Abschluss-Banner genau
// einmal an `host.finish`.
import Phaser from 'phaser';
import { COLORS } from '../../config';
import { t } from '../../i18n';
import type { Tappable } from '../../ui/tapTarget';
import type { HiddenObjectHookChip, MinigameHost, Rect } from '../host';
import { formatClock } from '../shared/clock';
import { addRoundButton, bindAutoPause, drawPill, showEndBanner, showPausePanel } from '../shared/roundUi';
import type { MinigameHandle, MinigameInput, MinigameModule } from '../types';
import { createLabelView, type LabelView } from './labelView';
import {
  advance,
  chipRect,
  createConfig,
  createRound,
  currentList,
  isLastList,
  LABEL,
  nextList,
  pause,
  remainingSeconds,
  resume,
  start,
  tapIngredient,
  toResult,
  type HiddenObjectEndReason,
  type HiddenObjectState,
} from './rules';

const CENTER_X = 360;
/** Lage der Bereiche relativ zur Oberkante der Spielfläche (design.md, Entscheidung 5). */
const BAR = { top: 10, height: 100 } as const;
const TIME_PILL = { left: 20, width: 230 } as const;
const LIST_PILL = { left: 262, width: 230 } as const;
const PAUSE_BUTTON = { left: 510, width: 190, height: 100 } as const;
const HINT = { top: 845, height: 90, wrap: 680 } as const;
const NEXT_BUTTON = { top: 950, width: 440, height: 100 } as const;
const INTRO = { top: 150, height: 620, titleY: 190, textY: 270, textWrap: 600, buttonY: 640 } as const;
const START_BUTTON = { width: 400, height: 100 } as const;
const PANEL = { width: 560, height: 380, radius: 32 } as const;
const RESUME_BUTTON = { width: 320, height: 100 } as const;
/** Die Pause-Fläche verdeckt Etikett, Hinweis und Blättern-Schaltfläche ganz (kein Lesen in der Pause). */
const PAUSE_COVER = { top: LABEL.top - 10, bottom: NEXT_BUTTON.top + NEXT_BUTTON.height + 10 } as const;
const PAUSE_DIM_ALPHA = 1;

/** Dauer des Abschluss-Banners, danach das Ergebnis. */
const BANNER_MS = 1000;
/** Meldung an den Test-Hook in einer laufenden Liste spätestens nach so viel Spielzeit. */
const PUBLISH_EVERY_MS = 100;

const BAR_CONTAINER = 'hidden:bar';
const HINT_CONTAINER = 'hidden:hint';
const NAV_CONTAINER = 'hidden:nav';
const INTRO_CONTAINER = 'hidden:intro';
const PAUSE_CONTAINER = 'hidden:pause';
const BANNER_CONTAINER = 'hidden:banner';

const END_KEYS: Readonly<Record<HiddenObjectEndReason, string>> = {
  done: 'hiddenObject.endDone',
  time: 'hiddenObject.endTime',
};

export const hiddenObjectMinigame: MinigameModule = {
  mechanic: 'hidden-object',
  start(host: MinigameHost, input: MinigameInput): MinigameHandle {
    const { scene, ui, area } = host;
    const top = area.y;
    const config = createConfig(input.level, input.lifeValues);
    let state: HiddenObjectState = createRound(config, input.seed);
    let destroyed = false;
    let finished = false;
    let lastPublishedMs = -Infinity;

    const root = scene.add.container(0, 0);
    const labelLayer = scene.add.container(0, 0);
    const uiLayer = scene.add.container(0, 0);
    root.add([labelLayer, uiLayer]);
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
      t('hiddenObject.intro', { lists: config.lists.length, time: formatClock(remainingSeconds(state)) }),
      INTRO_CONTAINER,
      { align: 'center', lineSpacing: 6, wordWrap: { width: INTRO.textWrap, useAdvancedWrap: false } },
    ).setOrigin(0.5, 0);
    addRoundButton(host, intro, {
      id: 'hidden:start',
      x: CENTER_X,
      y: top + INTRO.buttonY,
      ...START_BUTTON,
      label: t('hiddenObject.start'),
      container: INTRO_CONTAINER,
      fill: COLORS.primary,
      onTap: () => onStart(),
    });

    // --- Runde: Kopfleiste, Hinweis (erst nach „Los geht’s!“ sichtbar) --------------------------
    const round = scene.add.container(0, 0).setVisible(false);
    uiLayer.add(round);
    drawPill(scene, round, TIME_PILL.left, top + BAR.top, TIME_PILL.width, BAR.height);
    drawPill(scene, round, LIST_PILL.left, top + BAR.top, LIST_PILL.width, BAR.height);
    const timeText = ui
      .addText(round, TIME_PILL.left + TIME_PILL.width / 2, top + BAR.top + BAR.height / 2, '', BAR_CONTAINER, { fontStyle: 'bold' })
      .setOrigin(0.5);
    const listText = ui
      .addText(round, LIST_PILL.left + LIST_PILL.width / 2, top + BAR.top + BAR.height / 2, '', BAR_CONTAINER, { fontStyle: 'bold' })
      .setOrigin(0.5);
    const hintText = ui
      .addText(round, CENTER_X, top + HINT.top + HINT.height / 2, '', HINT_CONTAINER, {
        fontStyle: 'bold',
        align: 'center',
        color: COLORS.text,
        wordWrap: { width: HINT.wrap, useAdvancedWrap: false },
      })
      .setOrigin(0.5);
    let pauseButton: Tappable | null = null;
    let nextButton: { readonly object: Phaser.GameObjects.Container; readonly tappable: Tappable } | null = null;
    let label: LabelView | null = null;
    let panel: Phaser.GameObjects.Container | null = null;

    const barRect = { x: 0, y: top + BAR.top, width: 720, height: BAR.height };
    const hintRect = { x: CENTER_X - HINT.wrap / 2, y: top + HINT.top, width: HINT.wrap, height: HINT.height };
    const navRect = { x: CENTER_X - NEXT_BUTTON.width / 2, y: top + NEXT_BUTTON.top, width: NEXT_BUTTON.width, height: NEXT_BUTTON.height };

    // --- Anzeige nach dem Zustand --------------------------------------------------------------
    const lastShown = { time: '', list: '', hint: '' };
    function ingredientName(id: string): string {
      const ingredient = currentList(state)?.ingredients.find((entry) => entry.id === id);
      return ingredient === undefined ? '' : t(ingredient.nameKey);
    }

    function hintOf(): string {
      const [first] = state.hintIngredientIds;
      switch (state.hint) {
        case 'found':
          return t('hiddenObject.found', { ingredient: ingredientName(first ?? '') });
        case 'notAnimal':
          return t('hiddenObject.notAnimal', { ingredient: ingredientName(first ?? '') });
        case 'missed':
          return t('hiddenObject.missed', {
            ingredients: state.hintIngredientIds.map(ingredientName).join(t('hiddenObject.separator')),
          });
        case null:
          return '';
      }
    }

    function updateTexts(): void {
      const time = t('hiddenObject.time', { time: formatClock(remainingSeconds(state)) });
      const list = t('hiddenObject.list', { index: state.listIndex + 1, count: state.order.length });
      const hint = hintOf();
      if (time !== lastShown.time) timeText.setText(time);
      if (list !== lastShown.list) listText.setText(list);
      if (hint !== lastShown.hint) hintText.setText(hint);
      Object.assign(lastShown, { time, list, hint });
    }

    /** Baut Etikett und Blättern-Schaltfläche der aktuellen Liste neu auf. */
    function showList(): void {
      label?.destroy();
      nextButton?.object.destroy();
      const list = currentList(state);
      if (list === undefined) return;
      label = createLabelView(scene, ui, {
        top,
        title: t(list.nameKey),
        ingredientsLabel: t('hiddenObject.ingredients'),
        chips: list.ingredients.map((ingredient, index) => ({ name: t(ingredient.nameKey), mark: state.marks[index] ?? 'open' })),
        onTap: (index) => onTapChip(index),
      });
      labelLayer.add(label.root);
      nextButton = addRoundButton(host, round, {
        id: 'hidden:next',
        x: CENTER_X,
        y: top + NEXT_BUTTON.top + NEXT_BUTTON.height / 2,
        width: NEXT_BUTTON.width,
        height: NEXT_BUTTON.height,
        label: t(isLastList(state) ? 'hiddenObject.finish' : 'hiddenObject.next'),
        container: NAV_CONTAINER,
        fill: COLORS.primary,
        onTap: () => onNext(),
      });
    }

    /** Markierungen, Bedienbarkeit und Meldung nach dem Zustand. */
    function syncView(): void {
      const running = state.phase === 'running';
      state.marks.forEach((mark, index) => label?.setMark(index, mark));
      label?.setEnabled(running);
      nextButton?.tappable.setEnabled(running);
      nextButton?.object.setAlpha(state.phase === 'reveal' ? 0.5 : 1);
      pauseButton?.setEnabled(running);
    }

    // --- Test-Hook -----------------------------------------------------------------------------
    function publish(): void {
      if (destroyed) return;
      const listShown = state.phase === 'running' || state.phase === 'reveal';
      label?.report(listShown);
      const paused = state.phase === 'paused';
      ui.setTextsReported(HINT_CONTAINER, !paused);
      ui.setTextsReported(NAV_CONTAINER, !paused);
      const list = currentList(state);
      const chips: HiddenObjectHookChip[] = listShown
        ? (list?.ingredients ?? []).map((ingredient, index) => {
            const rect = chipRect(index);
            return {
              index,
              ingredientId: ingredient.id,
              animal: ingredient.animal,
              x: rect.x,
              y: top + rect.y,
              width: rect.width,
              height: rect.height,
              state: state.marks[index] ?? 'open',
            };
          })
        : [];
      lastPublishedMs = state.elapsedMs;
      host.publish({
        kind: 'hidden-object',
        phase: state.phase,
        seed: input.seed,
        elapsedMs: state.elapsedMs,
        durationMs: config.durationMs,
        listIndex: state.listIndex,
        listCount: state.order.length,
        listId: list?.id ?? '',
        found: state.found,
        mistakes: state.mistakes,
        missed: state.missed,
        total: config.total,
        endReason: state.endReason,
        hint: state.hint,
        publishedAt: performance.now(),
        chips,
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
      setContainer(HINT_CONTAINER, hintRect);
      setContainer(NAV_CONTAINER, navRect);
      pauseButton = addRoundButton(host, round, {
        id: 'hidden:pause',
        x: PAUSE_BUTTON.left + PAUSE_BUTTON.width / 2,
        y: top + BAR.top + BAR.height / 2,
        width: PAUSE_BUTTON.width,
        height: PAUSE_BUTTON.height,
        label: t('hiddenObject.pause'),
        container: BAR_CONTAINER,
        fill: COLORS.accentValue,
        onTap: () => onPause(),
      }).tappable;
      showList();
      updateTexts();
      syncView();
      publish();
    }

    function onTapChip(index: number): void {
      if (destroyed) return;
      const result = tapIngredient(state, index);
      if (result.event === 'none') return;
      state = result.state;
      ui.outcome(result.event === 'found' ? 'hit' : 'miss');
      if (result.event === 'notAnimal') label?.wobble(index);
      updateTexts();
      syncView();
      publish();
    }

    function onNext(): void {
      if (destroyed) return;
      const result = nextList(state);
      if (result.event === 'none') return;
      state = result.state;
      if (result.event === 'next') showList();
      updateTexts();
      syncView();
      publish();
      if (result.event === 'end') onEnd();
    }

    function onPause(): void {
      if (destroyed || state.phase !== 'running') return;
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
        title: t('hiddenObject.pausedTitle'),
        text: t('hiddenObject.pausedText'),
        resumeId: 'hidden:resume',
        resumeLabel: t('hiddenObject.resume'),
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
      syncView();
      const reason = state.endReason ?? 'time';
      showEndBanner(host, uiLayer, {
        x: CENTER_X,
        y: top + (LABEL.top + LABEL.bottom) / 2,
        text: t(END_KEYS[reason]),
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
      publish();
    }

    function onUpdate(_time: number, delta: number): void {
      if (destroyed || (state.phase !== 'running' && state.phase !== 'reveal')) return;
      const step = advance(state, delta);
      state = step.state;
      if (step.events.includes('next')) showList();
      updateTexts();
      if (step.events.length > 0) {
        syncView();
        publish();
      } else if (state.phase === 'running' && state.elapsedMs - lastPublishedMs >= PUBLISH_EVERY_MS) {
        publish();
      }
      if (step.events.includes('end')) onEnd();
    }

    /** Seite im Hintergrund oder Fenster ohne Fokus: pausiert nur eine laufende Liste. */
    function onAutoPause(): void {
      if (state.phase === 'running') onPause();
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
        label?.destroy();
        label = null;
        for (const id of [...ownContainers]) ui.setContainer(id, null);
        for (const id of [HINT_CONTAINER, NAV_CONTAINER]) ui.setTextsReported(id, true);
        scene.tweens.killTweensOf(root);
        root.destroy();
      },
    };
  },
};
