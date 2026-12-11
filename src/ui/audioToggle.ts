// Ton-Schalter: gleiche Stelle und Größe auf jeder Szene (Maße in config.ts). Beschriftung aus de.json.
import Phaser from 'phaser';
import { currentAudio } from '../audio/current';
import { AUDIO_TOGGLE, COLORS, GAME_WIDTH } from '../config';
import { t } from '../i18n';
import type { SceneUi } from './sceneUi';
import { makeTappable } from './tapTarget';

export const AUDIO_TOGGLE_ID = 'audio:toggle';
const RADIUS = 28;

export function audioToggleLabel(muted: boolean): string {
  return t(muted ? 'audio.off' : 'audio.on');
}

/** Baut den Schalter oben rechts; `top` ist der Versatz durch den Vorschau-Streifen. */
export function addAudioToggle(ui: SceneUi, top: number): Phaser.GameObjects.Container {
  const scene = ui.scene;
  const audio = currentAudio();
  const { width, height, margin, centerY } = AUDIO_TOGGLE;
  const x = GAME_WIDTH - margin - width / 2;
  const y = top + centerY;
  const container = scene.add.container(x, y);
  const bg = scene.add.graphics();
  container.add(bg);
  const text = ui.addText(container, 0, 0, audioToggleLabel(audio.muted), AUDIO_TOGGLE_ID, { fontStyle: 'bold' }).setOrigin(0.5);
  ui.setContainer(AUDIO_TOGGLE_ID, { x: x - width / 2, y: y - height / 2, width, height });

  const refresh = (): void => {
    const muted = audio.muted;
    bg.clear();
    bg.fillStyle(muted ? COLORS.lockedDark : COLORS.primary, 1);
    bg.fillRoundedRect(-width / 2, -height / 2, width, height, RADIUS);
    text.setText(audioToggleLabel(muted));
    text.setColor(COLORS.whiteText);
  };
  refresh();

  makeTappable(ui, container, {
    id: AUDIO_TOGGLE_ID,
    width,
    height,
    silent: true,
    onTap: () => {
      audio.toggleMute();
      refresh();
      ui.publish();
    },
  });
  container.once(Phaser.GameObjects.Events.DESTROY, () => ui.setContainer(AUDIO_TOGGLE_ID, null));
  return container;
}
