// Ton-Diagnose für Tests am Gerät: Mit `?tondiagnose` zeigt die Seite unten eine kleine Zeile mit
// Kontext-Zustand, Format, geladenen Sounds und Loop. Ohne Parameter erscheint sie nie.
// Bewusst ein DOM-Element außerhalb des Canvas: unabhängig von Szenen, nimmt keine Eingaben an.
import type { AudioPlaybackStatus } from '../audio/audioService';
import { t } from '../i18n';

export const AUDIO_DIAGNOSE_PARAM = 'tondiagnose';
export const AUDIO_DIAGNOSE_ID = 'audio-diagnose';

const KNOWN_STATES = ['running', 'suspended', 'interrupted', 'closed', 'none'];

/** `true`, wenn die Adresse den Parameter `tondiagnose` enthält, mit oder ohne Wert. */
export function isAudioDiagnose(search: string): boolean {
  return new URLSearchParams(search).has(AUDIO_DIAGNOSE_PARAM);
}

/** Text der Diagnosezeile; `loopWanted` ist der gewünschte Loop (null = keiner). */
export function audioDiagnoseText(status: AudioPlaybackStatus, loopWanted: string | null): string {
  const state = KNOWN_STATES.includes(status.contextState)
    ? t(`audio.diagnose.state.${status.contextState}`)
    : t('audio.diagnose.state.other', { state: status.contextState });
  const loop = loopWanted === null ? t('audio.diagnose.loopNone') : t(status.loopPlaying ? 'audio.diagnose.loopPlaying' : 'audio.diagnose.loopWaiting');
  return t('audio.diagnose.line', {
    state,
    format: status.format ?? t('audio.diagnose.noFormat'),
    loaded: status.soundsLoaded,
    total: status.soundsTotal,
    loop,
  });
}

/** Legt die Zeile unten auf der Seite an; das Ergebnis setzt den Text neu. */
export function mountAudioDiagnose(doc: Document): (text: string) => void {
  const line = doc.createElement('div');
  line.id = AUDIO_DIAGNOSE_ID;
  Object.assign(line.style, {
    position: 'fixed',
    left: '0',
    right: '0',
    bottom: '0',
    padding: '2px 6px calc(2px + env(safe-area-inset-bottom)) 6px',
    font: '12px/1.3 system-ui, sans-serif',
    color: '#fff',
    background: 'rgba(0, 0, 0, 0.65)',
    pointerEvents: 'none',
    zIndex: '10',
  });
  doc.body.appendChild(line);
  return (text) => {
    line.textContent = text;
  };
}
