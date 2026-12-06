// Platzhalter-Minispiel „Rahmen ausprobieren“: nur in der Vorschau erreichbar, nicht in der Registry.
// Vier Knöpfe beenden das Spiel mit festem Ergebnis, damit Karte, Ergebnis-Screen und Lexikon am
// Handy erlebbar sind. Es benutzt die echte Schnittstelle und verbucht nie selbst.
import { getCard, type LevelData, type Mechanic } from '../content';
import type { Stars } from '../core';
import { t } from '../i18n';
import { previewLifeValueChanges } from '../preview';
import type { MinigameHandle, MinigameInput, MinigameModule, MinigameResult } from './types';
import type { MinigameHost } from './host';

/** Beispielkarten in der Reihenfolge, in der Fehler sie auslösen. */
export const PLACEHOLDER_CARD_IDS: readonly string[] = ['whey-is-milk', 'vegan-label', 'b12-supplement'];

/** Ein Knopf je Sternzahl, von fehlerfrei bis drei Fehler. */
export const PLACEHOLDER_STARS: readonly Stars[] = [3, 2, 1, 0];

const CENTER_X = 360;
const BUTTON_WIDTH = 600;
const BUTTON_HEIGHT = 100;
const BUTTON_GAP = 16;
const GAP = 20;
const CONTAINER = 'placeholder';

export type CardLookup = (cardId: string) => boolean;

const defaultIsCardKnown: CardLookup = (cardId) => getCard(cardId) !== undefined;

/** Fehler = 3 − Sterne; je Fehler eine vorhandene Beispielkarte der Reihe nach, höchstens so viele wie es gibt. */
export function placeholderResult(
  level: LevelData,
  stars: Stars,
  isCardKnown: CardLookup = defaultIsCardKnown,
): MinigameResult {
  const mistakes = 3 - stars;
  const cardIds = PLACEHOLDER_CARD_IDS.filter(isCardKnown).slice(0, mistakes);
  return { stars, lifeValueChanges: previewLifeValueChanges(level, stars), cardIds };
}

export function createPlaceholderMinigame(
  mechanic: Mechanic,
  isCardKnown: CardLookup = defaultIsCardKnown,
): MinigameModule {
  return {
    mechanic,
    start(host: MinigameHost, input: MinigameInput): MinigameHandle {
      let finished = false;
      const { area } = host;
      let y = area.y + GAP;

      const notice = host.addLabel({
        x: CENTER_X,
        y,
        text: t('placeholder.notice'),
        bold: true,
        color: 'white',
        pill: 'accent',
        wrapWidth: 560,
        container: CONTAINER,
      });
      y += notice.height + GAP * 2;

      const title = host.addLabel({
        x: CENTER_X,
        y,
        text: t(input.level.titleKey),
        fontSize: 40,
        bold: true,
        wrapWidth: 640,
        container: CONTAINER,
      });
      y += title.height + GAP;

      const values = host.addLabel({
        x: CENTER_X,
        y,
        text: t('placeholder.values', { ...input.lifeValues }),
        color: 'muted',
        wrapWidth: 640,
        container: CONTAINER,
      });
      y += values.height + GAP * 2;

      const heading = host.addLabel({
        x: CENTER_X,
        y,
        text: t('placeholder.choose'),
        bold: true,
        wrapWidth: 640,
        container: CONTAINER,
      });
      y += heading.height + GAP;

      for (const stars of PLACEHOLDER_STARS) {
        host.addButton({
          id: `placeholder:option:${stars}`,
          x: CENTER_X,
          y: y + BUTTON_HEIGHT / 2,
          width: BUTTON_WIDTH,
          height: BUTTON_HEIGHT,
          label: t(`placeholder.option_${stars}`),
          fill: 'accent',
          container: CONTAINER,
          onTap: () => {
            if (finished) return;
            finished = true;
            host.finish(placeholderResult(input.level, stars, isCardKnown));
          },
        });
        y += BUTTON_HEIGHT + BUTTON_GAP;
      }

      return {
        destroy() {
          // Die Objekte gehören dem Rahmen und werden mit dem Spielbereich aufgeräumt.
        },
      };
    },
  };
}
