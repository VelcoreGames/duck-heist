// Siete y media contra la casa: diez manos con baraja española. Se cuenta en medios: quince medios son siete y media.
import { numEspanol } from '../baraja.ts';
import { revuelve } from '../tipos.ts';

/** En fácil la carta de la casa va a la vista. En difícil se queda con los empates. */
export interface Siete { nivel: string; mazo: number[]; fichas: number; apuesta: number; mia: number[]; casa: number[]; fase: 'apuesta' | 'juega' | 'casa' | 'cierre'; gana: number | null; mano: number; }
export const MANOS = 10, TOPE = 15;
export const medios = (l: number[]) => l.reduce((a, c) => a + (numEspanol(c) < 7 ? (numEspanol(c) + 1) * 2 : 1), 0);
/** "5½", "½", "7". */
export const dichoMedios = (m: number) => `${m > 1 ? Math.floor(m / 2) : ''}${m % 2 ? '½' : ''}` || '0';
const baraja = (rnd: () => number) => revuelve(Array.from({ length: 40 }, (_, i) => i), rnd);
export const nuevaSiete = (nivel = 'normal', rnd = Math.random): Siete => ({ nivel, mazo: baraja(rnd), fichas: 100, apuesta: 0, mia: [], casa: [], fase: 'apuesta', gana: null, mano: 1 });
export function apuestaSiete(e: Siete, n: number, rnd = Math.random): Siete { const m = e.mazo.length < 20 ? baraja(rnd) : e.mazo; return { ...e, mazo: m.slice(2), fichas: e.fichas - n, apuesta: n, mia: [m[0]], casa: [m[1]], fase: 'juega', gana: null }; }
/** Con siete y media o pasándose, ya no hay más que pedir. */
export function pideSiete(e: Siete): Siete { const mia = [...e.mia, e.mazo[0]]; return { ...e, mia, mazo: e.mazo.slice(1), fase: medios(mia) >= TOPE ? 'casa' : 'juega' }; }
export const plantaSiete = (e: Siete): Siete => ({ ...e, fase: 'casa' });
/** La casa pide hasta tener cinco. Si me pasé, ya ganó y no pide. */
export function cierraSiete(e: Siete): Siete {
  const casa = [...e.casa], mazo = [...e.mazo], v = medios(e.mia), duro = e.nivel === 'dificil';
  if (v <= TOPE) while (medios(casa) < 10) casa.push(mazo.shift()!);
  const c = medios(casa), gana = v > TOPE ? -e.apuesta : c > TOPE || v > c ? (v === TOPE ? e.apuesta * 2 : e.apuesta) : v === c && !duro ? 0 : -e.apuesta;
  return { ...e, casa, mazo, gana, fichas: e.fichas + (gana < 0 ? 0 : e.apuesta + gana), fase: 'cierre' };
}
export const acaboSiete = (e: Siete) => e.fase === 'cierre' && (e.mano >= MANOS || e.fichas < 5);
export const otraSiete = (e: Siete): Siete => ({ ...e, mia: [], casa: [], apuesta: 0, gana: null, fase: 'apuesta', mano: e.mano + 1 });
