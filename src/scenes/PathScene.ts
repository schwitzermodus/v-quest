import Phaser from 'phaser';
import { AUDIO_TOGGLE_LEFT, COLORS, GAME_WIDTH, PALETTE, STYLE, SWITCH_DELAY_MS } from '../config';
import { getCard, getCharacterData, getLevel, getPathStationIds, type CharacterData } from '../content';
import type { Stars } from '../core';
import { t } from '../i18n';
import { getMinigame } from '../minigames/registry';
import { previewResult } from '../preview';
import { publishTestState, resetSceneTestState } from '../testHook';
import { addAudioToggle } from '../ui/audioToggle';
import { ComingSoonOverlay } from '../ui/comingSoonOverlay';
import { addDotBackground } from '../ui/dotBackground';
import { Hint } from '../ui/hint';
import { buildLexiconPages } from '../ui/lexiconView';
import { LifeValuesBar } from '../ui/lifeValuesBar';
import { prefersReducedMotion } from '../ui/motion';
import { navigationLock } from '../ui/navigation';
import { buildPathView, resolveStationAction, type PathStationView, type PathView } from '../ui/pathView';
import { addPreviewStrip, SceneUi } from '../ui/sceneUi';
import { addStickerButton } from '../ui/stickerButton';
import { drawStickerPanel, tiltFor } from '../ui/stickerPanel';
import { makeTappable, type Tappable } from '../ui/tapTarget';
import type { GameContext } from './context';

export interface PathSceneData {
  readonly characterId: string;
  /** Overlay, das gleich mit geöffnet wird (Vorwärts des Browsers). */
  readonly overlayStationId?: string;
}

const HEADER_HEIGHT = 120;
const BAR_TOP = 130;
/** Lexikon-Zeile: unter der Lebenswerte-Leiste (endet bei BAR_TOP + 160), 10 Abstand. */
const LEXICON_TOP = 300;
const LEXICON_WIDTH = 640;
const LEXICON_HEIGHT = 100;
const PATH_TOP = 420;
const STATION_TOP_MARGIN = 100;
/** Radius des pulsierenden Rings samt Strichstärke bei größter Ausdehnung. */
const RING_EXTENT = 96;
const STATION_BOTTOM_Y = 1160;
const STATION_XS = [200, 520] as const;
const STATION_RADIUS = 64;
const STATION_TAP_SIZE = 160;
const TITLE_GAP = 20;
const TITLE_WIDTH = 380;
const STAR_RADIUS = 16;
const STAR_SPACING = 42;
const STAR_OFFSET_Y = STATION_RADIUS + 24;
/** Mitte von Name und Stufe: zwischen Zurück-Knopf und Sternezahl, die vor dem Ton-Schalter endet. */
const HEADER_TITLE_X = 305;
const BACK_WIDTH = 172;
const BACK_HEIGHT = 76;
/** Puls der nächsten Station (Skalierung 1,0 ↔ 1,05) und Wackeln einer gesperrten (±6). */
const PULSE_SCALE = 1.05;
const PULSE_MS = 900;
const LOCKED_SHAKE_X = 6;
const LOCKED_SHAKE_MS = 200;
/** Ring in Figurenfarbe innerhalb der nächsten Station. */
const NEXT_RING_RADIUS = STATION_RADIUS - 14;

function hexColor(value: string): number {
  return Number.parseInt(value.replace('#', ''), 16);
}

