// Los efectos: escoge una versión distinta cada vez, la mueve tantito de tono, la pone en su lado de la sala y cuida que no se amontonen.
import { CANVAS_WIDTH } from '../game/constants';
import { efectos, ORILLA, prepara, type Efecto } from './cinta';
import { db, lista } from './mezcla';

export interface ComoSuena {
  /** Más fuerte o más quedo, en dB. */ db?: number;
  /** En qué parte de la sala, de izquierda a derecha. Sin esto suena al centro. */ x?: number;
  /** Dentro de cuántos segundos. */ en?: number;
  /** Más agudo (1.1) o más grave (.9). */ tono?: number;
  /** Cuánto cambia de tono entre una vez y otra. */ varia?: number;
  /** Milisegundos que tienen que pasar para que vuelva a sonar. */ cada?: number;
  /** Cuántos pueden estar sonando a la vez. */ juntos?: number;
}
const ultima = new Map<string, number>(), anterior = new Map<string, number>(), vivos = new Map<string, { f: AudioBufferSourceNode; g: GainNode }[]>();
let todos = 0;
/** Un celular lento se ahoga con más que esto. */
const TOPE = 26;

/** Deja pasar algo solo si ya pasó un rato desde la última vez. */
export function paso(clave: string, ms: number) { const t = performance.now(); if (t - (ultima.get(clave) ?? -1e6) < ms) return false; ultima.set(clave, t); return true; }

export function suena(que: Efecto, o: ComoSuena = {}) {
  const c = lista('sfx'); if (!c) return false;
  // Si alguien tocó algo y la cinta apenas va bajando, suena en cuanto llega.
  if (!efectos.audio) { const pidio = performance.now(), toco = pidio - gesto < 200; void prepara().then(() => { if (toco && efectos.audio && performance.now() - pidio < 900) suena(que, o); }); return false; }
  if (c.ctx.state !== 'running' && performance.now() - gesto > 700) return false;
  if (o.cada && !paso(que, o.cada)) return false;
  if (todos >= TOPE) return false;
  const clips = efectos.clips[que]; let i = Math.floor(Math.random() * clips.length); if (clips.length > 1 && i === anterior.get(que)) i = (i + 1) % clips.length; anterior.set(que, i);
  const [desde, dura] = clips[i], tono = (o.tono ?? 1) * (1 + (Math.random() * 2 - 1) * (o.varia ?? .03)), t = c.ctx.currentTime + (o.en ?? 0);
  const f = c.ctx.createBufferSource(), g = c.ctx.createGain(); f.buffer = efectos.audio; f.playbackRate.value = tono; g.gain.value = db((o.db ?? 0) - Math.random() * 1.2);
  f.connect(g);
  if (o.x === undefined) g.connect(c.efectos);
  else { const p = c.ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, o.x / CANVAS_WIDTH * 2 - 1)) * .6; g.connect(p).connect(c.efectos); }
  // Si ya hay muchos iguales, el más viejo se apaga para dejar entrar al nuevo.
  const l = vivos.get(que) ?? []; vivos.set(que, l);
  if (l.length >= (o.juntos ?? 4)) { const v = l.shift()!; v.g.gain.setTargetAtTime(0, c.ctx.currentTime, .012); try { v.f.stop(c.ctx.currentTime + .06); } catch { /* ya había acabado */ } }
  const yo = { f, g }; l.push(yo); todos++;
  f.onended = () => { todos--; const k = l.indexOf(yo); if (k >= 0) l.splice(k, 1); g.disconnect(); };
  f.start(t, desde + efectos.corrido, dura + .01);
  return true;
}
let gesto = -1e4;
/** La persona acaba de tocar algo: lo que se pida en este instante sí se guarda para sonar. */
export function huboGesto() { gesto = performance.now(); }

// --- El aire del lugar: el zumbido del banco, el horno, la bóveda, las ruedas del tren y el viento del techo.
export type Aire = Extract<Efecto, `aire_${string}`>;
let aire: { que: Aire; f: AudioBufferSourceNode; g: GainNode } | null = null, quiere: Aire | null = null, fuerza = 0;
export function ambiente(que: Aire | null, nivel = -13) {
  if (que === quiere && nivel === fuerza && (aire || !que)) return; quiere = que; fuerza = nivel;
  const c = lista('sfx'); if (!c || que && !efectos.audio) return;
  const t = c.ctx.currentTime;
  if (aire && aire.que !== que) { const v = aire; aire = null; v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, .25); v.f.stop(t + 1.6); v.f.onended = () => v.g.disconnect(); }
  if (!que) return;
  if (!aire) {
    const [desde, dura] = efectos.clips[que][0], f = c.ctx.createBufferSource(), g = c.ctx.createGain(), a = desde + efectos.corrido + ORILLA;
    f.buffer = efectos.audio; f.loop = true; f.loopStart = a; f.loopEnd = a + dura - ORILLA * 3; g.gain.value = 0; f.connect(g).connect(c.efectos); f.start(t, a + Math.random() * 2); aire = { que, f, g };
  }
  aire.g.gain.cancelScheduledValues(t); aire.g.gain.setTargetAtTime(db(nivel), t, .5);
}
export const aireDeAhora = () => aire?.que ?? null;
/** Cuántos están sonando: de uno en particular, o todos. */
export const cuantosSuenan = (que?: Efecto) => que ? vivos.get(que)?.length ?? 0 : todos;
