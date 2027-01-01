// Damas de 8 × 8 como se juegan en español: comer es obligatorio y hay que comer lo más que se pueda; la dama vuela y el peón no come para atrás.
import type { Final, Jugada, Reglas } from '../tipos.ts';

/** 1 peón y 2 dama del lugar 0 (abajo); en negativo, los del lugar 1. `sin` cuenta los turnos sin comer ni mover un peón. */
export interface Damas { t: number[]; turno: number; sin: number; }
const dentro = (f: number, c: number) => f >= 0 && f < 8 && c >= 0 && c < 8, DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
export const negra = (i: number) => ((i >> 3) + i) % 2 === 1;

function capturas(t: number[], i: number, s: number): Jugada[] {
  const l: Jugada[] = [], reina = Math.abs(t[i]) === 2, suelo = [...t];
  suelo[i] = 0; // al ir brincando, la casilla de donde salió ya está libre
  const sigue = (c: number, camino: number[], come: number[]) => {
    for (const [a, b] of DIAG) {
      if (!reina && a !== -s) continue;
      let f = (c >> 3) + a, k = (c & 7) + b;
      if (reina) while (dentro(f, k) && !suelo[f * 8 + k]) { f += a; k += b; }
      if (!dentro(f, k)) continue;
      const q = f * 8 + k;
      // La que ya se comió sigue en el tablero hasta acabar: estorba y no se brinca dos veces.
      if (suelo[q] * s >= 0 || come.includes(q)) continue;
      for (f += a, k += b; dentro(f, k) && !suelo[f * 8 + k]; f += a, k += b) {
        const d = f * 8 + k, m = { de: i, a: d, camino: [...camino, d], come: [...come, q] };
        l.push(m); sigue(d, m.camino, m.come);
        if (!reina) break;
      }
    }
  };
  sigue(i, [], []);
  return l;
}

export const DAMAS: Reglas<Damas> = {
  nueva: () => ({ t: Array.from({ length: 64 }, (_, i) => (negra(i) ? (i < 24 ? -1 : i > 39 ? 1 : 0) : 0)), turno: 0, sin: 0 }),
  jugadas({ t, turno }) {
    const s = turno ? -1 : 1, come: Jugada[] = [], anda: Jugada[] = [];
    for (let i = 0; i < 64; i++) if (t[i] * s > 0) come.push(...capturas(t, i, s));
    if (come.length) {
      const n = Math.max(...come.map(m => m.come!.length)), l = come.filter(m => m.come!.length === n), reinas = (m: Jugada) => m.come!.filter(c => Math.abs(t[c]) === 2).length, r = Math.max(...l.map(reinas));
      return l.filter(m => reinas(m) === r);
    }
    for (let i = 0; i < 64; i++) {
      if (t[i] * s <= 0) continue;
      const reina = Math.abs(t[i]) === 2;
      for (const [a, b] of DIAG) {
        if (!reina && a !== -s) continue;
        for (let f = (i >> 3) + a, k = (i & 7) + b; dentro(f, k) && !t[f * 8 + k]; f += a, k += b) { anda.push({ de: i, a: f * 8 + k }); if (!reina) break; }
      }
    }
    return anda;
  },
  aplica({ t, turno, sin }, m) {
    const n = [...t], p = n[m.de!], s = turno ? -1 : 1;
    n[m.de!] = 0; for (const c of m.come ?? []) n[c] = 0;
    n[m.a] = p === s && (turno ? m.a > 55 : m.a < 8) ? 2 * s : p;
    return { t: n, turno: 1 - turno, sin: m.come || Math.abs(p) === 1 ? 0 : sin + 1 };
  },
  fin(e): Final | null {
    if (!DAMAS.jugadas(e).length) return { gana: 1 - e.turno, porque: e.t.some(p => p * (e.turno ? -1 : 1) > 0) ? 'encerrado' : 'sinFichas' };
    return e.sin >= 40 ? { gana: null, porque: 'vueltas' } : null;
  },
  valor({ t, turno }) {
    let v = 0, n = 0;
    for (let i = 0; i < 64; i++) {
      const p = t[i];
      if (!p) continue;
      n++;
      const f = i >> 3, c = i & 7, medio = c > 1 && c < 6 ? 4 : 0;
      if (p === 1) v += 100 + (7 - f) * 4 + medio + (f === 7 ? 9 : 0); else if (p === -1) v -= 100 + f * 4 + medio + (f === 0 ? 9 : 0);
      else v += (p > 0 ? 1 : -1) * (330 + medio * 3);
    }
    // Con pocas fichas, al que va ganando le conviene cambiar una por una.
    return v + (v > 0 ? 24 - n : n - 24) * (Math.abs(v) > 90 ? 3 : 0) + (turno ? -3 : 3);
  },
};
