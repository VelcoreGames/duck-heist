// Cuánta ayuda da cada nivel. En fácil se marca lo que se puede jugar; en normal y en difícil cada quien se da cuenta, y los errores cuentan.
import { createContext, useMemo, useState } from 'react';
import type { Op } from './tipos';

/** p: pistas; d: veces que se puede deshacer. */
export type Cual = 'p' | 'd';
/** Contra la IA, deshacer es regresar la jugada; aquí cuenta más que en un acertijo. */
const CONTRA = ['ajedrez', 'damas', 'chinas', 'reversi', 'cuatro', 'gato', 'cinco', 'molino', 'timbiriche', 'mancala'];
/** En estos, deshacer es lo mismo que borrar lo que uno puso, o acomodarse antes de acabar su turno. */
const LIBRES = ['sudoku', 'nono', 'backgammon'];
/** Juegos donde no hay botón de pista. */
const SIN_PISTA = ['naval', 'poker', 'veintiuna', 'siete', 'quince', 'memoria', 'repite', 'secreta'];
const PISTAS: Record<string, number> = { facil: 3, normal: 1, dificil: 0 };
const tope = (id: string, nivel: string, c: Cual) => (c === 'p' ? PISTAS[nivel] ?? 1 : nivel === 'facil' || LIBRES.includes(id) ? Infinity : CONTRA.includes(id) ? (nivel === 'dificil' ? 0 : 3) : nivel === 'dificil' ? 3 : 10);

/** Si se le señala lo que puede jugar: en fácil y en la partida guiada. */
export const conAyuda = (p: { op: Op; mira?: unknown }) => p.op.nivel === 'facil' || !!p.mira;

interface Quedan { tope: (c: Cual) => number; quedan: (c: Cual) => number; usa: (c: Cual) => void; }
export const Ayudas = createContext<Quedan>({ tope: () => Infinity, quedan: () => Infinity, usa: () => {} });

const CLAVE = 'ch_ayudas', lee = (): Record<string, [number, number]> => { try { return JSON.parse(localStorage.getItem(CLAVE) ?? '{}') as Record<string, [number, number]>; } catch { return {}; } };
const guarda = (k: string, v: [number, number] | null) => { const t = lee(); if (v) t[k] = v; else delete t[k]; try { localStorage.setItem(CLAVE, JSON.stringify(t)); } catch { /* modo privado */ } };
/** Las que lleva gastadas esta partida. Se guardan con ella: salir y volver a entrar no las regresa. */
export function useAyudas(id: string, nivel: string, { sigue, libre, reto }: { sigue: boolean; libre: boolean; reto?: number }) {
  const k = reto === undefined ? id : `reto${reto}`, [van, setVan] = useState<[number, number]>(() => { const v = sigue ? lee()[k] : undefined; if (!v) guarda(k, null); return v ?? [0, 0]; });
  const valor = useMemo<Quedan>(() => {
    const t = (c: Cual) => (libre ? Infinity : tope(id, nivel, c)), i = (c: Cual) => (c === 'p' ? 0 : 1);
    return { tope: t, quedan: c => Math.max(0, t(c) - van[i(c)]), usa: c => { const v: [number, number] = [...van]; v[i(c)]++; setVan(v); guarda(k, v); } };
  }, [van, libre, nivel, k]);
  return { valor, limpia: () => { setVan([0, 0]); guarda(k, null); } };
}

/** Lo que se dice al escoger el nivel. */
export function dichoAyuda(id: string, nivel: string): string | null {
  if (['naval', 'memoria', 'repite', 'secreta'].includes(id)) return null;
  if (id === 'veintiuna' || id === 'siete') return nivel === 'dificil' ? 'Tú llevas la cuenta de tus cartas.' : null;
  if (id === 'poker') return nivel === 'facil' ? 'Te decimos qué mano llevas.' : 'Tú te fijas qué mano llevas.';
  if (SIN_PISTA.includes(id)) return null;
  if (id === 'adivina') return nivel === 'dificil' ? 'Sin pista.' : 'Una pista por palabra.';
  return nivel === 'facil' ? 'Con ayudas y 3 pistas por partida.' : nivel === 'normal' ? 'Tú te fijas qué jugar. Una sola pista por partida.' : CONTRA.includes(id) ? 'Sin pistas y sin deshacer.' : 'Sin pistas ni ayudas.';
}
