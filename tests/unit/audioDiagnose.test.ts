import { describe, expect, it } from 'vitest';
import de from '../../locales/de.json';
import type { AudioPlaybackStatus } from '../../src/audio/audioService';
import { audioDiagnoseText, isAudioDiagnose } from '../../src/ui/audioDiagnose';

const status = (overrides: Partial<AudioPlaybackStatus> = {}): AudioPlaybackStatus => ({
  contextState: 'running',
  loopPlaying: true,
  format: 'm4a',
  soundsLoaded: 7,
  soundsTotal: 7,
  ...overrides,
});

describe('Ton-Diagnose', () => {
  it('ist nur mit dem Parameter tondiagnose an', () => {
    expect(isAudioDiagnose('?tondiagnose')).toBe(true);
    expect(isAudioDiagnose('?vorschau&tondiagnose=1')).toBe(true);
    expect(isAudioDiagnose('')).toBe(false);
    expect(isAudioDiagnose('?vorschau')).toBe(false);
  });

  it('nennt Kontext-Zustand, Format, geladene Sounds und Loop mit Texten aus de.json', () => {
    const text = audioDiagnoseText(status(), 'shopping');
    expect(text).toContain(de.audio.diagnose.state.running);
    expect(text).toContain('m4a');
    expect(text).toContain('7/7');
    expect(text).toContain(de.audio.diagnose.loopPlaying);
  });

  it('zeigt gesperrten Kontext, fehlendes Format, wartenden und fehlenden Loop', () => {
    const waiting = audioDiagnoseText(status({ contextState: 'interrupted', loopPlaying: false, format: null, soundsLoaded: 0 }), 'social');
    expect(waiting).toContain(de.audio.diagnose.state.interrupted);
    expect(waiting).toContain(de.audio.diagnose.noFormat);
    expect(waiting).toContain('0/7');
    expect(waiting).toContain(de.audio.diagnose.loopWaiting);
    expect(audioDiagnoseText(status({ contextState: 'none' }), null)).toContain(de.audio.diagnose.loopNone);
    expect(audioDiagnoseText(status({ contextState: 'unbekannt' }), null)).toContain('unbekannt');
  });
});
