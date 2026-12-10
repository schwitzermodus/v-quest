// Ergebnis-Screen zeichnen (Modell: resultView.ts). Maße nach design.md, Entscheidung 8.
import Phaser from 'phaser';
import { currentAudio } from '../audio/current';
import { AUDIO_TOGGLE_LEFT, COLORS, GAME_HEIGHT, GAME_WIDTH } from '../config';
import { currentLanguage, t } from '../i18n';
import type { HookRect } from '../testHook';
import { formatDelta, type ResultView } from './resultView';
import type { SceneUi } from './sceneUi';
import { starPoints } from './starShape';
import type { TapLock } from './tapGuard';
import { makeTappable, type Tappable } from './tapTarget';

export const RESULT_CONTAINER = 'result';

const HEADER_HEIGHT = 120;
const TITLE_X = 220;
/** Der Titel endet vor dem Ton-Schalter (12 Abstand). */
const TITLE_WIDTH = AUDIO_TOGGLE_LEFT - TITLE_X - 12;
const STAR_Y = 250;
const STAR_RADIUS = 60;
const STAR_SPACING = 140;
const BUTTON_WIDTH = 300;
const BUTTON_HEIGHT = 100;
const BUTTON_GAP = 24;
const BUTTON_Y = 1130;
const GAP = 16;
/** Abstand der Stern-Töne, der erste kurz nach dem Erscheinen. */
const STAR_SOUND_MS = 300;
const TEXT_WIDTH = 640;

export interface ResultScreenOptions {
  readonly ui: SceneUi;
  readonly top: number;
  readonly view: ResultView;
  /** Sperre für „Weiter“ (Navigation) und für „Nochmal“ (einmal je Ergebnis). */
  readonly continueLock: TapLock;
  readonly againLock: TapLock;
  readonly onAgain: () => void;
  readonly onContinue: () => void;
}

export interface ResultScreen {
  readonly buttons: readonly Tappable[];
  destroy(): void;
}

export function buildResultScreen(options: ResultScreenOptions): ResultScreen {
  const { ui, top, view } = options;
  const scene = ui.scene;
  const layer = scene.add.container(0, 0);
  const centerX = GAME_WIDTH / 2;
  const area: HookRect = { x: 0, y: top + HEADER_HEIGHT, width: GAME_WIDTH, height: GAME_HEIGHT - top - HEADER_HEIGHT };
  ui.setContainer(RESULT_CONTAINER, area);

  // Stationstitel rechts neben der Zurück-Schaltfläche (Fläche „header“ gehört der Szene)
  ui.addText(layer, TITLE_X, top + HEADER_HEIGHT / 2, t(view.stationTitleKey), 'header', {
    fontSize: '32px',
    fontStyle: 'bold',
    wordWrap: { width: TITLE_WIDTH, useAdvancedWrap: true },
  }).setOrigin(0, 0.5);

  // Drei Sternplätze
  const stars = scene.add.graphics();
  layer.add(stars);
  for (let i = 0; i < 3; i++) {
    const points = starPoints(centerX + (i - 1) * STAR_SPACING, top + STAR_Y, STAR_RADIUS);
    stars.fillStyle(i < view.stars ? COLORS.starFilled : COLORS.starEmpty, 1);
    stars.fillPoints(points, true);
    stars.lineStyle(4, COLORS.white, 1);
    stars.strokePoints(points, true);
  }

  // Ein Ton je vergebenem Stern, nacheinander
  for (let i = 0; i < view.stars; i++) scene.time.delayedCall(STAR_SOUND_MS * (i + 1), () => currentAudio().play('star'));

  let y = top + STAR_Y + STAR_RADIUS + 40;
  const centered = (
    content: string,
    style: Phaser.Types.GameObjects.Text.TextStyle,
    gapAfter: number,
  ): Phaser.GameObjects.Text => {
    const text = ui.addText(layer, centerX, y, content, RESULT_CONTAINER, {
      align: 'center',
      wordWrap: { width: TEXT_WIDTH, useAdvancedWrap: true },
      ...style,
    });
    text.setOrigin(0.5, 0);
    y += text.height + gapAfter;
    return text;
  };

  centered(t(view.titleKey), { fontSize: '44px', fontStyle: 'bold' }, GAP);
  if (view.bestNoteKey !== null) {
    centered(t(view.bestNoteKey, { count: view.bestStars }), { color: COLORS.textMuted }, GAP);
  }
  if (view.unlockedTitleKey !== null) {
    centered(t('result.unlocked', { title: t(view.unlockedTitleKey) }), { fontSize: '36px', fontStyle: 'bold', color: COLORS.accent }, GAP * 2);
  }
  if (view.lifeValueRows.length === 0) {
    centered(t('result.noChange'), { color: COLORS.textMuted }, GAP);
  } else {
    for (const row of view.lifeValueRows) {
      centered(
        t('result.valueRow', {
          label: t(`lifeValues.${row.key}`),
          delta: formatDelta(row.delta, currentLanguage()),
          value: row.value,
        }),
        { fontStyle: 'bold', color: row.delta > 0 ? COLORS.primaryText : COLORS.text },
        GAP,
      );
    }
  }

  const buttons: Tappable[] = [];
  const addButton = (id: string, label: string, x: number, fill: number, lock: TapLock, onTap: () => void): void => {
    const button = scene.add.container(x, BUTTON_Y);
    const bg = scene.add.graphics();
    bg.fillStyle(fill, 1);
    bg.fillRoundedRect(-BUTTON_WIDTH / 2, -BUTTON_HEIGHT / 2, BUTTON_WIDTH, BUTTON_HEIGHT, BUTTON_HEIGHT / 2);
    button.add(bg);
    ui.addText(button, 0, 0, label, RESULT_CONTAINER, { fontStyle: 'bold', color: COLORS.whiteText }).setOrigin(0.5);
    layer.add(button);
    buttons.push(makeTappable(ui, button, { id, width: BUTTON_WIDTH, height: BUTTON_HEIGHT, lock, onTap }));
  };
  const offset = (BUTTON_WIDTH + BUTTON_GAP) / 2;
  addButton('result:again', t('result.again'), centerX - offset, COLORS.accentValue, options.againLock, options.onAgain);
  addButton('result:continue', t('result.continue'), centerX + offset, COLORS.primary, options.continueLock, options.onContinue);

  return {
    buttons,
    destroy() {
      ui.forgetTexts(RESULT_CONTAINER);
      ui.setContainer(RESULT_CONTAINER, null);
      layer.destroy();
    },
  };
}