function starPoints(cx: number, cy: number, outer: number): Phaser.Math.Vector2[] {
  const inner = outer * 0.48;
  return Array.from({ length: 10 }, (_, i) => {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const radius = i % 2 === 0 ? outer : inner;
    return new Phaser.Math.Vector2(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
  });
}

/** Level-Pfad einer Figur mit Kopfzeile, Lebenswerte-Leiste, Stationen und „Kommt bald!“-Overlay. */
export class PathScene extends Phaser.Scene {
  private readonly context: GameContext;
  private characterId = '';
  private character: CharacterData | undefined;
  private stationIds: readonly string[] = [];
  private pendingOverlay: string | null = null;
  private built = false;
  private ui!: SceneUi;
  private hint!: Hint;
  private bar!: LifeValuesBar;
  private starsText!: Phaser.GameObjects.Text;
  private stationLayer!: Phaser.GameObjects.Container;
  private backButton!: Tappable;
  private lexiconButton!: Tappable;
  private lexiconCount = 0;
  private stationTappables: Tappable[] = [];
  private view!: PathView;
  private overlay: ComingSoonOverlay | null = null;
  private pathEnabled = true;
  private top = 0;

  constructor(context: GameContext) {
    super('path');
    this.context = context;
  }

  init(data: PathSceneData): void {
    this.characterId = data.characterId;
    this.character = getCharacterData(data.characterId);
    this.stationIds = getPathStationIds(data.characterId);
    this.pendingOverlay = data.overlayStationId ?? null;
    this.overlay = null;
    this.pathEnabled = true;
    this.stationTappables = [];
  }

  create(): void {
    const { preview, session } = this.context;
    resetSceneTestState({ scene: 'path', preview, save: session.state });
    this.ui = new SceneUi(this);
    this.top = addPreviewStrip(this.ui, preview);
    this.view = this.buildView();
    addDotBackground(this.ui, PALETTE.yellow);

    this.buildHeader();
    addAudioToggle(this.ui, this.top);
    this.bar = new LifeValuesBar(this.ui, 20, this.top + BAR_TOP, GAME_WIDTH - 40, session.getCharacter(this.characterId).lifeValues);
    this.ui.setContainer('lifeValues', this.bar.rect);
    this.buildLexiconRow();
    this.stationLayer = this.add.container(0, 0);
    this.buildStations();

    this.hint = new Hint(this.ui, () => this.publish());
    const hideHint = (): void => this.hint.hide();
    this.input.on(Phaser.Input.Events.POINTER_DOWN, hideHint);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.off(Phaser.Input.Events.POINTER_DOWN, hideHint);
      this.built = false;
      this.overlay = null;
    });

    this.built = true;
    this.publish();
    const initialOverlay = this.pendingOverlay;
    this.pendingOverlay = null;
    if (initialOverlay !== null) this.showOverlay(initialOverlay);
  }

  /** Öffnet das Overlay sofort (von der Navigation, nach dem verzögerten Tipp oder per Vorwärts). */
  showOverlay(stationId: string): void {
    if (!this.built) {
      this.pendingOverlay = stationId;
      return;
    }
    const station = this.view.stations.find((s) => s.id === stationId && s.state === 'open');
    if (station === undefined) return;
    this.overlay?.destroy();
    this.hint.hide();
    const level = getLevel(station.id);
    const playable = this.context.preview && level !== undefined && getMinigame(level.mechanic) !== undefined;
    this.overlay = new ComingSoonOverlay(this.ui, {
      onPlay: playable
        ? () => {
            // Echtes Spiel: ersetzt den Eintrag des Overlays (Tiefe bleibt), synchron im Tipp
            this.context.navigation.open(
              { view: 'play', characterId: this.characterId, stationId: station.id },
              SWITCH_DELAY_MS,
              { replace: true },
            );
          }
        : undefined,
      station,
      preview: this.context.preview,
      top: this.top,
      lock: navigationLock(this.context.navigation),
      onClose: () => this.context.navigation.requestBack('overlay'),
      onPreviewResult: (stars) => this.bookPreview(station, stars),
      onTryFrame: this.context.preview
        ? () => {
            // Ersetzt den Eintrag des Overlays (Tiefe bleibt), synchron im Tipp
            this.context.navigation.open(
              { view: 'play', characterId: this.characterId, stationId: station.id, placeholder: true },
              SWITCH_DELAY_MS,
              { replace: true },
            );
          }
        : undefined,
    });
    this.setPathEnabled(false);
    this.publish();
  }

  /** Schließt das Overlay sofort; die Stationen werden nach dem Ausblenden wieder bedienbar. */
  hideOverlay(): void {
    if (!this.built) {
      this.pendingOverlay = null;
      return;
    }
    const closing = this.overlay;
    if (closing === null) return;
    this.overlay = null;
    closing.close(() => {
      if (this.built && this.overlay === null) {
        this.setPathEnabled(true);
        this.publish();
      }
    });
    this.publish();
  }

  private buildView(): PathView {
    const stars = this.context.session.getCharacter(this.characterId).stars;
    return buildPathView(stars, this.stationIds, getLevel);
  }

  private bookPreview(station: PathStationView, stars: Stars): void {
    const level = getLevel(station.id);
    if (level === undefined) return;
    const { session, navigation } = this.context;
    const result = session.bookResult(previewResult(this.characterId, this.stationIds, level, stars));
    if (result.ok) {
      this.view = this.buildView();
      this.buildStations();
      this.starsText.setText(this.starsLabel());
      this.bar.update(session.getCharacter(this.characterId).lifeValues);
    }
    navigation.requestBack('overlay');
    this.publish();
  }

  private starsLabel(): string {
    return t('path.stars', { count: this.view.totalStars, max: this.view.maxStars });
  }

  private buildHeader(): void {
    const top = this.top;
    const centerY = top + HEADER_HEIGHT / 2;
    this.ui.setContainer('header', { x: 0, y: top, width: GAME_WIDTH, height: HEADER_HEIGHT });

    this.backButton = addStickerButton(this.ui, null, {
      id: 'back',
      x: 20 + 180 / 2,
      y: centerY,
      width: BACK_WIDTH,
      height: BACK_HEIGHT,
      tapWidth: 180,
      tapHeight: 100,
      label: t('path.back'),
      container: 'header',
      fontSize: 32,
      lock: navigationLock(this.context.navigation),
      onTap: () => this.context.navigation.requestBack('path'),
    }).tappable;

    const character = this.character;
    if (character !== undefined) {
      this.ui.addText(null, HEADER_TITLE_X, top + 38, t(character.nameKey), 'header', { fontSize: '44px' }, 'title').setOrigin(0.5);
      this.ui
        .addText(null, HEADER_TITLE_X, top + 86, t(character.stageNameKey), 'header', { color: COLORS.textMuted })
        .setOrigin(0.5);
    }
    this.starsText = this.ui
      .addText(null, AUDIO_TOGGLE_LEFT - 12, centerY, this.starsLabel(), 'header', { fontStyle: '900' })
      .setOrigin(1, 0.5);
  }

  /** Eigene Zeile zwischen Lebenswerte-Leiste und Pfad: „Lexikon · n Karten“. */
  private buildLexiconRow(): void {
    const top = this.top;
    const y = top + LEXICON_TOP;
    this.ui.setContainer('lexicon:row', { x: GAME_WIDTH / 2 - LEXICON_WIDTH / 2, y, width: LEXICON_WIDTH, height: LEXICON_HEIGHT });
    this.lexiconCount = buildLexiconPages(this.context.session.state.seenCards, getCard).total;
    const row = this.add.container(GAME_WIDTH / 2, y + LEXICON_HEIGHT / 2);
    const panel = drawStickerPanel(this, row, {
      width: LEXICON_WIDTH - STYLE.shadow,
      height: LEXICON_HEIGHT - STYLE.shadow,
      fill: PALETTE.white,
      radius: STYLE.radiusLarge,
      angle: tiltFor(1) / 2,
      x: -STYLE.shadow / 2,
      y: -STYLE.shadow / 2,
    });
    this.ui.trackPanel('lexicon:open', panel);
    this.ui
      .addText(row, 0, -STYLE.shadow / 2, t('path.lexicon', { count: this.lexiconCount }), 'lexicon:row', { fontSize: '36px', fontStyle: '900' })
      .setOrigin(0.5);
    this.lexiconButton = makeTappable(this.ui, row, {
      id: 'lexicon:open',
      width: LEXICON_WIDTH,
      height: LEXICON_HEIGHT,
      lock: navigationLock(this.context.navigation),
      onTap: () => this.context.navigation.open({ view: 'lexicon', characterId: this.characterId }, SWITCH_DELAY_MS),
    });
  }

  private stationPosition(index: number, count: number): { x: number; y: number } {
    const topY = this.top + PATH_TOP + STATION_TOP_MARGIN;
    const spacing = count > 1 ? (STATION_BOTTOM_Y - topY) / (count - 1) : 0;
    return { x: STATION_XS[index % 2] ?? STATION_XS[0], y: STATION_BOTTOM_Y - index * spacing };
  }

  /** Zeichnet Weg und Stationen aus dem aktuellen Ansichtsmodell (nach jeder Verbuchung neu). */
  private buildStations(): void {
    for (const station of this.view.stations) {
      this.ui.setContainer(`station:${station.id}`, null);
      this.ui.setContainer(`ring:${station.id}`, null);
      this.ui.setContainer(`circle:${station.id}`, null);
    }
    this.stationLayer.removeAll(true);
    this.stationTappables = [];
    const stations = this.view.stations;
    const positions = stations.map((_, index) => this.stationPosition(index, stations.length));

    const road = this.add.graphics();
    this.stationLayer.add(road);
    this.ui.setPulse(null);
    for (let i = 0; i + 1 < positions.length; i++) {
      const a = positions[i];
      const b = positions[i + 1];
      if (a !== undefined && b !== undefined) drawDashedCurve(road, a, b);
    }

    stations.forEach((station, index) => {
      const pos = positions[index];
      if (pos !== undefined) this.buildStation(station, pos.x, pos.y, index % 2 === 0);
    });
  }

  private buildStation(station: PathStationView, x: number, y: number, titleRight: boolean): void {
    const id = `station:${station.id}`;
    const container = this.add.container(x, y);
    this.stationLayer.add(container);
    const open = station.state === 'open';
    const characterColor = this.character !== undefined ? hexColor(this.character.color) : COLORS.primary;
    // Innerer Teil (Fläche, Nummer, Schloss, Sterne) pulsiert oder wackelt, die Tippfläche bleibt ruhig
    const body = this.add.container(0, 0);
    container.add(body);

    this.ui.setContainer(`circle:${station.id}`, {
      x: x - STATION_RADIUS,
      y: y - STATION_RADIUS,
      width: STATION_RADIUS * 2,
      height: STATION_RADIUS * 2,
    });
    if (station.next) {
      this.ui.setContainer(`ring:${station.id}`, {
        x: x - RING_EXTENT,
        y: y - RING_EXTENT,
        width: RING_EXTENT * 2,
        height: RING_EXTENT * 2,
      });
    }

    // Weiße Sticker-Station (Quiz eckig), gesperrt in Creme, die nächste mit Schatten 12 und Ring
    const panel = drawStickerPanel(this, body, {
      width: STATION_RADIUS * 2,
      height: STATION_RADIUS * 2,
      fill: open ? PALETTE.white : PALETTE.locked,
      shape: station.kind === 'quiz' ? 'rounded' : 'circle',
      radius: STYLE.radiusLarge,
      shadow: station.next ? STYLE.shadowHighlight : STYLE.shadow,
      angle: station.kind === 'quiz' ? tiltFor(station.number) : 0,
    });
    this.ui.trackPanel(id, panel);
    const accent = station.kind === 'quiz' ? PALETTE.hint : characterColor;
    if (station.next) {
      const ring = this.add.graphics();
      ring.lineStyle(STYLE.outline, accent, 1);
      if (station.kind === 'quiz') {
        const side = NEXT_RING_RADIUS * 2;
        ring.strokeRoundedRect(-side / 2, -side / 2, side, side, STYLE.radius - 6).setAngle(tiltFor(station.number));
      } else ring.strokeCircle(0, 0, NEXT_RING_RADIUS);
      body.add(ring);
    }
    this.ui
      .addText(body, 0, 0, String(station.number), id, { fontSize: '56px', color: open ? `#${accent.toString(16).padStart(6, '0')}` : COLORS.textMuted }, 'title')
      .setOrigin(0.5);

    if (!open) body.add(this.drawLock(STATION_RADIUS - 16, STATION_RADIUS - 16));
    if (station.stars !== null) body.add(this.drawStars(station.stars));
    if (station.next && !prefersReducedMotion()) {
      body.once(Phaser.GameObjects.Events.DESTROY, () => this.tweens.killTweensOf(body));
      this.tweens.add({ targets: body, scale: PULSE_SCALE, duration: PULSE_MS / 2, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.ui.setPulse(station.id, body);
    }

    const titleX = titleRight ? STATION_RADIUS + TITLE_GAP : -(STATION_RADIUS + TITLE_GAP);
    this.ui
      .addText(container, titleX, 0, t(station.titleKey), id, {
        fontStyle: open ? 'bold' : 'normal',
        color: open ? COLORS.text : COLORS.textMuted,
        align: titleRight ? 'left' : 'right',
        wordWrap: { width: TITLE_WIDTH, useAdvancedWrap: true },
      })
      .setOrigin(titleRight ? 0 : 1, 0.5);

    const half = STATION_TAP_SIZE / 2;
    const left = titleRight ? x - half : x - STATION_RADIUS - TITLE_GAP - TITLE_WIDTH;
    const right = titleRight ? x + STATION_RADIUS + TITLE_GAP + TITLE_WIDTH : x + half;
    this.ui.setContainer(id, { x: left, y: y - half, width: right - left, height: STATION_TAP_SIZE });

    const tappable = makeTappable(this.ui, container, {
      id,
      width: STATION_RADIUS * 2,
      height: STATION_RADIUS * 2,
      tapWidth: STATION_TAP_SIZE,
      tapHeight: STATION_TAP_SIZE,
      peakFactor: 1.1,
      lock: open ? navigationLock(this.context.navigation) : undefined,
      onTap: () => this.onStationTap(station, body),
    });
    tappable.setEnabled(this.pathEnabled);
    this.stationTappables.push(tappable);
  }

  private onStationTap(station: PathStationView, body: Phaser.GameObjects.Container): void {
    const level = getLevel(station.id);
    const action =
      level === undefined
        ? 'locked'
        : resolveStationAction(level, getMinigame, { open: station.state === 'open', preview: this.context.preview });
    if (action === 'play') {
      // Verlaufseintrag synchron im Tipp, das Spiel erscheint verzögert
      this.context.navigation.open({ view: 'play', characterId: this.characterId, stationId: station.id }, SWITCH_DELAY_MS);
      return;
    }
    if (action === 'comingSoon' || action === 'previewPlay') {
      // Verlaufseintrag synchron im Tipp, Overlay erscheint verzögert (in der Vorschau mit „Spiel starten“)
      this.context.navigation.open(
        { view: 'overlay', characterId: this.characterId, stationId: station.id },
        SWITCH_DELAY_MS,
      );
      return;
    }
    this.shakeLocked(body);
    const nextId = this.view.nextStationId;
    const next = nextId === null ? undefined : this.view.stations.find((s) => s.id === nextId);
    if (next !== undefined) this.hint.show(t('path.lockedHint', { title: t(next.titleKey) }));
  }

  /** Gesperrte Station wackelt kurz seitlich, ohne Fehlerton; bei reduzierter Bewegung nicht. */
  private shakeLocked(body: Phaser.GameObjects.Container): void {
    if (prefersReducedMotion() || !body.active) return;
    this.tweens.killTweensOf(body);
    body.x = 0;
    this.tweens.add({
      targets: body,
      x: LOCKED_SHAKE_X,
      duration: LOCKED_SHAKE_MS / 4,
      yoyo: true,
      repeat: 1,
      ease: 'Sine.easeInOut',
      onComplete: () => {
        if (body.active) body.x = 0;
      },
    });
    this.ui.countStyle('lockedShakes');
  }

  private drawLock(x: number, y: number): Phaser.GameObjects.Graphics {
    const lock = this.add.graphics();
    lock.fillStyle(PALETTE.ink, 1);
    lock.fillCircle(x + 3, y + 3, 26);
    lock.fillCircle(x, y, 26);
    lock.lineStyle(5, COLORS.white, 1);
    lock.beginPath();
    lock.arc(x, y - 4, 8, Math.PI, 0, false);
    lock.strokePath();
    lock.fillStyle(COLORS.white, 1);
    lock.fillRoundedRect(x - 12, y - 4, 24, 18, 4);
    return lock;
  }

  private drawStars(filled: Stars): Phaser.GameObjects.Graphics {
    const stars = this.add.graphics();
    for (let i = 0; i < 3; i++) {
      const points = starPoints((i - 1) * STAR_SPACING, STAR_OFFSET_Y, STAR_RADIUS);
      stars.fillStyle(i < filled ? PALETTE.star : PALETTE.white, 1);
      stars.fillPoints(points, true);
      stars.lineStyle(3, PALETTE.ink, 1);
      stars.strokePoints(points, true);
    }
    return stars;
  }

  private setPathEnabled(enabled: boolean): void {
    this.pathEnabled = enabled;
    this.backButton.setEnabled(enabled);
    this.lexiconButton.setEnabled(enabled);
    for (const tappable of this.stationTappables) tappable.setEnabled(enabled);
  }

  private publish(): void {
    if (!this.built) return;
    this.ui.publish({
      stations: this.view.stations,
      totalStars: { count: this.view.totalStars, max: this.view.maxStars },
      lifeValues: this.bar.report(),
      overlay:
        this.overlay === null ? null : { stationId: this.overlay.stationId, previewButtons: this.overlay.previewButtons },
      hint: this.hint.text,
      pathLexiconCount: this.lexiconCount,
    });
    publishTestState({ save: this.context.session.state });
  }
}

/** Gestrichelter S-Bogen zwischen zwei Stationen: senkrecht aus der Station, waagerecht in der Mitte. */
function drawDashedCurve(graphics: Phaser.GameObjects.Graphics, a: { x: number; y: number }, b: { x: number; y: number }): void {
  const midY = (a.y + b.y) / 2;
  const point = (tt: number): { x: number; y: number } => {
    const u = 1 - tt;
    return {
      x: u * u * u * a.x + 3 * u * u * tt * a.x + 3 * u * tt * tt * b.x + tt * tt * tt * b.x,
      y: u * u * u * a.y + 3 * u * u * tt * midY + 3 * u * tt * tt * midY + tt * tt * tt * b.y,
    };
  };
  const samples = 40;
  graphics.lineStyle(10, PALETTE.ink, 1);
  for (let i = 0; i < samples; i += 2) {
    const p = point(i / samples);
    const q = point((i + 1) / samples);
    graphics.lineBetween(p.x, p.y, q.x, q.y);
  }
}
