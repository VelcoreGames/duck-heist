import type { Ultima } from './tipos';

/** Los cuatro colores de Última carta. Cada uno tiene su figura, para quien no distingue bien los colores. */
export const PALOS = [
  { t: 'Corazón', color: 'carino' }, { t: 'Luna', color: 'juntos' }, { t: 'Hoja', color: 'verde' }, { t: 'Sol', color: 'favor' },
] as const;

/*
 * Un naipe es un número del 0 al 143, igual que en la base (mdu_naipe_color y mdu_naipe_valor).
 * Valor: 1 a 9 son números, 10 salta, 11 cambia la dirección, 12 da dos, 13 cambia el color y 14 es "Me debes una".
 * En Sin piedad también hay 0 (pasa las manos), 15 (tira tu color), 16 (salta a todos), 17 (+4), 18 (+6) y 19 (+10).
 */
export const paloDe = (n: number) => (n < 96 ? Math.floor(n / 24) : n >= 104 && n < 136 ? Math.floor((n - 104) / 8) : null);
export const valorDe = (n: number) => (n < 96 ? Math.floor((n % 24) / 2) + 1 : n < 100 ? 13 : n < 104 ? 14 : n < 136 ? [0, 15, 16, 17][Math.floor(((n - 104) % 8) / 2)] : n < 140 ? 18 : 19);
/** Cuántas cartas da. */
export const daDe = (n: number) => ({ 12: 2, 17: 4, 18: 6, 19: 10 })[valorDe(n)] ?? 0;
/** Si hay cartas juntándose, solo se contesta con una que dé lo mismo o más. */
export const sePuede = (u: Pick<Ultima, 'color' | 'mesa'> & { pila?: number }, n: number) => {
  const arriba = u.mesa[u.mesa.length - 1];
  return u.pila ? daDe(n) >= daDe(arriba) : paloDe(n) === null || paloDe(n) === u.color || valorDe(n) === valorDe(arriba);
};

const ACCION: Record<number, string> = { 10: 'Salta', 11: 'Voltea', 12: 'Toma dos', 13: 'Cambia color', 14: 'Me debes una', 15: 'Tira tu color', 16: 'Salta a todos', 17: 'Más cuatro', 18: 'Más seis', 19: 'Más diez' };
/** "7 de Luna", "Salta de Sol", "Cambia color". */
export const nombreNaipe = (n: number) => { const v = valorDe(n), c = paloDe(n), t = ACCION[v] ?? v; return c === null ? `${t}` : v === 15 ? `${t}, ${PALOS[c].t}` : `${t} de ${PALOS[c].t}`; };

/** Mi mano por color y luego por número; las que van con todo, al final. */
export const ordenar = (l: number[]) => [...l].sort((a, b) => (paloDe(a) ?? 4) - (paloDe(b) ?? 4) || a - b);

/** A quién le toca después de `de`. */
export function sigueEn({ orden, sentido }: Pick<Ultima, 'orden' | 'sentido'>, de: string | null): string | null {
  const i = orden.indexOf(de ?? '');
  return i < 0 ? null : orden[(i + sentido + orden.length) % orden.length];
}
