import { describe, expect, it, vi } from 'vitest';

// Phaser wird ersetzt: nur die Ereignisnamen werden gebraucht
vi.mock('phaser', () => ({
  default: {
    Loader: { Events: { FILE_LOAD_ERROR: 'loaderror' } },
    Sound: { Events: { UNLOCKED: 'unlocked' } },
    Cache: { Events: { ADD: 'add' } },
  },
}));

const { preloadAssets, PhaserAudioBackend } = await import('../../src/audio/phaserBackend');
const { chooseAudioFormat, effectUrls, loopUrls } = await import('../../src/audio/assetManifest');
const { drawCharacter } = await import('../../src/ui/characterArt');

type Handler = (file: { key: string }) => void;

/** Spiel mit Sound-Manager und Audio-Cache; `files` sind die geladenen Schlüssel. */
function fakeGame(files: string[], device: { m4a: boolean; ogg: boolean } = { m4a: false, ogg: true }) {
  const cacheHandlers: Array<() => void> = [];
  const sounds: Array<{ key: string; isPlaying: boolean; stop: () => void; destroy: () => void; play: () => void }> = [];
  const effects: string[] = [];
  const game = {
    device: { audio: device },
    cache: {
      audio: {
        exists: (key: string) => files.includes(key),
        events: { on: (_name: string, handler: () => void) => cacheHandlers.push(handler) },
      },
    },
    sound: {
      locked: true,
      on: vi.fn(),
      play: (key: string) => effects.push(key),
      add: (key: string) => {
        const sound = {
          key,
          isPlaying: false,
          play: () => (sound.isPlaying = true),
          stop: () => (sound.isPlaying = false),
          destroy: vi.fn(),
        };
        sounds.push(sound);
        return sound;
      },
    },
  };
  const addFile = (key: string): void => {
    files.push(key);
    for (const handler of cacheHandlers) handler();
  };
  return { game: game as never, sounds, effects, addFile };
}

/** Entsperr-Helfer mit steuerbarem Zustand. */
function fakeUnlocker(state = 'suspended') {
  const listeners: Array<() => void> = [];
  const unlocker = {
    state,
    get running() {
      return unlocker.state === 'running';
    },
    onChange: (listener: () => void) => listeners.push(listener),
  };
  const setState = (next: string): void => {
    unlocker.state = next;
    for (const listener of listeners) listener();
  };
  return { unlocker: unlocker as never, setState };
}

function fakeLoadScene(existing: { textures?: boolean; audio?: boolean } = {}) {
  const handlers = new Map<string, Handler>();
  const loaded: string[] = [];
  const scene = {
    load: {
      on: (name: string, handler: Handler) => handlers.set(name, handler),
      image: (key: string) => loaded.push(`image:${key}`),
      audio: (key: string) => loaded.push(`audio:${key}`),
    },
    textures: { exists: () => existing.textures === true },
    cache: { audio: { exists: () => existing.audio === true } },
  };
  return { scene: scene as never, handlers, loaded };
}

