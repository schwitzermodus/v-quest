import { describe, expect, it } from 'vitest';
import { MIN_TAP_SIZE } from '../../src/config';
import { createTapGuard, createTapLock, tapArea } from '../../src/ui/tapGuard';

describe('tapArea', () => {
  it('Objekt 60 × 40 → Fläche 100 × 100 zentriert', () => {
    expect(MIN_TAP_SIZE).toBe(100);
    expect(tapArea(60, 40)).toEqual({ x: -50, y: -50, width: 100, height: 100 });
  });

  it('Objekt 640 × 186 → unverändert', () => {
    expect(tapArea(640, 186)).toEqual({ x: -320, y: -93, width: 640, height: 186 });
  });

  it('nur zu kleine Seiten werden vergrößert', () => {
    expect(tapArea(320, 72)).toEqual({ x: -160, y: -50, width: 320, height: 100 });
  });
});

describe('createTapGuard', () => {
  it('Aufsetzen und Loslassen derselben Berührung lösen aus', () => {
    const guard = createTapGuard();
    expect(guard.press(1, 100)).toEqual({ feedback: true });
    expect(guard.release(1, 100)).toBe(true);
  });

  it('Loslassen ohne Aufsetzen auf demselben Ziel löst nicht aus', () => {
    const guard = createTapGuard();
    expect(guard.release(1, 100)).toBe(false);
    // Aufsetzen mit einer früheren Berührung, Loslassen gehört zu einer neuen Berührung
    guard.press(1, 100);
    expect(guard.release(1, 200)).toBe(false);
    // anderer Zeiger
    guard.press(1, 300);
    expect(guard.release(2, 300)).toBe(false);
  });

  it('eine Berührung löst höchstens einmal aus', () => {
    const guard = createTapGuard();
    guard.press(1, 100);
    expect(guard.release(1, 100)).toBe(true);
    expect(guard.release(1, 100)).toBe(false);
  });

  it('Element während eines laufenden Wechsels: zwei Tipps lösen genau einmal aus und melden zweimal Rückmeldung', () => {
    const lock = createTapLock();
    const guard = createTapGuard({ lock });
    let feedbacks = 0;
    let triggers = 0;
    for (const pressId of [1, 2]) {
      if (guard.press(7, pressId).feedback) feedbacks += 1;
      if (guard.release(7, pressId)) triggers += 1;
    }
    expect(feedbacks).toBe(2);
    expect(triggers).toBe(1);
    expect(lock.locked).toBe(true);
  });

  it('die Sperre gilt für alle Wechsel-Aktionen derselben Szene, bis sie aufgehoben wird', () => {
    const lock = createTapLock();
    const a = createTapGuard({ lock });
    const b = createTapGuard({ lock });
    a.press(1, 1);
    expect(a.release(1, 1)).toBe(true);
    b.press(1, 2);
    expect(b.release(1, 2)).toBe(false);
    lock.unlock();
    b.press(1, 3);
    expect(b.release(1, 3)).toBe(true);
  });

  it('Ziele ohne Sperre (Hinweise) lösen auch während eines Wechsels aus', () => {
    const lock = createTapLock();
    lock.lock();
    const plain = createTapGuard();
    plain.press(1, 1);
    expect(plain.release(1, 1)).toBe(true);
  });

  it('ein Ziel mit abgeschalteter Rückmeldung meldet keine Rückmeldung, löst aber aus', () => {
    const guard = createTapGuard({ feedback: false, lock: createTapLock() });
    expect(guard.press(1, 5)).toEqual({ feedback: false });
    expect(guard.release(1, 5)).toBe(true);
  });
});
