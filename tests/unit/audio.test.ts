import { describe, expect, it, vi } from 'vitest';
import {
  AUDIO_KEY,
  AudioService,
  EFFECT_VOLUME,
  LOOP_VOLUME,
  type AudioBackend,
  type EffectName,
  type LoopName,
} from '../../src/audio/audioService';
import { loopForLevel } from '../../src/audio/loops';
import { FakeStorage } from './core/fakeStorage';

class FakeBackend implements AudioBackend {
  readonly log: string[] = [];
  playEffect(name: EffectName, volume: number): void {
    this.log.push(`effect:${name}@${volume}`);
  }
  startLoop(name: LoopName, volume: number): void {
    this.log.push(`start:${name}@${volume}`);
  }
  stopLoop(): void {
    this.log.push('stop');
  }
}

function setup(storage: FakeStorage | null = new FakeStorage()) {
  const backend = new FakeBackend();
  const audio = new AudioService({ storage, backend });
  return { audio, backend, storage };
}

describe('Ton: Effekte', () => {
  it('spielt einen Effekt mit Lautstärke 0,6 genau einmal und zählt ihn', () => {
    const { audio, backend } = setup();
    audio.unlock();
    audio.play('hit');
    expect(backend.log).toEqual([`effect:hit@${EFFECT_VOLUME}`]);
    expect(audio.snapshot().effects).toEqual({ hit: 1, miss: 0, star: 0, tap: 0 });
  });

  it('spielt vor der ersten Eingabe nichts ab', () => {
    const { audio, backend } = setup();
    audio.setLoop('shopping');
    audio.play('tap');
    expect(backend.log).toEqual([]);
    audio.unlock();
    expect(backend.log).toEqual([`start:shopping@${LOOP_VOLUME}`]);
  });

  it('löst bei abgeschaltetem Ton nichts aus und zählt nichts', () => {
    const { audio, backend } = setup();
    audio.unlock();
    audio.toggleMute();
    audio.play('miss');
    expect(backend.log).toEqual([]);
    expect(audio.snapshot().effects.miss).toBe(0);
  });
});

describe('Ton: Loops', () => {
  it('startet beim Betreten und stoppt sofort beim Verlassen', () => {
    const { audio, backend } = setup();
    audio.unlock();
    audio.setLoop('shopping');
    audio.setLoop(null);
    expect(backend.log).toEqual([`start:shopping@${LOOP_VOLUME}`, 'stop']);
    expect(audio.snapshot().loop).toBeNull();
  });

  it('startet bei gleichem Bereich ohne Verlassen nicht neu', () => {
    const { audio, backend } = setup();
    audio.unlock();
    audio.setLoop('shopping');
    audio.setLoop('shopping');
    expect(backend.log).toEqual([`start:shopping@${LOOP_VOLUME}`]);
  });

  it('wechselt bei einem anderen Bereich den Loop', () => {
    const { audio, backend } = setup();
    audio.unlock();
    audio.setLoop('shopping');
    audio.setLoop('social');
    expect(backend.log).toEqual([`start:shopping@${LOOP_VOLUME}`, 'stop', `start:social@${LOOP_VOLUME}`]);
  });

  it('beendet den Loop sofort mit null', () => {
    const { audio, backend } = setup();
    audio.unlock();
    audio.setLoop('cooking');
    audio.setLoop(null);
    expect(backend.log).toEqual([`start:cooking@${LOOP_VOLUME}`, 'stop']);
  });

  it('ordnet Level den Loops zu, die Quiz-Station bekommt keinen', () => {
    expect(loopForLevel({ mechanic: 'reaction', area: 'shopping-cooking' })).toBe('shopping');
    expect(loopForLevel({ mechanic: 'hidden-object', area: 'shopping-cooking' })).toBe('shopping');
    expect(loopForLevel({ mechanic: 'puzzle', area: 'shopping-cooking' })).toBe('cooking');
    expect(loopForLevel({ mechanic: 'dialogue', area: 'social' })).toBe('social');
    expect(loopForLevel({ mechanic: 'quiz' })).toBeNull();
    expect(loopForLevel(undefined)).toBeNull();
  });
});

describe('Ton: Stummschaltung', () => {
  it('verstummt Loop und Effekte sofort und startet den Loop beim Einschalten wieder', () => {
    const { audio, backend } = setup();
    audio.unlock();
    audio.setLoop('social');
    expect(audio.toggleMute()).toBe(true);
    audio.play('hit');
    expect(backend.log).toEqual([`start:social@${LOOP_VOLUME}`, 'stop']);
    expect(audio.toggleMute()).toBe(false);
    expect(backend.log.at(-1)).toBe(`start:social@${LOOP_VOLUME}`);
  });

  it('bleibt nach einem Neustart aus, ohne etwas abzuspielen', () => {
    const storage = new FakeStorage();
    const first = setup(storage).audio;
    first.toggleMute();
    expect(storage.items.get(AUDIO_KEY)).toBe('{"muted":true}');
    const second = setup(storage);
    expect(second.audio.muted).toBe(true);
    second.audio.unlock();
    second.audio.setLoop('shopping');
    second.audio.play('star');
    expect(second.backend.log).toEqual([]);
  });

  it('startet bei kaputtem oder nicht lesbarem Speicher mit Ton an', () => {
    const broken = new FakeStorage();
    broken.items.set(AUDIO_KEY, '{kaputt');
    expect(setup(broken).audio.muted).toBe(false);
    const locked = new FakeStorage();
    locked.failGet = true;
    expect(setup(locked).audio.muted).toBe(false);
  });

  it('funktioniert ohne beschreibbaren Speicher weiter, ohne Ausnahme', () => {
    const storage = new FakeStorage();
    storage.failSet = true;
    const warn = vi.fn();
    const audio = new AudioService({ storage, warn });
    expect(() => audio.toggleMute()).not.toThrow();
    expect(audio.muted).toBe(true);
    expect(warn).toHaveBeenCalled();
    expect(setup(null).audio.toggleMute()).toBe(true);
  });

  it('meldet Änderungen an Zuhörer', () => {
    const { audio } = setup();
    const listener = vi.fn();
    const off = audio.onChange(listener);
    audio.toggleMute();
    audio.play('tap');
    audio.setLoop('social');
    expect(listener).toHaveBeenCalledTimes(2);
    off();
    audio.toggleMute();
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('fängt Fehler der Wiedergabe ab', () => {
    const backend: AudioBackend = {
      playEffect: () => {
        throw new Error('kaputt');
      },
      startLoop: () => {
        throw new Error('kaputt');
      },
      stopLoop: () => undefined,
    };
    const audio = new AudioService({ backend });
    audio.unlock();
    expect(() => {
      audio.setLoop('shopping');
      audio.play('hit');
    }).not.toThrow();
  });
});
