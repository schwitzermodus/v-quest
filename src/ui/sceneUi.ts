// Sammelt je Szene Texte, Flächen, Tippflächen und Rückmeldungen und meldet sie als Kopie an den
// Test-Hook. Positionen werden in Ruhelage berechnet (ohne die Größe eines gerade hüpfenden
// Elements), damit Layout-Prüfungen nicht vom Zeitpunkt abhängen.
import Phaser from 'phaser';
import { currentAudio } from '../audio/current';
import { COLORS, GAME_WIDTH, MIN_FONT_SIZE, PALETTE, PREVIEW_STRIP_HEIGHT } from '../config';
import { t } from '../i18n';
import {
  publishTestState,
  type HookFeedback,
  type HookRect,
  type HookStyle,
  type HookTarget,
  type HookTextInfo,
  type VQuestTestState,
} from '../testHook';
import { fontFamily, fontReports, fontsReady } from './fonts';
import { onMotionChange, prefersReducedMotion } from './motion';
import type { StickerPanel } from './stickerPanel';
import type { TapArea } from './tapGuard';
import { displayCase } from './textCase';

/**
 * Rolle eines Texts: `body` (Nunito 700, Standard), `title` (Lilita One, Überschriften) und
 * `display` (Lilita One in Großbuchstaben, Knöpfe und Sticker).
 */
export type TextRole = 'body' | 'title' | 'display';

export { displayCase };

/** Bewegungszähler im Test-Hook. */
export type StyleCounter = 'lockedShakes' | 'stamped' | 'shakes' | 'cheers' | 'wobbles';

/** Wie oft bewegte Werte (Puls, Idle-Hüpfen) an den Test-Hook gehen, solange sie laufen. */
const LIVE_STYLE_MS = 150;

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

