import Phaser from 'phaser';
import { COLORS, FONT_FAMILY, GAME_HEIGHT, GAME_WIDTH } from '../config';
import { t } from '../i18n';
import { publishTestState } from '../testHook';
import { createTapBounce } from '../ui/tapBounce';

export class StartScene extends Phaser.Scene {
  constructor() {
    super('start');
  }

  create(): void {
    const cx = GAME_WIDTH / 2;

    // Freundliche runde Deko-Kreise im Hintergrund
    this.add.circle(120, 220, 140, 0xffd166, 0.45);
    this.add.circle(640, 420, 110, 0x8ecae6, 0.45);
    this.add.circle(90, 1100, 160, 0xb5e48c, 0.5);
    this.add.circle(660, 1180, 120, 0xffadad, 0.45);

    const title = this.add
      .text(cx, GAME_HEIGHT * 0.38, t('start.title'), {
        fontFamily: FONT_FAMILY,
        fontSize: '120px',
        fontStyle: 'bold',
        color: COLORS.primaryText,
      })
      .setOrigin(0.5);

    const subtitle = this.add
      .text(cx, GAME_HEIGHT * 0.5, t('start.subtitle'), {
        fontFamily: FONT_FAMILY,
        fontSize: '38px',
        color: COLORS.text,
        align: 'center',
        wordWrap: { width: GAME_WIDTH - 120 },
      })
      .setOrigin(0.5);

    const badge = this.add.graphics();
    const badgeW = 420;
    const badgeH = 96;
    const badgeY = GAME_HEIGHT * 0.66;
    badge.fillStyle(COLORS.primary, 1);
    badge.fillRoundedRect(cx - badgeW / 2, badgeY - badgeH / 2, badgeW, badgeH, badgeH / 2);

    const comingSoon = this.add
      .text(cx, badgeY, t('start.comingSoon'), {
        fontFamily: FONT_FAMILY,
        fontSize: '40px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    // Kleines Lebenszeichen auf Tippen/Klicken: Titel hüpft, auch bei schnellem Tippen
    const bounceTitle = createTapBounce(title, (config) => this.tweens.add(config));
    this.input.on('pointerdown', bounceTitle);

    publishTestState({
      scene: 'start',
      texts: [title.text, subtitle.text, comingSoon.text],
    });
  }
}
