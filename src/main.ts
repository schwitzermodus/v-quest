import Phaser from 'phaser';
import { EFFECTS, LOOPS, type AudioPlaybackStatus } from './audio/audioService';
import { useAudio } from './audio/current';
import { PhaserAudioBackend } from './audio/phaserBackend';
import { AudioUnlocker } from './audio/unlock';
import { GAME_HEIGHT, GAME_WIDTH } from './config';
import { getCard, getCharacterData, getLevel, getPathStationIds } from './content';
import { isUnlocked } from './core';
import { getMinigame } from './minigames/registry';
import { LexiconScene } from './scenes/LexiconScene';
import { PathScene } from './scenes/PathScene';
import { PlayScene } from './scenes/PlayScene';
import type { GameContext } from './scenes/context';
import { StartScene } from './scenes/StartScene';
import { audio, previewMode, session } from './session';
import { publishTestState } from './testHook';
import { audioDiagnoseText, isAudioDiagnose, mountAudioDiagnose } from './ui/audioDiagnose';
import { audioToggleLabel } from './ui/audioToggle';
import { browserFontEnvironment, fontReports, fontsReady, loadFonts } from './ui/fonts';
import { initMotion, prefersReducedMotion } from './ui/motion';
import { Navigation } from './ui/navigation';

const navigation = new Navigation(window.history, {
  setTimeout: (callback, ms) => window.setTimeout(callback, ms),
  clearTimeout: (handle) => window.clearTimeout(handle as number),
});
const context: GameContext = { navigation, session, preview: previewMode };

// Spielstand ist mit dem Import der Session geladen, bevor Phaser startet
publishTestState({ save: session.state, preview: previewMode, nav: navigation.status });
navigation.onChange((status) => publishTestState({ nav: status }));

// Ton: erst ab der ersten Eingabe (Browser-Regel). Test-Hook und Ton-Diagnose folgen jeder Änderung,
// sowohl des gewünschten Zustands (Dienst) als auch des echten am Gerät (Backend, Audio-Kontext).
useAudio(audio);
let audioBackend: PhaserAudioBackend | null = null;
const noPlayback: AudioPlaybackStatus = {
  contextState: 'none',
  loopPlaying: false,
  format: null,
  soundsLoaded: 0,
  soundsTotal: EFFECTS.length + LOOPS.length,
};
const showDiagnose = isAudioDiagnose(window.location.search) ? mountAudioDiagnose(document) : null;
const publishAudio = (): void => {
  const playback = audioBackend?.status() ?? noPlayback;
  const snapshot = audio.snapshot();
  publishTestState({ audio: { ...snapshot, ...playback, label: audioToggleLabel(audio.muted) } });
  showDiagnose?.(audioDiagnoseText(playback, audio.muted ? null : snapshot.loop));
};
publishAudio();
audio.onChange(publishAudio);
window.addEventListener('pointerdown', () => audio.unlock(), { capture: true, once: true });

// Bewegung reduzieren folgt der Einstellung des Geräts; Schriften laden vor dem ersten Bild
initMotion();
const publishAppStyle = (): void =>
  publishTestState({
    style: {
      fontsReady: fontsReady(),
      fonts: fontReports(),
      reducedMotion: prefersReducedMotion(),
      background: null,
      panels: [],
      pulse: null,
      idle: [],
      stars: [],
      lockedShakes: 0,
      stamped: 0,
      shakes: 0,
      cheers: 0,
      wobbles: 0,
    },
  });
void loadFonts(browserFontEnvironment(), import.meta.env.BASE_URL).then(() => {
  publishAppStyle();
  startGame();
});

/** Startet Phaser; erst nach dem Laden der Schriften (oder dem Rückfall nach 3 s). */
function startGame(): void {
  const startScene = new StartScene(context);
  const pathScene = new PathScene(context);
  const playScene = new PlayScene(context);
  const lexiconScene = new LexiconScene(context);

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    // Durchsichtig: Grundfarbe und Raster liegen als vorberechnetes Bild dahinter (dotBackground.ts)
    transparent: true,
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
    scene: [startScene, pathScene, playScene, lexiconScene],
  });

  // Eigenes Entsperren statt Phasers einmaligem Handler: bei jeder Eingabe neu, solange der Kontext nicht läuft
  const audioContext = game.sound instanceof Phaser.Sound.WebAudioSoundManager ? game.sound.context : null;
  const unlocker =
    audioContext === null
      ? null
      : new AudioUnlocker(audioContext, { target: window, document, warn: (message, cause) => console.warn(`[Ton] ${message}`, cause) });
  audioBackend = new PhaserAudioBackend(game, unlocker);
  audioBackend.onChange(publishAudio);
  audio.setBackend(audioBackend);
  publishAudio();

  const SCENE_KEYS = ['start', 'path', 'play', 'lexicon'] as const;

  /** Zeigt genau eine Szene: alle anderen werden beendet, die gewählte (neu) gestartet. */
  function showScene(key: (typeof SCENE_KEYS)[number], data?: object): void {
    for (const other of SCENE_KEYS) if (other !== key) game.scene.stop(other);
    game.scene.start(key, data);
  }

  navigation.connect({
    isCharacterAvailable: (characterId) => getCharacterData(characterId)?.available === true,
    isStationOpen: (characterId, stationId) =>
      isUnlocked(session.getCharacter(characterId).stars, getPathStationIds(characterId), stationId),
    isPreview: () => previewMode,
    isCardKnown: (cardId) => getCard(cardId) !== undefined,
    hasMinigame: (stationId) => {
      const level = getLevel(stationId);
      return level !== undefined && getMinigame(level.mechanic) !== undefined;
    },
    showStart: () => showScene('start'),
    showPath: (characterId, overlayStationId) => showScene('path', { characterId, overlayStationId }),
    openOverlay: (stationId) => pathScene.showOverlay(stationId),
    closeOverlay: () => pathScene.hideOverlay(),
    showPlay: (characterId, stationId, placeholder) => showScene('play', { characterId, stationId, placeholder }),
    showLexicon: (characterId, cardId) => showScene('lexicon', { characterId, cardId }),
    openCard: (cardId) => lexiconScene.showCard(cardId),
    closeCard: () => lexiconScene.hideCard(),
  });

  // Einziger popstate-Listener: Ziel kommt ausschließlich aus event.state
  window.addEventListener('popstate', (event: PopStateEvent) => navigation.handlePopState(event.state));
  navigation.init();
}
