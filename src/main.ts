import Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH } from './config';
import { getCharacterData, getPathStationIds } from './content';
import { isUnlocked } from './core';
import { PathScene } from './scenes/PathScene';
import type { GameContext } from './scenes/context';
import { StartScene } from './scenes/StartScene';
import { previewMode, session } from './session';
import { publishTestState } from './testHook';
import { Navigation } from './ui/navigation';

const navigation = new Navigation(window.history, {
  setTimeout: (callback, ms) => window.setTimeout(callback, ms),
  clearTimeout: (handle) => window.clearTimeout(handle as number),
});
const context: GameContext = { navigation, session, preview: previewMode };

// Spielstand ist mit dem Import der Session geladen, bevor Phaser startet
publishTestState({ save: session.state, preview: previewMode, nav: navigation.status });
navigation.onChange((status) => publishTestState({ nav: status }));

const startScene = new StartScene(context);
const pathScene = new PathScene(context);

const game = new Phaser.Game({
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
  // Spielzeit folgt der echten Zeit: Hinweise, Hüpfen und Wechsel halten ihre Dauer auch bei
  // ruckelnden Bildern oder ohne Fokus ein (Phaser glättet sonst und bremst die Spielzeit).
  fps: { smoothStep: false },
  banner: false,
  scene: [startScene, pathScene],
});

navigation.connect({
  isCharacterAvailable: (characterId) => getCharacterData(characterId)?.available === true,
  isStationOpen: (characterId, stationId) =>
    isUnlocked(session.getCharacter(characterId).stars, getPathStationIds(characterId), stationId),
  showStart: () => {
    game.scene.stop('path');
    game.scene.start('start');
  },
  showPath: (characterId, overlayStationId) => {
    game.scene.stop('start');
    game.scene.start('path', { characterId, overlayStationId });
  },
  openOverlay: (stationId) => pathScene.showOverlay(stationId),
  closeOverlay: () => pathScene.hideOverlay(),
});

// Einziger popstate-Listener: Ziel kommt ausschließlich aus event.state
window.addEventListener('popstate', (event: PopStateEvent) => navigation.handlePopState(event.state));
navigation.init();
