// Reversi: pones una ficha y todas las que encierras se voltean a tu color. Gana quien acabe con más.
import type { Final, Jugada, Reglas } from '../tipos.ts';

/** 1 es del lugar 0 y -1 del lugar 1. `paso`: al otro no le tocó porque no podía. */
export interface Reversi { t: number[]; turno: number; paso: boolean; }
const DIR = [-9, -8, -7, -1, 1, 7, 8, 9], RAYO = Array.from({ length: 64 }, (_, i) => DIR.map(d => { const r: number[] = []; let c = i; for (;;) { const k = c & 7, n = c + d; if (n < 0 || n > 63 || Math.abs((n & 7) - k) > 1) break; r.push(n); c = n; } return r; }).filter(r => r.length > 1));
function voltea(t: number[], i: number, s: number): number[] {
  if (t[i]) return [];
  const l: number[] = [];
  for (const r of RAYO[i]) { let n = 0; while (n < r.length && t[r[n]] === -s) n++; if (n && n < r.length && t[r[n]] === s) for (let k = 0; k < n; k++) l.push(r[k]); }
  return l;
}
const de = (t: number[], s: number): Jugada[] => { const l: Jugada[] = []; for (let i = 0; i < 64; i++) { const come = voltea(t, i, s); if (come.length) l.push({ a: i, come }); } return l; };
const PESO = [120, -25, 20, 8, 8, 20, -25, 120, -25, -45, -4, -4, -4, -4, -45, -25, 20, -4, 12, 3, 3, 12, -4, 20, 8, -4, 3, 2, 2, 3, -4, 8, 8, -4, 3, 2, 2, 3, -4, 8, 20, -4, 12, 3, 3, 12, -4, 20, -25, -45, -4, -4, -4, -4, -45, -25, 120, -25, 20, 8, 8, 20, -25, 120];
export const cuenta = (t: number[]) => [t.filter(x => x > 0).length, t.filter(x => x < 0).length];
export const REVERSI: Reglas<Reversi> = {
  nueva: () => { const t = Array<number>(64).fill(0); t[28] = t[35] = 1; t[27] = t[36] = -1; return { t, turno: 0, paso: false }; },
  jugadas: e => de(e.t, e.turno ? -1 : 1),
  utiles: e => de(e.t, e.turno ? -1 : 1).sort((a, b) => PESO[b.a] - PESO[a.a]),
  aplica(e, m) {
    const t = [...e.t], s = e.turno ? -1 : 1;
    t[m.a] = s; for (const c of m.come!) t[c] = s;
    const otro = de(t, -s).length > 0;
    return { t, turno: otro ? 1 - e.turno : e.turno, paso: !otro };
  },
  fin(e): Final | null {
    if (de(e.t, e.turno ? -1 : 1).length) return null;
    const [a, b] = cuenta(e.t);
    return { gana: a === b ? null : a > b ? 0 : 1, porque: 'cuenta' };
  },
  valor({ t }) {
    let v = 0, n = 0, d = 0;
    for (let i = 0; i < 64; i++) if (t[i]) { n++; d += t[i]; v += t[i] * PESO[i]; }
    for (const [e, l] of [[0, [1, 8, 9]], [7, [6, 15, 14]], [56, [57, 48, 49]], [63, [62, 55, 54]]] as [number, number[]][]) if (t[e]) for (const x of l) if (t[x] === t[e]) v += t[e] * 40; // con la esquina tomada, sus vecinas ya no son peligro
    return n > 52 ? d * 30 + v : v + (de(t, 1).length - de(t, -1).length) * 9 - d * (n < 40 ? 2 : 0);
  },
};