/** Drehung eines Objekts samt Eltern in Grad. */
function screenAngle(obj: Phaser.GameObjects.Components.Transform & { parentContainer: Phaser.GameObjects.Container | null }): number {
  let angle = obj.angle;
  let parent = obj.parentContainer;
  while (parent !== null) {
    angle += parent.angle;
    parent = parent.parentContainer;
  }
  return Math.round(angle * 1000) / 1000;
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
  private readonly panels = new Map<string, StickerPanel>();
  private readonly idle = new Map<string, Phaser.GameObjects.Container>();
  private readonly counters: Record<StyleCounter, number> = { lockedShakes: 0, stamped: 0, shakes: 0, cheers: 0, wobbles: 0 };
  private background: HookStyle['background'] = null;
  private pulse: { id: string; object: Phaser.GameObjects.Container } | null = null;
  private stars: (() => HookStyle['stars']) | null = null;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    // Puls und Idle-Hüpfen laufen ohne Ereignis weiter; ihr Zustand geht regelmäßig an den Test-Hook
    scene.time.addEvent({
      delay: LIVE_STYLE_MS,
      loop: true,
      callback: () => {
        if (this.pulse !== null || this.idle.size > 0) this.publishStyle();
      },
    });
    const offMotion = onMotionChange(() => this.publishStyle());
    scene.events.once('shutdown', offMotion);
    this.publishStyle();
  }

  /**
   * Text mit Mindestschrift im Stil des Spiels. `container` = Fläche für die Layout-Prüfung.
   * `role` wählt die Schrift (Standard Nunito 700); `display` schreibt groß.
   */
  addText(
    parent: Phaser.GameObjects.Container | null,
    x: number,
    y: number,
    content: string,
    container: string,
    style: Phaser.Types.GameObjects.Text.TextStyle = {},
    role: TextRole = 'body',
  ): Phaser.GameObjects.Text {
    const lilita = role !== 'body';
    const text = this.scene.add.text(x, y, role === 'display' ? displayCase(content) : content, {
      fontSize: `${MIN_FONT_SIZE}px`,
      color: COLORS.text,
      fontStyle: 'bold',
      ...style,
      fontFamily: fontFamily(lilita ? 'display' : 'body'),
      // Lilita One gibt es nur in 400; fett würde der Browser künstlich verdicken
      ...(lilita ? { fontStyle: 'normal' } : {}),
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

  /** Meldet eine Sticker-Fläche in `style.panels`, bis ihre Grafik zerstört wird. */
  trackPanel(id: string, panel: StickerPanel): void {
    this.panels.set(id, panel);
    panel.object.once(Phaser.GameObjects.Events.DESTROY, () => {
      if (this.panels.get(id) === panel) this.panels.delete(id);
    });
  }

  /** Hintergrundfarbe mit Raster (`dotBackground.ts`). */
  setBackground(color: number, spacing: number): void {
    this.background = { color: `#${color.toString(16).padStart(6, '0')}`.toUpperCase(), grid: true, spacing };
  }

  /** Pulsierende nächste Station (oder `null`). */
  setPulse(id: string | null, object: Phaser.GameObjects.Container | null = null): void {
    this.pulse = id === null || object === null ? null : { id, object };
    if (object !== null) object.once(Phaser.GameObjects.Events.DESTROY, () => {
      if (this.pulse?.object === object) this.pulse = null;
    });
  }

  /** Hüpfende Figur: `inner` ist der bewegte Container. */
  trackIdle(id: string, inner: Phaser.GameObjects.Container): void {
    this.idle.set(id, inner);
    inner.once(Phaser.GameObjects.Events.DESTROY, () => {
      if (this.idle.get(id) === inner) this.idle.delete(id);
    });
  }

  untrackIdle(id: string): void {
    this.idle.delete(id);
  }

  /** Sternplätze des Ergebnisses (oder `null`). */
  setStars(read: (() => HookStyle['stars']) | null): void {
    this.stars = read;
  }

  /** Zählt eine Bewegung (Wackeln, Stempel, Jubeln …) und meldet den Stil sofort. */
  countStyle(counter: StyleCounter): void {
    this.counters[counter] += 1;
    this.publishStyle();
  }

  styleState(): HookStyle {
    const panels = [...this.panels].filter(([, panel]) => panel.object.active).map(([id, panel]) => panel.report(id));
    return {
      fontsReady: fontsReady(),
      fonts: fontReports(),
      reducedMotion: prefersReducedMotion(),
      background: this.background,
      panels,
      pulse: this.pulse === null || !this.pulse.object.active ? null : { id: this.pulse.id, scale: this.pulse.object.scale },
      idle: [...this.idle].filter(([, inner]) => inner.active).map(([id, inner]) => ({ id, offsetY: inner.y })),
      stars: this.stars?.() ?? [],
      ...this.counters,
    };
  }

  publishStyle(): void {
    publishTestState({ style: this.styleState() });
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
      angle: screenAngle(text),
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
      style: this.styleState(),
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

/** Rot-oranger Streifen „Vorschau“ ganz oben (nicht antippbar). Liefert den Versatz für den Rest. */
export function addPreviewStrip(ui: SceneUi, preview: boolean): number {
  if (!preview) return 0;
  const strip = ui.scene.add.container(0, 0).setDepth(900);
  strip.add(ui.scene.add.rectangle(GAME_WIDTH / 2, PREVIEW_STRIP_HEIGHT / 2, GAME_WIDTH, PREVIEW_STRIP_HEIGHT, COLORS.previewStrip));
  const edge = ui.scene.add.graphics();
  edge.fillStyle(PALETTE.ink, 1);
  edge.fillRect(0, PREVIEW_STRIP_HEIGHT - 4, GAME_WIDTH, 4);
  strip.add(edge);
  ui.addText(strip, GAME_WIDTH / 2, PREVIEW_STRIP_HEIGHT / 2, t('preview.badge'), 'previewStrip', {
    color: COLORS.whiteText,
    fontStyle: '900',
  }).setOrigin(0.5);
  ui.setContainer('previewStrip', { x: 0, y: 0, width: GAME_WIDTH, height: PREVIEW_STRIP_HEIGHT });
  return PREVIEW_STRIP_HEIGHT;
}
