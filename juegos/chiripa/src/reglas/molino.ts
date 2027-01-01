// Molino (nueve fichas): primero se ponen y luego se mueven por las líneas. Con tres en raya le quitas una al otro. Con tres fichas, vuelas.
import type { Final, Jugada, Reglas } from '../tipos.ts';

/** Los 24 puntos: 0 a 7 el cuadro de afuera, 8 a 15 el de en medio y 16 a 23 el de adentro, en el sentido del reloj desde la esquina. */
export const PUNTOS = [0, 1, 2].flatMap(k => { const a = k, b = 6 - k, m = 3; return [[a, a], [m, a], [b, a], [b, m], [b, b], [m, b], [a, b], [a, m]]; }) as [number, number][];
const VECINOS = PUNTOS.map((_, i) => { const k = Math.floor(i / 8), n = i % 8, l = [k * 8 + ((n + 1) % 8), k * 8 + ((n + 7) % 8)]; if (n % 2) { if (k > 0) l.push(i - 8); if (k < 2) l.push(i + 8); } return l; });
export const MOLINOS = [...[0, 1, 2].flatMap(k => [0, 2, 4, 6].map(n => [k * 8 + n, k * 8 + n + 1, k * 8 + ((n + 2) % 8)])), ...[1, 3, 5, 7].map(n => [n, n + 8, n + 16])];
const DE = PUNTOS.map((_, i) => MOLINOS.filter(m => m.includes(i)));

/** `faltan`: cuántas le quedan por poner a cada quien. `quita`: acaba de hacer molino y le toca quitar una. */
export interface Molino { t: number[]; turno: number; faltan: number[]; quita: boolean; sin: number; }
const hace = (t: number[], i: number, s: number) => DE[i].some(m => m.every(x => t[x] === s));
const cuantas = (t: number[], s: number) => t.reduce((a, x) => a + (x === s ? 1 : 0), 0);
export const MOLINO: Reglas<Molino> = {
  nueva: () => ({ t: Array<number>(24).fill(0), turno: 0, faltan: [9, 9], quita: false, sin: 0 }),
  jugadas(e) {
    const s = e.turno ? -1 : 1, { t } = e;
    if (e.quita) { const l = t.flatMap((x, i) => (x === -s ? [i] : [])), sueltas = l.filter(i => !hace(t, i, -s)); return (sueltas.length ? sueltas : l).map(a => ({ a, quita: 1 })); }
    if (e.faltan[e.turno]) return t.flatMap((x, a) => (x ? [] : [{ a }]));
    const vuela = cuantas(t, s) === 3, l: Jugada[] = [];
    t.forEach((x, de) => { if (x === s) for (const a of vuela ? t.keys() : VECINOS[de]) if (!t[a]) l.push({ de, a }); });
    return l;
  },
  aplica(e, m) {
    const t = [...e.t], s = e.turno ? -1 : 1;
    if (e.quita) { t[m.a] = 0; return { ...e, t, quita: false, turno: 1 - e.turno, sin: 0 }; }
    const faltan = [...e.faltan];
    if (m.de === undefined) faltan[e.turno]--; else t[m.de] = 0;
    t[m.a] = s;
    const quita = hace(t, m.a, s) && t.includes(-s);
    return { t, faltan, quita, turno: quita ? e.turno : 1 - e.turno, sin: m.de === undefined ? 0 : e.sin + 1 };
  },
  fin(e): Final | null {
    for (const j of [0, 1]) if (!e.faltan[j] && cuantas(e.t, j ? -1 : 1) < 3) return { gana: 1 - j, porque: 'sinFichas' };
    if (!e.quita && !MOLINO.jugadas(e).length) return { gana: 1 - e.turno, porque: 'encerrado' };
    return e.sin >= 60 ? { gana: null, porque: 'vueltas' } : null;
  },
  valor(e) {
    const { t } = e, n = [cuantas(t, 1) + e.faltan[0], cuantas(t, -1) + e.faltan[1]];
    let v = (n[0] - n[1]) * 100;
    for (const m of MOLINOS) { let a = 0, b = 0; for (const i of m) { if (t[i] > 0) a++; else if (t[i] < 0) b++; } if (a === 3) v += 18; else if (b === 3) v -= 18; else if (a === 2 && !b) v += 12; else if (b === 2 && !a) v -= 12; }
    for (let i = 0; i < 24; i++) if (t[i]) { let libres = 0; for (const x of VECINOS[i]) if (!t[x]) libres++; v += t[i] * (libres * 3 + VECINOS[i].length); }
    return v + (e.quita ? (e.turno ? -70 : 70) : 0);
  },
};
