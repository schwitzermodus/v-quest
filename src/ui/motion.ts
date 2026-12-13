// Bewegung reduzieren (`prefers-reduced-motion: reduce`): Wackeln, Hüpfen und Skalierungen entfallen,
// Pop und Stempel werden zu kurzen Einblendungen. Alle Animationen fragen `prefersReducedMotion()`.
// Ohne Browser (Unit-Tests ohne Attrappe) gilt keine Einschränkung.

export interface MotionQuery {
  readonly matches: boolean;
  addEventListener?(type: 'change', listener: (event: { matches: boolean }) => void): void;
  /** Ältere Safari-Fassungen kennen nur `addListener`. */
  addListener?(listener: (event: { matches: boolean }) => void): void;
}

export type MatchMedia = (query: string) => MotionQuery;

const QUERY = '(prefers-reduced-motion: reduce)';
let reduced: boolean | null = null;
const listeners = new Set<(reduced: boolean) => void>();

/** Liest die Einstellung und folgt ihren Änderungen. Ohne Argument aus `window.matchMedia`. */
export function initMotion(matchMedia?: MatchMedia): void {
  const source = matchMedia ?? (typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia.bind(window) : undefined);
  if (source === undefined) {
    reduced = false;
    return;
  }
  const query = source(QUERY);
  reduced = query.matches;
  const onChange = (event: { matches: boolean }): void => {
    if (event.matches === reduced) return;
    reduced = event.matches;
    for (const listener of listeners) listener(event.matches);
  };
  if (typeof query.addEventListener === 'function') query.addEventListener('change', onChange);
  else query.addListener?.(onChange);
}

/** `true`, wenn der Browser reduzierte Bewegung wünscht. */
export function prefersReducedMotion(): boolean {
  if (reduced === null) initMotion();
  return reduced === true;
}

/** Faktor für Bewegungen: 0 bei reduzierter Bewegung, sonst 1. */
export function motionScale(): number {
  return prefersReducedMotion() ? 0 : 1;
}

/** Meldet Änderungen der Einstellung; liefert die Abmeldung. */
export function onMotionChange(listener: (reduced: boolean) => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Nur für Tests: vergisst den gelesenen Zustand und alle Abonnenten. */
export function resetMotionForTests(): void {
  reduced = null;
  listeners.clear();
}
