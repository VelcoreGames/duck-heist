import type { Ultima } from './tipos';

/** Los cuatro colores de Última carta. Cada uno tiene su figura, para quien no distingue bien los colores. */
export const PALOS = [
  { t: 'Corazón', color: 'carino' }, { t: 'Luna', color: 'juntos' }, { t: 'Hoja', color: 'verde' }, { t: 'Sol', color: 'favor' },
] as const;

/*
 * Un naipe es un número del 0 al 103, igual que en la base (mdu_naipe_color y mdu_naipe_valor).
 * Valor: 1 a 9 son números, 10 salta, 11 cambia la dirección, 12 da dos, 13 cambia el color y 14 es "Me debes una".
 */
export const paloDe = (n: number) => (n < 96 ? Math.floor(n / 24) : null);
export const valorDe = (n: number) => (n < 96 ? Math.floor((n % 24) / 2) + 1 : n < 100 ? 13 : 14);
export const sePuede = (u: Pick<Ultima, 'color' | 'mesa'>, n: number) => n >= 96 || paloDe(n) === u.color || valorDe(n) === valorDe(u.mesa[u.mesa.length - 1]);

const ACCION: Record<number, string> = { 10: 'Salta', 11: 'Voltea', 12: 'Toma dos' };
/** "7 de Luna", "Salta de Sol", "Cambia color". */
export const nombreNaipe = (n: number) => { const v = valorDe(n), c = paloDe(n); return c === null ? (v === 13 ? 'Cambia color' : 'Me debes una') : `${ACCION[v] ?? v} de ${PALOS[c].t}`; };

/** Mi mano por color y luego por número; las que van con todo, al final. */
export const ordenar = (l: number[]) => [...l].sort((a, b) => a - b);

/** A quién le toca después de `de`. */
export function sigueEn({ orden, sentido }: Pick<Ultima, 'orden' | 'sentido'>, de: string | null): string | null {
  const i = orden.indexOf(de ?? '');
  return i < 0 ? null : orden[(i + sentido + orden.length) % orden.length];
}
