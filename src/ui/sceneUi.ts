// Sammelt je Szene Texte, Flächen, Tippflächen und Rückmeldungen und meldet sie als Kopie an den
// Test-Hook. Positionen werden in Ruhelage berechnet (ohne die Größe eines gerade hüpfenden
// Elements), damit Layout-Prüfungen nicht vom Zeitpunkt abhängen.
import Phaser from 'phaser';
import { currentAudio } from '../audio/current';
import { COLORS, FONT_FAMILY, GAME_WIDTH, MIN_FONT_SIZE, PREVIEW_STRIP_HEIGHT } from '../config';
import { t } from '../i18n';
import {
  publishTestState,
  type HookFeedback,
  type HookRect,
  type HookTarget,
  type HookTextInfo,
  type VQuestTestState,
} from '../testHook';
import type { TapArea } from './tapGuard';

/** Linke obere Ecke eines Objekts in Spielpixeln, ohne Skalierung der Eltern-Container. */
export function restPosition(obj: Phaser.GameObjects.Components.Transform & { parentContainer: Phaser.GameObjects.Container | null }): {
  x: number;
  y: number;
} {
  let x = obj.x;
  let y = obj.y;
  let parent = obj.parentContainer;
  while (parent !== null) {
    x += parent.x;
    y += parent.y;
    parent = parent.parentContainer;
  }
  return { x, y };
}

function textRect(text: Phaser.GameObjects.Text): HookRect {
  const pos = restPosition(text);
  return {
    x: pos.x - text.displayOriginX,
    y: pos.y - text.displayOriginY,
    width: text.width,
    height: text.height,
  };
}

function fontSizeOf(text: Phaser.GameObjects.Text): number {
  const size = text.style.fontSize;
  return typeof size === 'number' ? size : Number.parseFloat(size);
}

interface TargetEntry {
  readonly object: Phaser.GameObjects.Container;
  readonly area: TapArea;
}

export class SceneUi {
  readonly scene: Phaser.Scene;
  private readonly texts = new Map<Phaser.GameObjects.Text, string>();
  private readonly containers = new Map<string, HookRect>();
  private readonly targets = new Map<string, TargetEntry>();
  private readonly feedback = new Map<string, { count: number; object: Phaser.GameObjects.Container; base: number }>();
  private readonly unreported = new Set<string>();

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  /** Text mit Mindestschrift im Stil des Spiels. `container` = Fläche für die Layout-Prüfung. */
  addText(
    parent: Phaser.GameObjects.Container | null,
    x: number,
    y: number,
    content: string,
    container: string,
    style: Phaser.Types.GameObjects.Text.TextStyle = {},
  ): Phaser.GameObjects.Text {
    const text = this.scene.add.text(x, y, content, {
      fontFamily: FONT_FAMILY,
      fontSize: `${MIN_FONT_SIZE}px`,
      color: COLORS.text,
      ...style,
    });
    if (parent !== null) parent.add(text);
    this.trackText(text, container);
    return text;
  }

  trackText(text: Phaser.GameObjects.Text, container: string): void {
    this.texts.set(text, container);
    text.once(Phaser.GameObjects.Events.DESTROY, () => this.texts.delete(text));
  }

  /** Nimmt Texte sofort aus der Meldung, etwa während ein Overlay ausblendet. */
  forgetTexts(container: string): void {
    for (const [text, id] of this.texts) if (id === container) this.texts.delete(text);
  }

  /**
   * Nimmt die Texte einer Fläche aus der Meldung (`false`) oder meldet sie wieder (`true`), ohne sie
   * zu vergessen; etwa für bewegte Kärtchen, die nur ganz sichtbar und unverdeckt gemeldet werden.
   */
  setTextsReported(container: string, reported: boolean): void {
    if (reported) this.unreported.delete(container);
    else this.unreported.add(container);
  }

  setContainer(id: string, rect: HookRect | null): void {
    if (rect === null) this.containers.delete(id);
    else this.containers.set(id, rect);
  }

  registerTarget(id: string, object: Phaser.GameObjects.Container, area: TapArea): void {
    this.targets.set(id, { object, area });
    object.once(Phaser.GameObjects.Events.DESTROY, () => {
      if (this.targets.get(id)?.object === object) this.targets.delete(id);
    });
  }

  /** Zählt eine Hüpf-Rückmeldung; der Zähler bleibt erhalten, wenn ein Element neu aufgebaut wird. */
  countFeedback(id: string, object: Phaser.GameObjects.Container, base: number): void {
    const entry = this.feedback.get(id);
    this.feedback.set(id, { count: (entry?.count ?? 0) + 1, object, base });
    this.publishFeedback();
  }

  trackFeedback(id: string, object: Phaser.GameObjects.Container, base: number): void {
    const entry = this.feedback.get(id);
    this.feedback.set(id, { count: entry?.count ?? 0, object, base });
  }

  /** Gemeinsame Rückmeldung eines Minispiels: Treffer (`hit`) oder Fehler (`miss`), je Aktion genau einmal. */
  outcome(kind: 'hit' | 'miss'): void {
    currentAudio().play(kind);
  }

  publishFeedback(): void {
    publishTestState({ feedback: this.feedbackState() });
  }

  /** Meldet Texte, Flächen, Tippflächen und Rückmeldungen samt weiterer Felder der Szene. */
  publish(extra: VQuestTestState = {}): void {
    const visible = [...this.texts].filter(
      ([text, container]) => text.active && text.visible && text.text !== '' && !this.unreported.has(container),
    );
    const textInfo: HookTextInfo[] = visible.map(([text, container]) => ({
      text: text.text,
      fontSize: fontSizeOf(text),
      bounds: textRect(text),
      container,
    }));
    const targets: HookTarget[] = [];
    for (const [id, { object, area }] of this.targets) {
      if (!object.active || object.input === null || !object.input.enabled) continue;
      const pos = restPosition(object);
      targets.push({ id, x: pos.x + area.x, y: pos.y + area.y, width: area.width, height: area.height });
    }
    publishTestState({
      texts: textInfo.map((info) => info.text),
      textInfo,
      containers: Object.fromEntries(this.containers),
      targets,
      feedback: this.feedbackState(),
      ...extra,
    });
  }

  private feedbackState(): Record<string, HookFeedback> {
    const state: Record<string, HookFeedback> = {};
    for (const [id, { count, object, base }] of this.feedback) {
      state[id] = { count, scale: object.active ? object.scale : base, baseScale: base };
    }
    return state;
  }
}

/** Orangefarbener Streifen „Vorschau“ ganz oben (nicht antippbar). Liefert den Versatz für den Rest. */
export function addPreviewStrip(ui: SceneUi, preview: boolean): number {
  if (!preview) return 0;
  const strip = ui.scene.add.container(0, 0).setDepth(900);
  strip.add(ui.scene.add.rectangle(GAME_WIDTH / 2, PREVIEW_STRIP_HEIGHT / 2, GAME_WIDTH, PREVIEW_STRIP_HEIGHT, COLORS.previewStrip));
  ui.addText(strip, GAME_WIDTH / 2, PREVIEW_STRIP_HEIGHT / 2, t('preview.badge'), 'previewStrip', {
    color: COLORS.whiteText,
    fontStyle: 'bold',
  }).setOrigin(0.5);
  ui.setContainer('previewStrip', { x: 0, y: 0, width: GAME_WIDTH, height: PREVIEW_STRIP_HEIGHT });
  return PREVIEW_STRIP_HEIGHT;
}
