// Las dos cintas: los efectos y la banda. Cada una es un MP3 con todo junto y un mapa que dice en qué segundo empieza cada sonido.
// Se fabrican con herramientas/sonidos/. Bajan después de que el juego ya abrió, y el celular las guarda para jugar sin internet.
import efectosUrl from './cinta/efectos.mp3';
import efectosMapa from './cinta/efectos.json';
import bandaUrl from './cinta/banda.mp3';
import bandaMapa from './cinta/banda.json';
import { seOyeAlgo } from './mezcla.ts';

export type Efecto = keyof typeof efectosMapa.clips;
export type Golpe = Exclude<keyof typeof bandaMapa.clips, keyof typeof bandaMapa.tonos>;
export type Tono = keyof typeof bandaMapa.tonos;
type Clips = Record<string, [number, number][]>;
export interface Cinta { audio: AudioBuffer | null; clips: Clips; corrido: number }

export const efectos: Cinta = { audio: null, clips: efectosMapa.clips as unknown as Clips, corrido: 0 };
export const banda: Cinta = { audio: null, clips: bandaMapa.clips as unknown as Clips, corrido: 0 };
export const TONOS = bandaMapa.tonos as unknown as Record<Tono, { n: number[]; lazo?: [number, number]; afina?: number[] }>;
export const ORILLA = efectosMapa.orilla;

const bajando = new Map<Cinta, Promise<void>>();
function baja(q: Cinta, url: string, clic: number) {
  let p = bajando.get(q);
  if (!p) bajando.set(q, p = (async () => {
    const r = await fetch(url); if (!r.ok) throw new Error(String(r.status));
    const b = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(await r.arrayBuffer());
    // Cada aparato le suma un silencio distinto al principio de un MP3: el chasquido del principio dice de cuánto fue.
    const x = b.getChannelData(0), hasta = Math.floor(.2 * b.sampleRate); let pico = 0;
    for (let i = 1; i < hasta; i++) if (x[i] > x[pico]) pico = i;
    q.corrido = pico / b.sampleRate - clic; q.audio = b;
  })().catch(() => { bajando.delete(q); }));
  return p;
}
/** Baja lo que falte. Si no hay internet, lo intenta otra vez la próxima que se le pida. */
export function prepara() {
  if (!seOyeAlgo()) return Promise.resolve();
  return baja(efectos, efectosUrl, efectosMapa.clic).then(() => baja(banda, bandaUrl, bandaMapa.clic));
}
