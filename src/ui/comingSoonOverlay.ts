// „Kommt bald!“-Overlay einer offenen Station, solange es für sie noch kein Minispiel gibt; in der
// Vorschau auch für Stationen mit Minispiel, dann mit Titel „Bereit?“ und „Spiel starten“.
// Halbtransparenter Hintergrund (antippbar, schließt, hüpft nicht) und eine Karte in der Mitte,
// die Tipps selbst abfängt. Im Vorschau-Modus zusätzlich Knöpfe 0 ★ bis 3 ★.
import Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH, PALETTE, STYLE } from '../config';
import { MAX_STARS, type Stars } from '../core';
import { currentLanguage, t } from '../i18n';
import { prefersReducedMotion } from './motion';
import type { PathStationView } from './pathView';
import type { SceneUi } from './sceneUi';
import { addStickerButton } from './stickerButton';
import { StickerPanel } from './stickerPanel';
import type { TapLock } from './tapGuard';
import { makeTappable } from './tapTarget';

export const OVERLAY_CONTAINER = 'overlay';
export const OVERLAY_PREVIEW_CONTAINER = 'overlay:preview';

const CARD_WIDTH = 640;
const TEXT_WIDTH = 580;
const CARD_MAX_HEIGHT = 1100;
/** Freier Hintergrund oberhalb der Karte zum Danebentippen. */
const MIN_FREE_ABOVE = 80;
const PADDING_TOP = 36;
const PADDING_BOTTOM = 32;
const CLOSE_WIDTH = 320;
const CLOSE_HEIGHT = 100;
const PREVIEW_BUTTON_WIDTH = 120;
const PREVIEW_BUTTON_HEIGHT = 100;
const PREVIEW_BUTTON_GAP = 16;
const PLAY_WIDTH = 480;
const PLAY_HEIGHT = 100;
const TRY_FRAME_WIDTH = 480;
const TRY_FRAME_HEIGHT = 100;
const PREVIEW_PADDING = 16;
const BACKDROP_ALPHA = 0.55;
const FADE_MS = 140;

export interface ComingSoonOptions {
  readonly station: PathStationView;
  readonly preview: boolean;
  /** Oberkante des Bereichs unter dem Vorschau-Streifen. */
  readonly top: number;
  readonly lock: TapLock;
  readonly onClose: () => void;
  readonly onPreviewResult: (stars: Stars) => void;
  /** Nur im Vorschau-Modus: startet das Platzhalter-Minispiel (Rahmen ausprobieren). */
  readonly onTryFrame?: () => void;
  /**
   * Nur im Vorschau-Modus für Stationen mit Minispiel: Titel „Bereit?“ und Schaltfläche „Spiel starten“
   * statt des Kommt-bald-Satzes; startet das echte Minispiel.
   */
  readonly onPlay?: () => void;
}

/** Verbindet Lebenswerte in der Sprache von i18next („Budget und Gelassenheit“). */
function joinList(items: readonly string[]): string {
  return new Intl.ListFormat(currentLanguage(), { style: 'long', type: 'conjunction' }).format(items);
}

export class ComingSoonOverlay {
  readonly stationId: string;
  readonly previewButtons: readonly number[];
  private readonly ui: SceneUi;
  private readonly root: Phaser.GameObjects.Container;
  private readonly backdrop: Phaser.GameObjects.Container;
  private closing = false;

  constructor(ui: SceneUi, options: ComingSoonOptions) {
    this.ui = ui;
    const scene = ui.scene;
    const { station, preview, top, lock } = options;
    this.stationId = station.id;
    this.previewButtons = preview ? Array.from({ length: MAX_STARS + 1 }, (_, i) => i) : [];

    this.root = scene.add.container(0, 0).setDepth(800);

    // Hintergrund über die ganze Fläche: schließt beim Tippen, ohne zu hüpfen
    this.backdrop = scene.add.container(GAME_WIDTH / 2, GAME_HEIGHT / 2);
    this.backdrop.add(scene.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, COLORS.backdrop, BACKDROP_ALPHA));
    this.root.add(this.backdrop);
    makeTappable(ui, this.backdrop, {
      id: 'overlay:backdrop',
      width: GAME_WIDTH,
      height: GAME_HEIGHT,
      bounce: false,
      lock,
      onTap: () => {
        if (!this.closing) options.onClose();
      },
    });

    const card = scene.add.container(GAME_WIDTH / 2, 0);
    this.root.add(card);
    // Die Karte fängt Tipps ab, damit ein Tipp auf ihren Text nicht schließt
    const cardShield = scene.add.zone(0, 0, CARD_WIDTH, 10);
    card.add(cardShield);

