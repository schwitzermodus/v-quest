import Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH } from './config';
import { StartScene } from './scenes/StartScene';
import { session } from './session';
import { publishTestState } from './testHook';

// Spielstand ist mit dem Import der Session geladen, bevor Phaser startet
publishTestState({ save: session.state });

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: COLORS.background,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
  },
  input: {
    activePointers: 2,
  },
  banner: false,
  scene: [StartScene],
});
