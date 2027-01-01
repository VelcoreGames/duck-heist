// Backgammon: 15 fichas por lado, dos dados. Hay que usar los dos si se puede; una ficha sola la pueden mandar a la barra.
import type { Final, Jugada } from '../tipos.ts';

/** `t`: en positivo las del lugar 0, que bajan de la 23 a la 0 y salen; en negativo las del lugar 1, que van al revés. `tiro` son los dados que salieron y `dados` los que faltan por usar. */
export interface Backgammon { t: number[]; barra: number[]; fuera: number[]; turno: number; tiro: number[]; dados: number[]; }
export const BARRA = 24, FUERA = 25;
/** La casilla vista por quien juega: 0 a 5 es su casa. */
const mia = (turno: number, i: number) => (turno ? 23 - i : i);
export const nuevoBackgammon = (): Backgammon => { const t = Array<number>(24).fill(0); t[23] = 2; t[12] = 5; t[7] = 3; t[5] = 5; t[0] = -2; t[11] = -5; t[16] = -3; t[18] = -5; return { t, barra: [0, 0], fuera: [0, 0], turno: 0, tiro: [], dados: [] }; };

function con(e: Backgammon, d: number): Jugada[] {
  const j = e.turno, s = j ? -1 : 1, libre = (i: number) => e.t[i] * s >= -1;
  if (e.barra[j]) { const a = mia(j, 24 - d); return libre(a) ? [{ de: BARRA, a, dado: d }] : []; }
  const l: Jugada[] = [];
  let atras = 0; for (let k = 23; k >= 0; k--) if (e.t[mia(j, k)] * s > 0) { atras = k; break; }
  for (let k = 23; k >= 0; k--) {
    const de = mia(j, k);
    if (e.t[de] * s <= 0) continue;
    if (k - d >= 0) { const a = mia(j, k - d); if (libre(a)) l.push({ de, a, dado: d }); }
    else if (atras < 6 && (k - d === -1 || k === atras)) l.push({ de, a: FUERA, dado: d });
  }
  return l;
}
function mueve(e: Backgammon, m: Jugada): Backgammon {
  const t = [...e.t], barra = [...e.barra], fuera = [...e.fuera], dados = [...e.dados], j = e.turno, s = j ? -1 : 1;
  if (m.de === BARRA) barra[j]--; else t[m.de!] -= s;
  if (m.a === FUERA) fuera[j]++; else { if (t[m.a] === -s) { t[m.a] = 0; barra[1 - j]++; } t[m.a] += s; }
  dados.splice(dados.indexOf(m.dado!), 1);
  return { ...e, t, barra, fuera, dados };
}
/** Cuántos dados se alcanzan a usar, jugando lo mejor posible. */
function alcanza(e: Backgammon): number {
  let n = 0;
  for (const d of new Set(e.dados)) for (const m of con(e, d)) { n = Math.max(n, 1 + alcanza(mueve(e, m))); if (n === e.dados.length) return n; }
  return n;
}
/** Las jugadas que se valen: las que dejan usar todos los dados que se pueda y, si solo se puede uno, el más grande. */
export function jugadasBackgammon(e: Backgammon): Jugada[] {
  if (!e.dados.length) return [];
  const n = alcanza(e), l = [...new Set(e.dados)].flatMap(d => con(e, d));
  if (!n) return [];
  if (n === 1 && e.dados.length > 1) { const g = Math.max(...l.map(m => m.dado!)); return l.filter(m => m.dado === g); }
  return l.filter(m => 1 + alcanza(mueve(e, m)) === n);
}
export const tiraDados = (e: Backgammon, rnd = Math.random): Backgammon => { const a = 1 + Math.floor(rnd() * 6), b = 1 + Math.floor(rnd() * 6); return { ...e, tiro: [a, b], dados: a === b ? [a, a, a, a] : [a, b] }; };
export const pasaBackgammon = (e: Backgammon): Backgammon => ({ ...e, turno: 1 - e.turno, tiro: [], dados: [] });
/** Mueve una ficha. Si ya no queda qué mover, le toca al otro. */
export function aplicaBackgammon(e: Backgammon, m: Jugada): Backgammon { const s = mueve(e, m); return finBackgammon(s) || jugadasBackgammon(s).length ? s : pasaBackgammon(s); }
export const finBackgammon = (e: Backgammon): (Final & { doble: boolean }) | null => { for (const j of [0, 1]) if (e.fuera[j] === 15) return { gana: j, porque: 'salio', doble: !e.fuera[1 - j] }; return null; };
/** Cuántos puntos de dado le faltan a alguien para sacar todo. */
export const leFaltan = (e: Backgammon, j: number) => e.t.reduce((a, x, i) => a + (x * (j ? -1 : 1) > 0 ? Math.abs(x) * (mia(j, i) + 1) : 0), e.barra[j] * 25);