    const textStyle = { align: 'center', wordWrap: { width: TEXT_WIDTH, useAdvancedWrap: true } } as const;
    let y = PADDING_TOP;
    const stack = (text: Phaser.GameObjects.Text, gapAfter: number): void => {
      text.setOrigin(0.5, 0).setY(y);
      y += text.height + gapAfter;
    };
    stack(
      ui.addText(
        card,
        0,
        0,
        t(options.onPlay === undefined ? 'comingSoon.title' : 'overlay.playTitle'),
        OVERLAY_CONTAINER,
        { ...textStyle, fontSize: '48px', color: PALETTE.text },
        'title',
      ),
      14,
    );
    stack(ui.addText(card, 0, 0, t(station.titleKey), OVERLAY_CONTAINER, { ...textStyle, fontSize: '36px', fontStyle: '900' }), 18);
    stack(
      ui.addText(card, 0, 0, t('comingSoon.mechanic', { mechanic: t(`mechanics.${station.mechanic}`) }), OVERLAY_CONTAINER, textStyle),
      10,
    );
    if (station.affectedLifeValues.length > 0) {
      const values = joinList(station.affectedLifeValues.map((key) => t(`lifeValues.${key}`)));
      stack(ui.addText(card, 0, 0, t('comingSoon.affects', { values }), OVERLAY_CONTAINER, textStyle), 10);
    }
    y += 10;
    if (options.onPlay === undefined) {
      const friendly = station.kind === 'quiz' ? 'comingSoon.textQuiz' : 'comingSoon.textMinigame';
      stack(ui.addText(card, 0, 0, t(friendly), OVERLAY_CONTAINER, { ...textStyle, color: COLORS.textMuted }), 26);
    } else {
      // „Spiel starten“: echtes Minispiel, ersetzt den Overlay-Eintrag im Verlauf
      const onPlay = options.onPlay;
      y += 10;
      addStickerButton(ui, card, {
        id: 'overlay:play',
        x: 0,
        y: y + PLAY_HEIGHT / 2,
        width: PLAY_WIDTH,
        height: PLAY_HEIGHT,
        label: t('overlay.play'),
        container: OVERLAY_CONTAINER,
        fill: PALETTE.success,
        lock,
        onTap: () => {
          if (!this.closing) onPlay();
        },
      });
      y += PLAY_HEIGHT + 24;
    }

    // „Alles klar“
    addStickerButton(ui, card, {
      id: 'overlay:close',
      x: 0,
      y: y + CLOSE_HEIGHT / 2,
      width: CLOSE_WIDTH,
      height: CLOSE_HEIGHT,
      label: t('comingSoon.close'),
      container: OVERLAY_CONTAINER,
      fill: options.onPlay === undefined ? PALETTE.success : PALETTE.white,
      lock,
      onTap: () => {
        if (!this.closing) options.onClose();
      },
    });
    y += CLOSE_HEIGHT;

    let previewRect: { y: number; height: number } | null = null;
    if (preview) {
      y += 24;
      const boxTop = y;
      const innerWidth = TEXT_WIDTH - 2 * PREVIEW_PADDING;
      let by = boxTop + PREVIEW_PADDING;
      const heading = ui
        .addText(card, 0, by, t('preview.heading'), OVERLAY_PREVIEW_CONTAINER, {
          align: 'center',
          fontStyle: '900',
          color: COLORS.accent,
          wordWrap: { width: innerWidth, useAdvancedWrap: true },
        })
        .setOrigin(0.5, 0);
      by += heading.height + 12;
      const rowWidth = this.previewButtons.length * PREVIEW_BUTTON_WIDTH + (this.previewButtons.length - 1) * PREVIEW_BUTTON_GAP;
      this.previewButtons.forEach((stars, index) => {
        const bx = -rowWidth / 2 + index * (PREVIEW_BUTTON_WIDTH + PREVIEW_BUTTON_GAP) + PREVIEW_BUTTON_WIDTH / 2;
        addStickerButton(ui, card, {
          id: `preview:${stars}`,
          x: bx,
          y: by + PREVIEW_BUTTON_HEIGHT / 2,
          width: PREVIEW_BUTTON_WIDTH - STYLE.shadow,
          height: PREVIEW_BUTTON_HEIGHT - STYLE.shadow,
          tapWidth: PREVIEW_BUTTON_WIDTH,
          tapHeight: PREVIEW_BUTTON_HEIGHT,
          label: t('preview.stars', { count: stars }),
          container: OVERLAY_PREVIEW_CONTAINER,
          fill: PALETTE.hint,
          fontSize: 32,
          role: 'body',
          lock,
          onTap: () => {
            if (!this.closing) options.onPreviewResult(stars as Stars);
          },
        });
      });
      by += PREVIEW_BUTTON_HEIGHT + 12;
      if (options.onTryFrame !== undefined) {
        const onTryFrame = options.onTryFrame;
        addStickerButton(ui, card, {
          id: 'placeholder:try',
          x: 0,
          y: by + TRY_FRAME_HEIGHT / 2,
          width: TRY_FRAME_WIDTH - STYLE.shadow,
          height: TRY_FRAME_HEIGHT - STYLE.shadow,
          tapWidth: TRY_FRAME_WIDTH,
          tapHeight: TRY_FRAME_HEIGHT,
          label: t('overlay.tryFrame'),
          container: OVERLAY_PREVIEW_CONTAINER,
          fill: PALETTE.success,
          fontSize: 32,
          lock,
          onTap: () => {
            if (!this.closing) onTryFrame();
          },
        });
        by += TRY_FRAME_HEIGHT + 12;
      }
      const note = ui
        .addText(card, 0, by, t('preview.note'), OVERLAY_PREVIEW_CONTAINER, {
          align: 'center',
          color: COLORS.textMuted,
          wordWrap: { width: innerWidth, useAdvancedWrap: true },
        })
        .setOrigin(0.5, 0);
      by += note.height + PREVIEW_PADDING;
      previewRect = { y: boxTop, height: by - boxTop };
      y = by;
    }
    y += PADDING_BOTTOM;

