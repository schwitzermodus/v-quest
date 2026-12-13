// Ton-Schalter: gleiche Stelle und Größe auf jeder Szene (Maße in config.ts). Beschriftung aus de.json.
import Phaser from 'phaser';
import { currentAudio } from '../audio/current';
import { AUDIO_TOGGLE, GAME_WIDTH, PALETTE } from '../config';
import { t } from '../i18n';
import type { SceneUi } from './sceneUi';
import { addStickerButton } from './stickerButton';
import { displayCase } from './textCase';

export const AUDIO_TOGGLE_ID = 'audio:toggle';
/** Fläche kleiner als die Tippfläche, damit Schatten und Kontur in der Kopfzeile bleiben. */
const PANEL_INSET = 10;
/** Grau für „Ton aus“. */
const MUTED_FILL = 0x8a8499;

export function audioToggleLabel(muted: boolean): string {
  return t(muted ? 'audio.off' : 'audio.on');
}

/** Baut den Schalter oben rechts; `top` ist der Versatz durch den Vorschau-Streifen. */
export function addAudioToggle(ui: SceneUi, top: number): Phaser.GameObjects.Container {
  const audio = currentAudio();
  const { width, height, margin, centerY } = AUDIO_TOGGLE;
  const x = GAME_WIDTH - margin - width / 2;
  const y = top + centerY;
  ui.setContainer(AUDIO_TOGGLE_ID, { x: x - width / 2, y: y - height / 2, width, height });
  const button = addStickerButton(ui, null, {
    id: AUDIO_TOGGLE_ID,
    x,
    y,
    width: width - PANEL_INSET,
    height: height - PANEL_INSET,
    tapWidth: width,
    tapHeight: height,
    label: audioToggleLabel(audio.muted),
    container: AUDIO_TOGGLE_ID,
    fontSize: 32,
    fill: PALETTE.success,
    silent: true,
    onTap: () => {
      audio.toggleMute();
      refresh();
      ui.publish();
    },
  });
  const refresh = (): void => {
    const muted = audio.muted;
    button.panel.setFill(muted ? MUTED_FILL : PALETTE.success);
    button.label.setText(displayCase(audioToggleLabel(muted)));
    button.label.setColor(PALETTE.whiteText);
  };
  refresh();
  const container = button.object;
  container.once(Phaser.GameObjects.Events.DESTROY, () => ui.setContainer(AUDIO_TOGGLE_ID, null));
  return container;
}
