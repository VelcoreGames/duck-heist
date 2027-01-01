/** Los cuatro colores de Última carta. Cada uno tiene su figura, para quien no distingue bien los colores. */
export const PALOS = [
  { t: 'Corazón', color: 'carino' }, { t: 'Luna', color: 'juntos' }, { t: 'Hoja', color: 'verde' }, { t: 'Sol', color: 'favor' },
] as const;

/*
 * Un naipe es un número del 0 al 103.
 * Valor: 1 a 9 son números, 10 salta, 11 cambia la dirección, 12 da dos, 13 cambia el color y 14 da tres a quien escojas.
 */
export const paloDe = (n: number) => (n < 96 ? Math.floor(n / 24) : null);
export const valorDe = (n: number) => (n < 96 ? Math.floor((n % 24) / 2) + 1 : n < 100 ? 13 : 14);
/** Cuántas cartas da. */
export const daDe = (n: number) => ({ 12: 2, 14: 3 })[valorDe(n)] ?? 0;
const ACCION: Record<number, string> = { 10: 'Salta', 11: 'Voltea', 12: 'Toma dos', 13: 'Cambia color', 14: 'Más tres' };
/** "7 de Luna", "Salta de Sol", "Cambia color". */
export const nombreNaipe = (n: number) => { const v = valorDe(n), c = paloDe(n), t = ACCION[v] ?? v; return c === null ? `${t}` : `${t} de ${PALOS[c].t}`; };

/** Mi mano por color y luego por número; las que van con todo, al final. */
export const ordenar = (l: number[]) => [...l].sort((a, b) => (paloDe(a) ?? 4) - (paloDe(b) ?? 4) || a - b);