describe('Assets laden', () => {
  it('meldet einen Ladefehler nur als Warnung, ohne Ausnahme', () => {
    const { scene, handlers, loaded } = fakeLoadScene();
    const warn = vi.fn();
    preloadAssets(scene, warn);
    expect(loaded).toContain('image:char-player');
    expect(loaded).toContain('audio:sfx-hit');
    expect(loaded).toContain('audio:loop-social');
    expect(() => handlers.get('loaderror')?.({ key: 'sfx-hit' })).not.toThrow();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('sfx-hit'));
  });

  it('bietet jeden Sound als m4a und ogg an, m4a zuerst (Safari kann kein Ogg Vorbis)', () => {
    expect(effectUrls('hit').map((url) => url.replace(/^.*assets\//, ''))).toEqual(['audio/hit.m4a', 'audio/hit.ogg']);
    expect(loopUrls('social').map((url) => url.replace(/^.*assets\//, ''))).toEqual(['audio/loop-social.m4a', 'audio/loop-social.ogg']);
  });

  it('wählt das erste abspielbare Format: iPhone m4a, Chromium ohne AAC ogg, sonst keins', () => {
    expect(chooseAudioFormat({ m4a: true, ogg: false })).toBe('m4a');
    expect(chooseAudioFormat({ m4a: true, ogg: true })).toBe('m4a');
    expect(chooseAudioFormat({ m4a: false, ogg: true })).toBe('ogg');
    expect(chooseAudioFormat({ m4a: false, ogg: false })).toBeNull();
  });

  it('lädt schon vorhandene Dateien nicht erneut', () => {
    const { scene, loaded } = fakeLoadScene({ textures: true, audio: true });
    preloadAssets(scene, () => undefined);
    expect(loaded).toEqual([]);
  });

  it('spielt nichts ab, wenn die Sounddatei fehlt (nicht im Cache)', () => {
    const play = vi.fn();
    const add = vi.fn();
    const game = {
      device: { audio: { ogg: true } },
      cache: { audio: { exists: () => false, events: { on: vi.fn() } } },
      sound: { play, add, locked: false, on: vi.fn() },
    };
    const backend = new PhaserAudioBackend(game as never);
    expect(() => {
      backend.playEffect('hit', 0.6);
      backend.startLoop('shopping', 0.3);
      backend.stopLoop();
    }).not.toThrow();
    expect(play).not.toHaveBeenCalled();
    expect(add).not.toHaveBeenCalled();
  });
});

describe('Ton-Wiedergabe wartet auf den laufenden Audio-Kontext', () => {
  it('Effekte vor dem Entsperren entfallen still, danach spielen sie', () => {
    const { game, effects } = fakeGame(['sfx-hit']);
    const { unlocker, setState } = fakeUnlocker();
    const backend = new PhaserAudioBackend(game, unlocker);
    backend.playEffect('hit', 0.6);
    expect(effects).toEqual([]);
    setState('running');
    backend.playEffect('hit', 0.6);
    expect(effects).toEqual(['sfx-hit']);
  });

  it('der Loop startet, sobald der Kontext läuft, unabhängig von Phasers UNLOCKED', () => {
    const { game, sounds } = fakeGame(['loop-shopping']);
    const { unlocker, setState } = fakeUnlocker();
    const backend = new PhaserAudioBackend(game, unlocker);
    const changes = vi.fn();
    backend.onChange(changes);
    backend.startLoop('shopping', 0.3);
    expect(sounds).toEqual([]);
    expect(backend.status().loopPlaying).toBe(false);
    expect(backend.status().contextState).toBe('suspended');

    setState('running');
    expect(sounds.map((sound) => sound.key)).toEqual(['loop-shopping']);
    expect(backend.status()).toMatchObject({ contextState: 'running', loopPlaying: true, format: 'ogg', soundsLoaded: 1, soundsTotal: 7 });
    expect(changes).toHaveBeenCalled();
  });

  it('meldet den Loop als still, solange der Kontext unterbrochen ist, und weiter spielend nach Rückkehr', () => {
    const { game, sounds } = fakeGame(['loop-social']);
    const { unlocker, setState } = fakeUnlocker('running');
    const backend = new PhaserAudioBackend(game, unlocker);
    backend.startLoop('social', 0.3);
    expect(backend.status().loopPlaying).toBe(true);
    setState('interrupted');
    expect(backend.status().loopPlaying).toBe(false);
    setState('running');
    expect(backend.status().loopPlaying).toBe(true);
    // Derselbe Sound läuft weiter, kein zweiter Start
    expect(sounds).toHaveLength(1);
  });

  it('startet einen gewünschten Loop, sobald seine Datei nachgeladen ist; ein beendeter startet nicht', () => {
    const { game, sounds, addFile } = fakeGame([]);
    const { unlocker } = fakeUnlocker('running');
    const backend = new PhaserAudioBackend(game, unlocker);
    backend.startLoop('cooking', 0.3);
    backend.stopLoop();
    addFile('loop-cooking');
    expect(sounds).toEqual([]);
    backend.startLoop('cooking', 0.3);
    expect(sounds.map((sound) => sound.key)).toEqual(['loop-cooking']);
    expect(backend.status().soundsLoaded).toBe(1);
  });

  it('ohne Web Audio gilt Phasers eigenes Entsperren', () => {
    const { game } = fakeGame(['loop-shopping']);
    const backend = new PhaserAudioBackend(game, null);
    expect(backend.status().contextState).toBe('none');
  });
});

describe('Figurengrafik', () => {
  function fakeDrawScene(textureExists: boolean) {
    const added: string[] = [];
    const container = { add: (child: unknown) => child };
    const graphics = { fillStyle: vi.fn(), fillCircle: vi.fn() };
    const image = { width: 80, height: 110, setScale: vi.fn(), setTint: vi.fn() };
    const scene = {
      textures: { exists: () => textureExists },
      add: {
        container: () => {
          added.push('container');
          return container;
        },
        graphics: () => {
          added.push('graphics');
          return graphics;
        },
        image: () => {
          added.push('image');
          return image;
        },
      },
    };
    return { scene: scene as never, added, graphics, image };
  }

  it('fällt bei fehlender Textur auf einen Kreis in der Figurenfarbe zurück', () => {
    const { scene, added, graphics, image } = fakeDrawScene(false);
    const drawn = drawCharacter(scene, null, 'jonas', '#2E86AB', 10, 20, 88);
    expect(drawn.textured).toBe(false);
    // Äußerer Container (ruhig, Tippfläche) und innerer (hüpft) samt Form
    expect(added).toEqual(['container', 'container', 'graphics']);
    expect(graphics.fillStyle).toHaveBeenCalledWith(0x2e86ab, 1);
    expect(graphics.fillCircle).toHaveBeenCalledWith(0, 0, 44);
    expect(image.setTint).not.toHaveBeenCalled();
  });

  it('färbt die Grafik mit der Figurenfarbe aus den Daten ein', () => {
    const { scene, image } = fakeDrawScene(true);
    const drawn = drawCharacter(scene, null, 'mia', '#F2A541', 0, 0, 55);
    expect(drawn.textured).toBe(true);
    expect(image.setTint).toHaveBeenCalledWith(0xf2a541);
    expect(image.setScale).toHaveBeenCalledWith(0.5);
  });

  it('zeigt für eine unbekannte Figur die Form statt einer Grafik', () => {
    const { scene } = fakeDrawScene(true);
    expect(drawCharacter(scene, null, 'unbekannt', '#112233', 0, 0, 50).textured).toBe(false);
  });
});
