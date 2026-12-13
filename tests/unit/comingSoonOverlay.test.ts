import { describe, expect, it, vi } from 'vitest';

// „Kommt bald!“ erscheint mit der echten Registry für keine Station von Jonas mehr; die Ansicht wird
// hier mit einem Testlevel (Station ohne registriertes Minispiel) geprüft.
vi.mock('phaser', () => ({ default: { GameObjects: { Container: class {} } } }));
vi.mock('../../src/ui/tapTarget', () => ({ makeTappable: () => ({ area: { x: 0, y: 0, width: 0, height: 0 }, setEnabled: () => undefined }) }));
import de from '../../locales/de.json';
import { ComingSoonOverlay } from '../../src/ui/comingSoonOverlay';
import type { PathStationView } from '../../src/ui/pathView';
import type { SceneUi } from '../../src/ui/sceneUi';
import type { TapLock } from '../../src/ui/tapGuard';

/** Objekt, dessen Methoden sich selbst liefern (für Ketten wie `setOrigin(…).setY(…)`). */
function chainable(extra: Record<string, unknown> = {}): unknown {
  const target: Record<string, unknown> = { height: 40, width: 100, list: [], ...extra };
  const proxy: unknown = new Proxy(target, {
    get(object, key: string) {
      if (key in object) return object[key];
      if (key === 'then') return undefined;
      return () => proxy;
    },
    set(object, key: string, value) {
      object[key] = value;
      return true;
    },
  });
  return proxy;
}

function fakeUi(): { ui: SceneUi; texts: { text: string; container: string }[] } {
  const texts: { text: string; container: string }[] = [];
  const scene = {
    add: { container: () => chainable(), graphics: () => chainable(), rectangle: () => chainable(), zone: () => chainable() },
    tweens: { add: () => undefined },
  };
  const ui = {
    scene,
    addText: (_parent: unknown, _x: number, _y: number, text: string, container: string) => {
      texts.push({ text, container });
      return chainable();
    },
    setContainer: () => undefined,
    trackPanel: () => undefined,
  } as unknown as SceneUi;
  return { ui, texts };
}

function station(kind: PathStationView['kind']): PathStationView {
  return {
    id: 'test-02',
    number: 5,
    titleKey: 'levels.jonas-05.title',
    mechanic: kind === 'quiz' ? 'quiz' : 'puzzle',
    kind,
    state: 'open',
    stars: 0,
    next: true,
    affectedLifeValues: [],
  };
}

function open(kind: PathStationView['kind']): string[] {
  const { ui, texts } = fakeUi();
  new ComingSoonOverlay(ui, {
    station: station(kind),
    preview: false,
    top: 0,
    lock: {} as TapLock,
    onClose: () => undefined,
    onPreviewResult: () => undefined,
  });
  return texts.filter((entry) => entry.container === 'overlay').map((entry) => entry.text);
}

describe('„Kommt bald!“ für Stationen ohne Minispiel (leere Registry)', () => {
  it('Quiz-Station: Titel, Spielart Quiz und ein Hinweis, der vom Quiz spricht', () => {
    const texts = open('quiz');
    expect(texts).toEqual(expect.arrayContaining([de.comingSoon.title, 'Die erste Woche', de.comingSoon.textQuiz, de.comingSoon.close]));
    expect(texts.some((text) => text.includes(de.mechanics.quiz))).toBe(true);
    expect(texts.some((text) => text.includes('Minispiel'))).toBe(false);
  });

  it('Minispiel-Station: Hinweis spricht vom Minispiel', () => {
    expect(open('minigame')).toContain(de.comingSoon.textMinigame);
  });
});
