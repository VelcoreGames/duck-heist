// El tren del pan: sus cuatro tramos, a qué piso del banco equivale cada uno y cómo se dice dónde vas.
// El banco usa los pisos 0 a 5 y el tren del 10 al 13: un código nunca mezcla los dos y un juego viejo no abre un tren guardado.
import { FLOOR_NAMES_ES } from '../game/i18n';

export type Lugar = 'banco' | 'tren';
export const TREN = 10;
export const TRAMOS = ['Equipaje', 'Pasajeros', 'Comedor', 'Máquina'];
/** Los pisos del banco que igualan en dureza a cada tramo: 2, 3, 5 y 6. */
const EQUIVALE = [1, 2, 4, 5];

export const esTren = (piso: number) => piso >= TREN && piso < TREN + TRAMOS.length;
/** Qué tramo es, contando desde cero. */
export const tramo = (piso: number) => Math.max(0, Math.min(TRAMOS.length - 1, piso - TREN));
/** El piso del banco con la misma dureza, la misma gente y los mismos precios. Uno del banco es él mismo. */
export const equivale = (piso: number) => esTren(piso) ? EQUIVALE[tramo(piso)] : piso;
/** Los muebles van de veinte en veinte: seis pisos del banco, los cuatro tramos y al final lo que hay en los techos. */
export const NIVEL_TECHO = FLOOR_NAMES_ES.length + TRAMOS.length;
export const nivelMuebles = (piso: number, techo = false) => techo ? NIVEL_TECHO : esTren(piso) ? FLOOR_NAMES_ES.length + tramo(piso) : Math.max(0, Math.min(FLOOR_NAMES_ES.length - 1, piso));

export const lugarDe = (piso: number): Lugar => esTren(piso) ? 'tren' : 'banco';
export const sanaLugar = (q: unknown): Lugar => q === 'tren' ? 'tren' : 'banco';
export const primerPiso = (l: Lugar) => l === 'tren' ? TREN : 0;
export const pisoValido = (piso: unknown): piso is number => Number.isInteger(piso) && (esTren(piso as number) || (piso as number) >= 0 && (piso as number) < FLOOR_NAMES_ES.length);
export const esUltimo = (piso: number) => esTren(piso) ? tramo(piso) === TRAMOS.length - 1 : piso >= FLOOR_NAMES_ES.length - 1;
export const siguientePiso = (piso: number): number | null => esUltimo(piso) ? null : piso + 1;

/** Cómo se dice dónde vas: "Piso 3" de 6 o "Tramo 2" de 4, con su nombre. */
export function donde(piso: number) {
  const tren = esTren(piso), n = tren ? tramo(piso) + 1 : piso + 1, de = (tren ? TRAMOS : FLOOR_NAMES_ES).length, palabra = tren ? 'Tramo' : 'Piso';
  return { tren, n, de, palabra, dice: `${palabra} ${n}`, nombre: (tren ? TRAMOS[n - 1] : FLOOR_NAMES_ES[piso]) ?? '' };
}
