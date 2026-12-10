import { describe, expect, it, vi } from 'vitest';

// Phaser wird ersetzt: nur die Ereignisnamen werden gebraucht
vi.mock('phaser', () => ({ default: { Loader: { Events: { FILE_LOAD_ERROR: 'loaderror' } }, Sound: { Events: { UNLOCKED: 'unlocked' } } } }));

const { preloadAssets, PhaserAudioBackend } = await import('../../src/audio/phaserBackend');
const { drawCharacter } = await import('../../src/ui/characterArt');

type Handler = (file: { key: string }) => void;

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

  it('lädt schon vorhandene Dateien nicht erneut', () => {
    const { scene, loaded } = fakeLoadScene({ textures: true, audio: true });
    preloadAssets(scene, () => undefined);
    expect(loaded).toEqual([]);
  });

  it('spielt nichts ab, wenn die Sounddatei fehlt (nicht im Cache)', () => {
    const play = vi.fn();
    const add = vi.fn();
    const game = { cache: { audio: { exists: () => false } }, sound: { play, add, locked: false, once: vi.fn() } };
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
    expect(added).toEqual(['container', 'graphics']);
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
