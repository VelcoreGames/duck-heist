// El Reto del día: tres partidas con el mismo reparto para todos. Cambian a la medianoche de cada quien.
import { RETOS, deOtros, guardaPartida, leer, partidaDe, poner, type Guardada } from './marcas.ts';
import { juegoDe, opDe, reloj } from './textos.ts';
import { revuelve, semilla, type Op } from './tipos.ts';

/** Por día, cómo va cada uno de los tres: con número mayor que cero ya se cumplió y son los segundos que tomó; con menor, los que lleva sin cumplirlo. */
export type Retos = Record<string, (number | null)[]>;
export interface Reto { n: number; id: string; op: Op; semilla: number; }
export const NIVELES = ['Fácil', 'Normal', 'Difícil'];
const DIAS = 120;

/** De qué sale cada uno. Solo los que se ganan y que empiezan igual con el mismo azar: en Buscaminas, por ejemplo, el campo depende de dónde se toca primero. */
export const BOLSAS: [string, string][][] = [
  [['cuatro', 'facil'], ['memoria', 'facil'], ['tubos', 'facil'], ['sopa', 'facil'], ['reversi', 'facil'], ['quince', 'facil'], ['senku', 'facil'], ['nono', 'facil'], ['adivina', 'normal'], ['mahjong', 'facil'], ['hanoi', 'normal'], ['brisca', 'facil'], ['timbiriche', 'facil'], ['trece', 'facil']],
  [['sudoku', 'facil'], ['damas', 'facil'], ['nono', 'normal'], ['solitario', 'facil'], ['tubos', 'normal'], ['mancala', 'normal'], ['mahjong', 'normal'], ['cinco', 'normal'], ['sopa', 'normal'], ['escoba', 'normal'], ['memoria', 'normal'], ['cuatro', 'normal'], ['senku', 'normal'], ['brisca', 'normal'], ['reversi', 'normal'], ['blanca', 'facil'], ['picos', 'normal']],
  [['sudoku', 'normal'], ['solitario', 'normal'], ['mahjong', 'dificil'], ['hanoi', 'dificil'], ['damas', 'normal'], ['tubos', 'dificil'], ['blanca', 'normal'], ['nono', 'dificil'], ['memoria', 'dificil'], ['molino', 'normal'], ['sopa', 'dificil'], ['quince', 'normal'], ['trece', 'normal'], ['sudoku', 'dificil'], ['spider', 'normal'], ['ajedrez', 'facil'], ['cinco', 'dificil'], ['picos', 'dificil'], ['mancala', 'dificil']],
];
/** El día de aquí, no el de Londres. */
export const claveDia = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const numero = (dia: string) => Math.round(Date.parse(`${dia}T00:00:00Z`) / 864e5), resta = (dia: string, n: number) => new Date((numero(dia) - n) * 864e5).toISOString().slice(0, 10);

/** Los tres de un día. Cada bolsa se recorre completa antes de repetir, y el mismo día no sale dos veces el mismo juego. */
export function retosDe(dia: string): Reto[] {
  const d = numero(dia), van = new Set<string>();
  return BOLSAS.map((bolsa, n) => {
    const l = revuelve(bolsa, semilla(77 + n * 13 + Math.floor(d / bolsa.length)));
    let k = d % l.length; while (van.has(l[k][0])) k = (k + 1) % l.length;
    const [id, nivel] = l[k]; van.add(id);
    return { n, id, op: opDe(juegoDe(id)!, { nivel }), semilla: d * 3 + n };
  });
}

const mios = () => leer<Retos>(RETOS, {});
const junto = (a: number | null = null, b: number | null = null) => (a === null ? b : b === null ? a : a > 0 && b > 0 ? Math.min(a, b) : a > 0 ? a : b > 0 ? b : Math.min(a, b));
/** Lo de todos los aparatos de la cuenta. */
export function misRetos(): Retos {
  const s: Retos = {};
  for (const r of [mios(), ...deOtros().map(o => o.r ?? {})]) for (const [dia, l] of Object.entries(r)) s[dia] = [0, 1, 2].map(n => junto(s[dia]?.[n], l[n]));
  return s;
}
function anota(dia: string, n: number, v: number) {
  const r = mios(), l = [0, 1, 2].map(k => (k === n ? junto(r[dia]?.[k], v) : r[dia]?.[k] ?? null));
  poner(RETOS, Object.fromEntries(Object.entries({ ...r, [dia]: l }).sort(([a], [b]) => (a < b ? 1 : -1)).slice(0, DIAS)));
}
/** El tiempo corre desde el primer intento, para que empezar otra vez no sea ventaja. */
export const avanzaReto = (dia: string, n: number, seg: number) => { if (seg > 0) anota(dia, n, -seg); };
export const cumpleReto = (dia: string, n: number, seg: number) => anota(dia, n, Math.max(1, seg));
export const van = (l?: (number | null)[]) => { const s = (l ?? []).filter((x): x is number => x !== null && x > 0); return { hechos: s.length, seg: s.reduce((a, x) => a + x, 0) }; };

/** Cuántos días seguidos se ha cumplido por lo menos uno. El de hoy todavía puede faltar. */
export function rachaRetos(r = misRetos(), hoy = claveDia()): number {
  let k = van(r[hoy]).hechos ? 0 : 1, n = 0;
  for (; van(r[resta(hoy, k)]).hechos; k++) n++;
  return n;
}
export const mejorRacha = (r = misRetos()) => Object.keys(r).reduce((a, d) => Math.max(a, van(r[d]).hechos ? rachaRetos(r, d) : 0), 0);
/** Los últimos siete días, del más viejo a hoy. */
export const semana = (r = misRetos(), hoy = claveDia()) => Array.from({ length: 7 }, (_, i) => { const d = resta(hoy, 6 - i); return { d, hechos: van(r[d]).hechos, letra: 'DLMMJVS'[new Date(`${d}T12:00:00Z`).getUTCDay()], hoy: d === hoy }; });

const LLAVE = (n: number) => `reto${n}`;
export const partidaReto = (dia: string, n: number): Guardada | null => { const g = partidaDe(LLAVE(n)); return g?.dia === dia ? g : null; };
export const guardaReto = (dia: string, n: number, g: Omit<Guardada, 'v' | 'dia'> | null) => guardaPartida(LLAVE(n), g && { ...g, dia });

/** Lo que se le manda a alguien: sin contar qué tocó ni cómo se resuelve. */
export const paraMandar = (dia: string, l: (number | null)[], nombre: string) => `Reto del día de ${nombre}, ${new Date(`${dia}T12:00:00`).toLocaleDateString('es-MX', { day: 'numeric', month: 'long' })}\n${NIVELES.map((t, n) => `${(l[n] ?? 0) > 0 ? '🟩' : '⬜'} ${t}${(l[n] ?? 0) > 0 ? ` ${reloj(l[n]!)}` : ''}`).join('\n')}\n`;
