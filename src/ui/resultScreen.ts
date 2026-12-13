// Ergebnis-Screen zeichnen (Modell: resultView.ts). Pop-Comic: Sterne stempeln einzeln ein
// (stamp.ts) mit Bildschirmwackeln und Ton, die Figur jubelt oder wippt, „Nochmal“ ist der größte,
// bunteste Knopf. Der Endzustand entspricht dem bisherigen Ergebnis.
import Phaser from 'phaser';
import { currentAudio } from '../audio/current';
import { AUDIO_TOGGLE_LEFT, COLORS, GAME_HEIGHT, GAME_WIDTH, PALETTE, STYLE } from '../config';
import { currentLanguage, t } from '../i18n';
import type { HookRect } from '../testHook';
import { cheer, drawCharacter, hexColor, wobble, type DrawnCharacter } from './characterArt';
import { prefersReducedMotion } from './motion';
import { formatDelta, type ResultView } from './resultView';
import type { SceneUi } from './sceneUi';
import { stampEnd, stampSchedule } from './stamp';
import { starPoints } from './starShape';
import { addStickerButton } from './stickerButton';
import { drawStickerPanel } from './stickerPanel';
import type { TapLock } from './tapGuard';
import type { Tappable } from './tapTarget';

export const RESULT_CONTAINER = 'result';

const HEADER_HEIGHT = 120;
const TITLE_X = 220;
/** Der Titel endet vor dem Ton-Schalter (12 Abstand). */
const TITLE_WIDTH = AUDIO_TOGGLE_LEFT - TITLE_X - 12;
const STAR_Y = 250;
const STAR_RADIUS = 60;
const STAR_SPACING = 136;
/** Sterne rücken nach rechts, links daneben steht die Figur auf ihrer Plakette. */
const STARS_CENTER_X = 420;
const FIGURE_X = 104;
const FIGURE_SIZE = 96;
/** „Nochmal“ ist größer und bunter als „Weiter“. */
const AGAIN_WIDTH = 340;
const AGAIN_HEIGHT = 112;
const CONTINUE_WIDTH = 256;
const BUTTON_HEIGHT = 100;
const BUTTON_GAP = 24;
const BUTTON_Y = 1130;
const GAP = 16;
const TEXT_WIDTH = 640;
/** Titel poppt nach dem letzten Stern kurz auf. */
const TITLE_POP_SCALE = 1.15;
const TITLE_POP_MS = 220;
/** Zwischen letztem Einschlag und Jubeln. */
const CHEER_DELAY_MS = 120;

export interface ResultScreenOptions {
  readonly ui: SceneUi;
  readonly top: number;
  readonly view: ResultView;
  /** Sperre für „Weiter“ (Navigation) und für „Nochmal“ (einmal je Ergebnis). */
  readonly continueLock: TapLock;
  readonly againLock: TapLock;
  readonly onAgain: () => void;
  readonly onContinue: () => void;
  /** Figur der Station: jubelt bei mindestens einem Stern, wippt sonst freundlich. */
  readonly character?: { readonly id: string; readonly color: string };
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

  // Drei Sternplätze: leere Umrisse sofort, vergebene Sterne stempeln nacheinander ein
  const reduced = prefersReducedMotion();
  const timers: Phaser.Time.TimerEvent[] = [];
  let destroyed = false;
  const slots = Array.from({ length: 3 }, (_, i) => {
    const x = STARS_CENTER_X + (i - 1) * STAR_SPACING;
    const y = top + STAR_Y;
    const empty = scene.add.graphics();
    drawStar(empty, x, y, PALETTE.white, STYLE.shadow);
    layer.add(empty);
    const stamp = scene.add.container(x, y).setVisible(false);
    const filled = scene.add.graphics();
    drawStar(filled, 0, 0, PALETTE.star, STYLE.shadowHighlight);
    stamp.add(filled);
    layer.add(stamp);
    return { stamp, stamped: false };
  });
  ui.setStars(() => slots.map((slot) => ({ filled: slot.stamped, scale: slot.stamp.active ? slot.stamp.scale : 1 })));

  // Figur auf ihrer Plakette links neben den Sternen
  const character = options.character;
  let figure: DrawnCharacter | null = null;
  if (character !== undefined) {
    drawStickerPanel(scene, layer, {
      width: FIGURE_SIZE + 24,
      height: FIGURE_SIZE + 24,
      fill: hexColor(character.color),
      shape: 'circle',
      x: FIGURE_X,
      y: top + STAR_Y,
    });
    figure = drawCharacter(scene, layer, character.id, character.color, FIGURE_X, top + STAR_Y, FIGURE_SIZE);
    // Originalfarben der Grafik heben sich von der farbigen Plakette ab
    for (const child of figure.inner.list) if (child instanceof Phaser.GameObjects.Image) child.setTint(PALETTE.white);
  }
  let titleText: Phaser.GameObjects.Text | null = null;

