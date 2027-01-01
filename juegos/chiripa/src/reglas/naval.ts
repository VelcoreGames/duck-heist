// Batalla naval: cada quien esconde cinco barcos en un mar de 10 × 10. Si le atinas, tiras otra vez.
import { azar, revuelve } from '../tipos.ts';

export const FLOTA = [5, 4, 3, 3, 2];
export interface Mar { barcos: number[][]; tiros: number[]; }
/** `mares[0]` es el mío (ahí tira la IA) y `mares[1]` el de ella. */
export interface Naval { mares: Mar[]; turno: number; fase: 'acomoda' | 'juega'; }
/** Las casillas de un barco que empieza en `i`; null si se sale. */
export const pone = (i: number, largo: number, parado: boolean): number[] | null => { const f = Math.floor(i / 10), c = i % 10; return (parado ? f : c) + largo > 10 ? null : Array.from({ length: largo }, (_, k) => i + k * (parado ? 10 : 1)); };
export function acomodo(rnd = Math.random): number[][] {
  for (;;) {
    const usadas = new Set<number>(), l: number[][] = [];
    for (const n of FLOTA) for (let k = 0; k < 60; k++) { const b = pone(azar(100, rnd), n, rnd() < 0.5); if (b && !b.some(x => usadas.has(x))) { b.forEach(x => usadas.add(x)); l.push(b); break; } }
    if (l.length === FLOTA.length) return l;
  }
}
export const nuevaNaval = (rnd = Math.random): Naval => ({ mares: [{ barcos: acomodo(rnd), tiros: [] }, { barcos: acomodo(rnd), tiros: [] }], turno: 0, fase: 'acomoda' });
/** ¿Cabe el barco `k` en esas casillas sin encimarse con los demás? */
export const cabe = (barcos: number[][], k: number, b: number[] | null) => !!b && !barcos.some((o, i) => i !== k && o.some(x => b.includes(x)));
export const hundido = (m: Mar, b: number[]) => b.every(x => m.tiros.includes(x));
export const leAtina = (m: Mar, c: number) => m.barcos.some(b => b.includes(c));
export const acabado = (m: Mar) => m.barcos.every(b => hundido(m, b));
/** Tira el jugador en turno: le pega al mar del otro. */
export function dispara(e: Naval, c: number): Naval {
  const k = 1 - e.turno, mares = e.mares.map((m, i) => (i === k ? { ...m, tiros: [...m.tiros, c] } : m));
  return { ...e, mares, turno: leAtina(mares[k], c) ? e.turno : k };
}
/** A dónde tira la IA. Solo usa lo que vería una persona: dónde cayeron sus tiros, cuáles pegaron y qué barcos ya hundió. */
export function piensaNaval(m: Mar, nivel: string, rnd = Math.random): number {
  const tirado = new Set(m.tiros), libres = Array.from({ length: 100 }, (_, i) => i).filter(i => !tirado.has(i)), hundidas = new Set(m.barcos.filter(b => hundido(m, b)).flat());
  const heridas = m.tiros.filter(t => leAtina(m, t) && !hundidas.has(t)), quedan = m.barcos.filter(b => !hundido(m, b)).map(b => b.length);
  const vecinas = heridas.flatMap(h => [h - 10, h + 10, ...(h % 10 ? [h - 1] : []), ...(h % 10 < 9 ? [h + 1] : [])]).filter(c => c >= 0 && c < 100 && !tirado.has(c));
  if (nivel === 'facil') return vecinas.length && rnd() < 0.6 ? vecinas[azar(vecinas.length, rnd)] : libres[azar(libres.length, rnd)];
  const peso = Array<number>(100).fill(0);
  for (const n of quedan) for (let i = 0; i < 100; i++) for (const parado of [false, true]) {
    const b = pone(i, n, parado);
    if (!b || b.some(x => (tirado.has(x) && !heridas.includes(x)) || hundidas.has(x))) continue;
    const toca = b.filter(x => heridas.includes(x)).length, p = heridas.length ? toca ** 3 * 60 : 1;
    for (const x of b) if (!tirado.has(x)) peso[x] += p;
  }
  if (nivel === 'normal' && !heridas.length) return revuelve(libres, rnd).sort((a, b) => (peso[b] > 0 ? 1 : 0) - (peso[a] > 0 ? 1 : 0))[0];
  return revuelve(libres, rnd).sort((a, b) => peso[b] - peso[a])[0];
}
