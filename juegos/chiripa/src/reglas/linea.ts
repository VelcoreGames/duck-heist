// Los de juntar varias en línea: gato (3 de 3 × 3), cuatro en línea (las fichas caen) y cinco en línea.
import { azar, type Final, type Jugada, type Reglas } from '../tipos.ts';

/** 1 es del lugar 0 y -1 del lugar 1. `ult` es la última que se puso. */
export interface Linea { t: number[]; turno: number; ult: number; n: number; }
interface Forma { w: number; h: number; k: number; cae: boolean; ventanas: number[][]; de: number[][]; }
function forma(w: number, h: number, k: number, cae: boolean): Forma {
  const ventanas: number[][] = [], de: number[][] = Array.from({ length: w * h }, () => []);
  for (let f = 0; f < h; f++) for (let c = 0; c < w; c++) for (const [a, b] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
    const ff = f + a * (k - 1), cc = c + b * (k - 1);
    if (ff >= h || cc < 0 || cc >= w) continue;
    const l = Array.from({ length: k }, (_, i) => (f + a * i) * w + c + b * i);
    for (const i of l) de[i].push(ventanas.length); ventanas.push(l);
  }
  return { w, h, k, cae, ventanas, de };
}
export const GATO_F = forma(3, 3, 3, false), CUATRO_F = forma(7, 6, 4, true), CINCO_F = forma(13, 13, 5, false);
/** La línea que ganó, para marcarla. */
export function lineaQueGana(F: Forma, e: Linea): number[] {
  if (e.ult < 0) return [];
  const s = e.t[e.ult];
  return [...new Set(F.de[e.ult].filter(v => F.ventanas[v].every(i => e.t[i] === s)).flatMap(v => F.ventanas[v]))];
}
function reglas(F: Forma, valor: (e: Linea) => number, utiles?: (e: Linea) => Jugada[]): Reglas<Linea> {
  const orden = F.cae ? [3, 2, 4, 1, 5, 0, 6] : [];
  return {
    nueva: () => ({ t: Array<number>(F.w * F.h).fill(0), turno: 0, ult: -1, n: 0 }),
    jugadas: e => (F.cae ? orden.flatMap(c => { for (let f = F.h - 1; f >= 0; f--) if (!e.t[f * F.w + c]) return [{ a: f * F.w + c }]; return []; }) : e.t.flatMap((x, a) => (x ? [] : [{ a }]))),
    utiles,
    aplica(e, m) { const t = [...e.t]; t[m.a] = e.turno ? -1 : 1; return { t, turno: 1 - e.turno, ult: m.a, n: e.n + 1 }; },
    fin(e): Final | null { return e.ult >= 0 && lineaQueGana(F, e).length ? { gana: 1 - e.turno, porque: 'linea' } : e.n === F.w * F.h ? { gana: null, porque: 'lleno' } : null; },
    valor,
  };
}
export const GATO = reglas(GATO_F, () => 0);
export const CUATRO = reglas(CUATRO_F, ({ t }) => {
  let v = 0;
  for (const l of CUATRO_F.ventanas) { let a = 0, b = 0; for (const i of l) { if (t[i] > 0) a++; else if (t[i] < 0) b++; } if (a && !b) v += a === 3 ? 30 : a === 2 ? 6 : 1; else if (b && !a) v -= b === 3 ? 30 : b === 2 ? 6 : 1; }
  for (let f = 0; f < 6; f++) v += t[f * 7 + 3] * 5;
  return v;
});
const P = [0, 1, 12, 110, 1400, 1e5];
/** Cuánto conviene poner aquí: lo que armo yo más lo que le quito al otro. */
function promete(t: number[], i: number, s: number): number {
  let v = 0;
  for (const w of CINCO_F.de[i]) { let a = 0, b = 0; for (const x of CINCO_F.ventanas[w]) { if (t[x] === s) a++; else if (t[x] === -s) b++; } if (!b) v += P[a + 1] - P[a]; if (!a && b) v += (P[b + 1] - P[b]) * 0.9; }
  return v;
}
const CERCA = Array.from({ length: 169 }, (_, i) => { const l: number[] = []; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const f = Math.floor(i / 13) + a, c = (i % 13) + b; if ((a || b) && f >= 0 && f < 13 && c >= 0 && c < 13) l.push(f * 13 + c); } return l; });
export const mejoresCinco = (e: Linea, cuantas: number): { a: number; v: number }[] => {
  if (!e.n) return [{ a: 84, v: 1 }];
  const van = new Set<number>(); e.t.forEach((x, i) => { if (x) for (const c of CERCA[i]) if (!e.t[c]) van.add(c); });
  return [...van].map(a => ({ a, v: promete(e.t, a, e.turno ? -1 : 1) })).sort((a, b) => b.v - a.v).slice(0, cuantas);
};
export const CINCO = reglas(CINCO_F, ({ t, turno }) => {
  let v = 0;
  const s = turno ? -1 : 1;
  for (const l of CINCO_F.ventanas) { let a = 0, b = 0; for (const i of l) { if (t[i] === s) a++; else if (t[i] === -s) b++; } if (a && !b) v += P[a] * (a > 2 ? 2.2 : 1.2); else if (b && !a) v -= P[b]; } // a quien le toca, sus tres y sus cuatro valen más
  return v * s;
}, e => mejoresCinco(e, 9).map(x => ({ a: x.a })));
/** Cinco en línea en fácil: se fija en lo obvio y a veces se distrae. */
export function cincoFacil(e: Linea, rnd = Math.random): Jugada { const l = mejoresCinco(e, 8); return { a: (l[0].v >= 9e4 && rnd() < 0.9 ? l[0] : l[azar(Math.min(l.length, 5), rnd)]).a }; }
