// Zeitplan für das Einstempeln der Ergebnis-Sterne (Spec result-screen), ohne Phaser testbar:
// je Stern im Abstand von 300 ms ein Einschlag in 120 ms von Skalierung 2,0 auf 1,0 mit kurzem
// Bildschirmwackeln. Bei reduzierter Bewegung nur eine kurze Einblendung ohne Skalierung und Wackeln.
import { STYLE } from '../config';

export interface StampStep {
  readonly index: number;
  /** Beginn des Einschlags ab dem Erscheinen des Ergebnisses, in ms. */
  readonly at: number;
  /** Dauer des Einschlags (oder der Einblendung), in ms. */
  readonly duration: number;
  readonly fromScale: number;
  /** Bildschirmwackeln beim Einschlag. */
  readonly shake: boolean;
}

export function stampSchedule(count: number, reduced: boolean): StampStep[] {
  return Array.from({ length: Math.max(0, count) }, (_, index) => ({
    index,
    at: STYLE.stampIntervalMs * (index + 1),
    duration: reduced ? STYLE.reducedFadeMs : STYLE.stampImpactMs,
    fromScale: reduced ? 1 : STYLE.stampFromScale,
    shake: !reduced,
  }));
}

/** Zeitpunkt, zu dem der letzte Stern eingeschlagen ist (bei 0 Sternen der erste Platz, 300 ms). */
export function stampEnd(steps: readonly StampStep[]): number {
  const last = steps.at(-1);
  return last === undefined ? STYLE.stampIntervalMs : last.at + last.duration;
}