  const later = (ms: number, callback: () => void): void => {
    timers.push(
      scene.time.delayedCall(ms, () => {
        if (!destroyed) callback();
      }),
    );
  };
  const steps = stampSchedule(view.stars, reduced);
  for (const step of steps) {
    const slot = slots[step.index];
    if (slot === undefined) continue;
    later(step.at, () => {
      slot.stamp.setVisible(true).setScale(step.fromScale).setAlpha(reduced ? 0 : 1);
      scene.tweens.add({
        targets: slot.stamp,
        scale: 1,
        alpha: 1,
        duration: step.duration,
        ease: reduced ? 'Linear' : 'Quad.easeIn',
        onComplete: () => {
          if (destroyed) return;
          // Einschlag: Ton, Bildschirmwackeln (nicht bei reduzierter Bewegung), Meldung
          slot.stamped = true;
          currentAudio().play('star');
          if (step.shake) {
            scene.cameras.main.shake(STYLE.shakeMs, STYLE.shakeIntensity);
            ui.countStyle('shakes');
          }
          ui.countStyle('stamped');
        },
      });
    });
  }
  // Danach jubelt die Figur (oder wippt bei 0 Sternen), zuletzt poppt der Titel
  const end = stampEnd(steps);
  later(end + CHEER_DELAY_MS, () => {
    if (figure !== null) {
      if (view.stars > 0) {
        if (cheer(scene, figure)) ui.countStyle('cheers');
      } else if (wobble(scene, figure)) ui.countStyle('wobbles');
    }
    if (!reduced && titleText !== null && titleText.active) {
      titleText.setScale(TITLE_POP_SCALE);
      scene.tweens.add({ targets: titleText, scale: 1, duration: TITLE_POP_MS, ease: 'Back.easeOut' });
    }
  });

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

  titleText = ui.addText(layer, centerX, y, t(view.titleKey), RESULT_CONTAINER, {
    align: 'center',
    fontSize: '48px',
    color: PALETTE.text,
    wordWrap: { width: TEXT_WIDTH, useAdvancedWrap: true },
  }, 'title');
  titleText.setOrigin(0.5, 0);
  y += titleText.height + GAP;
  if (view.bestNoteKey !== null) {
    centered(t(view.bestNoteKey, { count: view.bestStars }), { color: COLORS.textMuted }, GAP);
  }
  if (view.unlockedTitleKey !== null) {
    centered(t('result.unlocked', { title: t(view.unlockedTitleKey) }), { fontSize: '36px', fontStyle: '900', color: COLORS.accent }, GAP * 2);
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
        { fontStyle: '900', color: row.delta > 0 ? COLORS.primaryText : COLORS.text },
        GAP,
      );
    }
  }

  const buttons: Tappable[] = [];
  const rowLeft = centerX - (AGAIN_WIDTH + BUTTON_GAP + CONTINUE_WIDTH) / 2;
  buttons.push(
    addStickerButton(ui, layer, {
      id: 'result:again',
      x: rowLeft + AGAIN_WIDTH / 2,
      y: BUTTON_Y,
      width: AGAIN_WIDTH,
      height: AGAIN_HEIGHT,
      label: t('result.again'),
      container: RESULT_CONTAINER,
      fill: PALETTE.hint,
      fontSize: 44,
      lock: options.againLock,
      onTap: options.onAgain,
    }).tappable,
    addStickerButton(ui, layer, {
      id: 'result:continue',
      x: rowLeft + AGAIN_WIDTH + BUTTON_GAP + CONTINUE_WIDTH / 2,
      y: BUTTON_Y,
      width: CONTINUE_WIDTH,
      height: BUTTON_HEIGHT,
      label: t('result.continue'),
      container: RESULT_CONTAINER,
      fill: PALETTE.white,
      lock: options.continueLock,
      onTap: options.onContinue,
    }).tappable,
  );

  return {
    buttons,
    destroy() {
      destroyed = true;
      for (const timer of timers) timer.remove(false);
      for (const slot of slots) scene.tweens.killTweensOf(slot.stamp);
      if (titleText !== null) scene.tweens.killTweensOf(titleText);
      if (figure !== null) scene.tweens.killTweensOf(figure.inner);
      ui.setStars(null);
      ui.forgetTexts(RESULT_CONTAINER);
      ui.setContainer(RESULT_CONTAINER, null);
      layer.destroy();
    },
  };
}

/** Stern mit harter Schattenkopie und schwarzer Kontur um (x, y). */
function drawStar(graphics: Phaser.GameObjects.Graphics, x: number, y: number, fill: number, shadow: number): void {
  graphics.fillStyle(PALETTE.ink, 1);
  graphics.fillPoints(starPoints(x + shadow, y + shadow, STAR_RADIUS), true);
  graphics.fillStyle(fill, 1);
  graphics.fillPoints(starPoints(x, y, STAR_RADIUS), true);
  graphics.lineStyle(STYLE.outline, PALETTE.ink, 1);
  graphics.strokePoints(starPoints(x, y, STAR_RADIUS), true);
}