    const cardHeight = Math.min(CARD_MAX_HEIGHT, y);
    const available = GAME_HEIGHT - top;
    const cardTop = Math.max(top + MIN_FREE_ABOVE, top + (available - cardHeight) / 2);
    card.y = cardTop;

    // Sticker-Fläche mit Kontur und hartem Schatten; der Schatten ragt nach rechts unten heraus
    const cardPanel = new StickerPanel(scene, {
      width: CARD_WIDTH,
      height: cardHeight,
      fill: PALETTE.white,
      radius: STYLE.radiusLarge,
      x: 0,
      y: cardHeight / 2,
    });
    card.addAt(cardPanel.object, 0);
    ui.trackPanel(OVERLAY_CONTAINER, cardPanel);
    if (previewRect !== null) {
      const box = scene.add.graphics();
      box.lineStyle(4, COLORS.accentValue, 1);
      box.strokeRoundedRect(-TEXT_WIDTH / 2, previewRect.y, TEXT_WIDTH, previewRect.height, 20);
      card.addAt(box, 1);
      ui.setContainer(OVERLAY_PREVIEW_CONTAINER, {
        x: GAME_WIDTH / 2 - TEXT_WIDTH / 2,
        y: cardTop + previewRect.y,
        width: TEXT_WIDTH,
        height: previewRect.height,
      });
    }
    cardShield.setSize(CARD_WIDTH, cardHeight).setPosition(0, cardHeight / 2).setInteractive();
    ui.setContainer(OVERLAY_CONTAINER, { x: GAME_WIDTH / 2 - CARD_WIDTH / 2, y: cardTop, width: CARD_WIDTH, height: cardHeight });

    // Einblenden: Hintergrund dimmt, die Karte poppt von 0,9 auf 1 (reduzierte Bewegung: nur Einblenden)
    this.backdrop.setAlpha(0);
    scene.tweens.add({ targets: this.backdrop, alpha: 1, duration: FADE_MS });
    if (prefersReducedMotion()) {
      card.setAlpha(0);
      scene.tweens.add({ targets: card, alpha: 1, duration: STYLE.reducedFadeMs });
    } else {
      card.setAlpha(0).setScale(STYLE.popFromScale);
      scene.tweens.add({ targets: card, alpha: 1, scale: 1, duration: STYLE.popMs, ease: 'Back.easeOut' });
    }
  }

  /**
   * Schließt sofort für Zustand und Test-Hook; die Elemente blenden kurz aus. Bis dahin fängt der
   * Hintergrund weitere Tipps ab, damit ein schneller zweiter Tipp nicht auf dem Pfad landet.
   */
  close(onGone: () => void): void {
    if (this.closing) return;
    this.closing = true;
    const scene = this.ui.scene;
    this.ui.forgetTexts(OVERLAY_CONTAINER);
    this.ui.forgetTexts(OVERLAY_PREVIEW_CONTAINER);
    this.ui.setContainer(OVERLAY_CONTAINER, null);
    this.ui.setContainer(OVERLAY_PREVIEW_CONTAINER, null);
    disableDeep(this.root, this.backdrop);
    scene.tweens.add({
      targets: this.root,
      alpha: 0,
      duration: FADE_MS,
      onComplete: () => {
        this.root.destroy();
        onGone();
      },
    });
  }

  /** Bei Szenenende ohne Ausblenden. */
  destroy(): void {
    this.closing = true;
    this.root.destroy();
  }
}

/** Deaktiviert alle antippbaren Elemente außer `keep` (der Hintergrund bleibt Schutzschild). */
function disableDeep(container: Phaser.GameObjects.Container, keep: Phaser.GameObjects.GameObject): void {
  for (const child of container.list) {
    if (child === keep) continue;
    if (child.input !== null && child.input !== undefined) child.disableInteractive();
    if (child instanceof Phaser.GameObjects.Container) disableDeep(child, keep);
  }
}