function valor(e: Backgammon, j: number): number {
  const s = j ? -1 : 1, o = 1 - j;
  if (e.fuera[j] === 15) return 1e4; if (e.fuera[o] === 15) return -1e4;
  let v = (leFaltan(e, o) - leFaltan(e, j)) * 1 + (e.fuera[j] - e.fuera[o]) * 3 + e.barra[o] * 14 - e.barra[j] * 14;
  let masAtras = -1, otroAtras = 99; // ¿todavía se pueden topar?
  for (let k = 0; k < 24; k++) { const x = e.t[mia(j, k)] * s; if (x > 0) masAtras = k; if (x < 0 && otroAtras === 99) otroAtras = k; }
  const choca = e.barra[0] + e.barra[1] > 0 || otroAtras < masAtras;
  if (!choca) return v * 1.2;
  let cerradas = 0, fila = 0;
  for (let k = 0; k < 24; k++) {
    const x = e.t[mia(j, k)] * s;
    if (x >= 2) { fila++; if (k < 6) { cerradas++; v += 5; } else if (k < 8) v += 3.5; else if (k > 17) v += 3; if (fila > 2) v += fila * 1.6; if (x > 3) v -= (x - 3) * 1.6; } else fila = 0;
    if (x === 1) {
      let peligro = e.barra[o] && k < 6 ? 11 : 0;
      for (let d = 1; d <= 12 && k - d >= 0; d++) if (e.t[mia(j, k - d)] * s < 0) peligro += d <= 6 ? 11 + d : d <= 8 ? 5 : 2;
      v -= Math.min(peligro, 30) / 36 * (24 - k + 6) * 0.9;
    }
  }
  return v + e.barra[o] * cerradas * 5;
}
/** Todas las formas de acabar el turno, sin repetir, con las jugadas que llevan ahí. */
function finales(e: Backgammon): { s: Backgammon; l: Jugada[] }[] {
  const sale = new Map<string, { s: Backgammon; l: Jugada[] }>(), visto = new Set<string>();
  const ve = (x: Backgammon, l: Jugada[]) => {
    const k = `${x.t}|${x.barra}|${x.dados}`;
    if (visto.has(k)) return; visto.add(k);
    const m = finBackgammon(x) ? [] : jugadasBackgammon(x);
    if (!m.length) { const f = `${x.t}|${x.barra}`; if (!sale.has(f)) sale.set(f, { s: x, l }); return; }
    for (const y of m) ve(mueve(x, y), [...l, y]);
  };
  ve(e, []);
  return [...sale.values()];
}
/** La IA escoge todo su turno de una vez. En difícil revisa los 21 tiros que le pueden salir al otro. */
export function piensaBackgammon(e: Backgammon, nivel: string, rnd = Math.random, ms = 1200): Jugada[] {
  const j = e.turno, hasta = performance.now() + ms, ruido = nivel === 'facil' ? 26 : nivel === 'normal' ? 10 : 0;
  const l = finales(e).map(f => ({ ...f, v: valor(f.s, j) + (rnd() - 0.5) * 2 * ruido })).sort((a, b) => b.v - a.v);
  if (nivel !== 'dificil' || l.length < 2 || l[0].v > 5e3) return l[0].l;
  let mejor = l[0], top = -Infinity;
  for (const c of l.slice(0, 4)) {
    let v = 0;
    for (let a = 1; a < 7; a++) for (let b = a; b < 7; b++) {
      let peor = Infinity;
      for (const r of finales({ ...pasaBackgammon(c.s), tiro: [a, b], dados: a === b ? [a, a, a, a] : [a, b] })) { const w = valor(r.s, j); if (w < peor) peor = w; }
      v += peor * (a === b ? 1 : 2);
    }
    if (v > top) { top = v; mejor = c; }
    if (performance.now() > hasta) break;
  }
  return mejor.l;
}
