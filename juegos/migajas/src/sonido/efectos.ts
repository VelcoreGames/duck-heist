// Los efectos: escoge una versión distinta cada vez, la mueve tantito de tono, la pone de su lado y cuida que no se amontonen.
import { efectos, ORILLA, prepara, type Efecto } from './cinta.ts';
import { db, lista } from './mezcla.ts';

export interface ComoSuena {
  /** Más fuerte o más quedo, en dB. */ db?: number;
  /** De qué lado viene: -1 es la izquierda y 1 la derecha. Sin esto suena al centro. */ x?: number;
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
  else { const p = c.ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, o.x)) * .6; g.connect(p).connect(c.efectos); }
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

// --- El aire de la isla: el mar, las hojas, los grillos, la lluvia, el viento y el fuego. Varios suenan a la vez y cada uno sube o baja solo.
export type Aire = Extract<Efecto, `aire_${string}`>;
const aires = new Map<Aire, { f: AudioBufferSourceNode; g: GainNode; v: number }>();
/** Pone un aire a cierto volumen, de 0 a 1. En 0 se apaga. */
export function aire(que: Aire, v: number) {
  const ya = aires.get(que); if (ya && Math.abs(ya.v - v) < .02 && (v > 0 || ya.v === 0)) return; const c = lista('sfx'); if (!c || !efectos.audio) { if (c) void prepara(); return; } const t = c.ctx.currentTime;
  if (v <= .01) { if (!ya) return; aires.delete(que); ya.g.gain.cancelScheduledValues(t); ya.g.gain.setTargetAtTime(0, t, .35); ya.f.stop(t + 2.2); ya.f.onended = () => ya.g.disconnect(); return; }
  let q = ya; if (!q) {
    const [desde, dura] = efectos.clips[que][0], f = c.ctx.createBufferSource(), g = c.ctx.createGain(), a = desde + efectos.corrido + ORILLA;
    f.buffer = efectos.audio; f.loop = true; f.loopStart = a; f.loopEnd = a + dura - ORILLA * 3; g.gain.value = 0; f.connect(g).connect(c.efectos); f.start(t, a + Math.random() * 3); q = { f, g, v: 0 }; aires.set(que, q);
  }
  q.v = v; q.g.gain.cancelScheduledValues(t); q.g.gain.setTargetAtTime(v, t, .5);
}
export const callaAires = () => { for (const k of [...aires.keys()]) aire(k, 0); };
export const airesDeAhora = () => Object.fromEntries([...aires].map(([k, q]) => [k, q.v]));
/** Cuántos están sonando: de uno en particular, o todos. */
export const cuantosSuenan = (que?: Efecto) => que ? vivos.get(que)?.length ?? 0 : todos;
