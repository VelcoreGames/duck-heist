// Mancala (kalah): 6 hoyos con 4 semillas. Siembras hacia tu casa; si la última cae ahí, repites; si cae en un hoyo tuyo vacío, te llevas las de enfrente.
import type { Final, Reglas } from '../tipos.ts';

/** 0 a 5 los hoyos del lugar 0 y 6 su casa; 7 a 12 los del lugar 1 y 13 su casa. `camino`: por dónde fue la última siembra. */
export interface Mancala { t: number[]; turno: number; otra: boolean; come: number[]; }
export const siembra = (t: number[], de: number, turno: number) => { const l: number[] = [], salta = turno ? 6 : 13; for (let n = t[de], i = de; n > 0;) { i = (i + 1) % 14; if (i === salta) continue; l.push(i); n--; } return l; };
export const MANCALA: Reglas<Mancala> = {
  nueva: () => ({ t: [4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0], turno: 0, otra: false, come: [] }),
  jugadas: e => { const b = e.turno * 7, l = []; for (let i = b + 5; i >= b; i--) if (e.t[i]) l.push({ a: i }); return l; },
  aplica(e, m) {
    const t = [...e.t], casa = e.turno * 7 + 6, l = siembra(t, m.a, e.turno), u = l[l.length - 1];
    t[m.a] = 0; for (const i of l) t[i]++;
    let come: number[] = [];
    if (u !== casa && u >= e.turno * 7 && u < casa && t[u] === 1 && t[12 - u]) { come = [u, 12 - u]; t[casa] += t[u] + t[12 - u]; t[u] = t[12 - u] = 0; }
    const vacio = (j: number) => { for (let i = j * 7; i < j * 7 + 6; i++) if (t[i]) return false; return true; };
    // Si alguien se queda sin semillas, el otro recoge las suyas y se acaba.
    if (vacio(0) || vacio(1)) for (const j of [0, 1]) for (let i = j * 7; i < j * 7 + 6; i++) { t[j * 7 + 6] += t[i]; t[i] = 0; }
    const otra = u === casa;
    return { t, turno: otra ? e.turno : 1 - e.turno, otra, come };
  },
  fin(e): Final | null { return e.t[6] + e.t[13] === 48 ? { gana: e.t[6] === e.t[13] ? null : e.t[6] > e.t[13] ? 0 : 1, porque: 'cuenta' } : null; },
  valor({ t }) { let v = (t[6] - t[13]) * 10; for (let i = 0; i < 6; i++) v += t[i] * 2 - t[i + 7] * 2; return v; },
};
