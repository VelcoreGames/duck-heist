// Dudo: dados tapados. Se dice cuántos hay de una cara entre todos, y quien sigue sube o duda. Los unos valen por cualquiera.
import { azar } from '../tipos.ts';

export interface Puja { j: number; n: number; c: number; }
/** `cierre`: se dudó y todos destaparon. `pierde` es quien pierde un dado. Aquí `turno` es quien habla. */
export interface Dudo { dados: number[][]; turno: number; puja: Puja | null; dichas: Puja[]; cierre: { duda: number; hay: number; pierde: number } | null; gana: number | null; ronda: number; }
export const CARAS_DUDO = [2, 3, 4, 5, 6];
const tira = (n: number, rnd: () => number) => Array.from({ length: n }, () => azar(6, rnd) + 1).sort((a, b) => a - b);
export const nuevoDudo = (gente: number, rnd = Math.random): Dudo => ({ dados: Array.from({ length: gente }, () => tira(5, rnd)), turno: 0, puja: null, dichas: [], cierre: null, gana: null, ronda: 1 });
export const cuantosDudo = (l: number[], c: number) => l.filter(d => d === c || d === 1).length;
export const enJuego = (e: Dudo) => e.dados.reduce((a, l) => a + l.length, 0);
/** Se sube diciendo más dados, de la cara que sea, o los mismos de una cara más alta. */
export const sube = (p: Puja | null, n: number, c: number) => !p || n > p.n || (n === p.n && c > p.c);
const sigue = (e: Dudo, j: number) => { for (let k = 1; k <= e.dados.length; k++) { const q = (j + k) % e.dados.length; if (e.dados[q].length) return q; } return j; };
export const pujas = (e: Dudo) => Array.from({ length: enJuego(e) }, (_, i) => i + 1).flatMap(n => CARAS_DUDO.filter(c => sube(e.puja, n, c)).map(c => ({ n, c })));
export const pujaDudo = (e: Dudo, n: number, c: number): Dudo => { const puja = { j: e.turno, n, c }; return { ...e, puja, dichas: [...e.dichas, puja], turno: sigue(e, e.turno) }; };
export function dudaDudo(e: Dudo): Dudo { const p = e.puja!, hay = e.dados.reduce((a, l) => a + cuantosDudo(l, p.c), 0); return { ...e, cierre: { duda: e.turno, hay, pierde: hay >= p.n ? e.turno : p.j } }; }
/** Quien perdió deja un dado y abre la que sigue, si todavía tiene. */
export function otraDudo(e: Dudo, rnd = Math.random): Dudo {
  const q = e.cierre!.pierde, quedan = e.dados.map((l, j) => l.length - (j === q ? 1 : 0)), vivos = quedan.flatMap((n, j) => (n ? [j] : []));
  const s: Dudo = { dados: quedan.map(n => tira(n, rnd)), turno: q, puja: null, dichas: [], cierre: null, gana: vivos.length === 1 ? vivos[0] : null, ronda: e.ronda + 1 };
  return quedan[q] ? s : { ...s, turno: sigue(s, q) };
}
export type DiceDudo = { n: number; c: number } | null;
/** Qué tan probable es que salgan por lo menos `k` de `n` dados: cada uno atina una de cada tres veces. Se calcula una vez y se guarda. */
const SALEN: number[][] = Array.from({ length: 21 }, (_, n) => { let t = (2 / 3) ** n, s = 1; return Array.from({ length: n + 1 }, (_, i) => { const v = s; s -= t; t *= (n - i) / (i + 1) / 2; return v; }); });
const almenos = (k: number, n: number) => (k <= 0 ? 1 : k > n ? 0 : SALEN[n][k]);
/** La IA (null: duda) solo ve sus dados, cuántos trae cada quien y lo que se ha dicho. */
export function piensaDudo(e: Dudo, nivel: string, rnd = Math.random, ms = 450): DiceDudo {
  const mios = e.dados[e.turno], todos = enJuego(e), l = pujas(e).filter(x => x.n <= (e.puja?.n ?? 0) + 3), p = e.puja, otros = todos - mios.length;
  const cierta = (n: number, c: number) => almenos(n - cuantosDudo(mios, c), otros), hay = p ? cierta(p.n, p.c) : 1;
  if (!l.length) return null;
  if (nivel === 'dificil') return imagina(e, l.map(x => ({ x, v: cierta(x.n, x.c) })).sort((a, b) => b.v - a.v).slice(0, 9).map(o => o.x), rnd, ms);
  if (nivel === 'facil' && rnd() < 0.3) return p && p.n > todos / 3 && rnd() < 0.5 ? null : l.filter(x => x.n <= (p?.n ?? 1) + 1)[azar(Math.min(5, l.length), rnd)] ?? null;
  const v = l.map(x => ({ x, v: cierta(x.n, x.c) + rnd() * (nivel === 'facil' ? 0.5 : 0.25) })).sort((a, b) => b.v - a.v)[0];
  return p && (1 - hay > cierta(v.x.n, v.x.c) || hay < 0.3) ? null : v.x;
}
/** En difícil imagina los dados que no ve, creyéndole más a los que cuadran con lo que cada quien dijo, y juega la ronda muchas veces. */
function imagina(e: Dudo, l: { n: number; c: number }[], rnd: () => number, ms: number): DiceDudo {
  const j = e.turno, g = e.dados.filter(x => x.length).length, ops: DiceDudo[] = e.puja ? [...l, null] : l, v = ops.map(() => 0), hasta = performance.now() + ms;
  const cuadra = (d: number[][]) => e.dichas.reduce((a, x) => a * (x.j === j ? 1 : 0.35 + cuantosDudo(d[x.j], x.c)), 1);
  for (let n = 0; n < 220 && performance.now() < hasta; n++) {
    let x = e, peso = -1;
    for (let t = 0; t < 4; t++) { const dados = e.dados.map((m, i) => (i === j ? m : tira(m.length, rnd))), w = cuadra(dados) * rnd(); if (w > peso) { peso = w; x = { ...e, dados }; } }
    ops.forEach((o, i) => { let s = o ? pujaDudo(x, o.n, o.c) : dudaDudo(x); while (!s.cierre) { const q = piensaDudo(s, 'sensata', rnd); s = q ? pujaDudo(s, q.n, q.c) : dudaDudo(s); } v[i] += s.cierre.pierde === j ? -1 : 1 / (g - 1); });
  }
  return ops[v.indexOf(Math.max(...v))];
}
