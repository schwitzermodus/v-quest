// Der Ton der laufenden Seite für Szenen und Bausteine. main.ts setzt den echten Dienst;
// ohne ihn (Unit-Tests) gibt es einen stillen Dienst ohne Speicher.
import { AudioService } from './audioService';

let current = new AudioService();

export function currentAudio(): AudioService {
  return current;
}

export function useAudio(service: AudioService): void {
  current = service;
}
