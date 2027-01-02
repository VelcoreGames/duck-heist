// Los tres lugares que se atracan: el banco, el tren del pan y la sucursal. A qué piso del banco equivale cada tramo o piso y cómo se dice dónde vas.
// El banco usa los pisos 0 a 5, el tren del 10 al 13 y la sucursal del 20 al 22: un código nunca los mezcla y un juego viejo no abre uno guardado que no conoce.
import { FLOOR_NAMES_ES } from '../game/i18n';

export type Lugar = 'banco' | 'tren' | 'sucursal';
export const TREN = 10;
export const TRAMOS = ['Equipaje', 'Pasajeros', 'Comedor', 'Máquina'];
/** Los pisos del banco que igualan en dureza a cada tramo: 2, 3, 5 y 6. */
const EQUIVALE = [1, 2, 4, 5];
/** La sucursal, el atraco corto: tres pisos con la dureza de los tres primeros del banco y la facha de la entrada, las oficinas y la bóveda. */
export const SUCURSAL = 20;
export const PISOS_SUCURSAL = ['Ventanillas', 'Oficinas', 'Bóveda chica'];
const FACHA = [0, 1, 4];

export const esTren = (piso: number) => piso >= TREN && piso < TREN + TRAMOS.length;
export const esSucursal = (piso: number) => piso >= SUCURSAL && piso < SUCURSAL + PISOS_SUCURSAL.length;
/** Qué tramo es, contando desde cero. */
export const tramo = (piso: number) => Math.max(0, Math.min(TRAMOS.length - 1, piso - TREN));
/** El piso del banco con la misma dureza, la misma gente y los mismos precios. Uno del banco es él mismo. */
export const equivale = (piso: number) => esTren(piso) ? EQUIVALE[tramo(piso)] : esSucursal(piso) ? piso - SUCURSAL : piso;
/** El piso del banco al que se parece, por sus muebles, sus paredes y cómo suena. */
export const seVeComo = (piso: number) => esSucursal(piso) ? FACHA[piso - SUCURSAL] : piso;
/** Los muebles van de veinte en veinte: seis pisos del banco, los cuatro tramos y al final lo que hay en los techos. */
export const NIVEL_TECHO = FLOOR_NAMES_ES.length + TRAMOS.length;
export const nivelMuebles = (piso: number, techo = false) => techo ? NIVEL_TECHO : esTren(piso) ? FLOOR_NAMES_ES.length + tramo(piso) : Math.max(0, Math.min(FLOOR_NAMES_ES.length - 1, seVeComo(piso)));

export const lugarDe = (piso: number): Lugar => esTren(piso) ? 'tren' : esSucursal(piso) ? 'sucursal' : 'banco';
export const sanaLugar = (q: unknown): Lugar => q === 'tren' || q === 'sucursal' ? q : 'banco';
export const primerPiso = (l: Lugar) => l === 'tren' ? TREN : l === 'sucursal' ? SUCURSAL : 0;
export const pisoValido = (piso: unknown): piso is number => Number.isInteger(piso) && (esTren(piso as number) || esSucursal(piso as number) || (piso as number) >= 0 && (piso as number) < FLOOR_NAMES_ES.length);
export const esUltimo = (piso: number) => esTren(piso) ? tramo(piso) === TRAMOS.length - 1 : esSucursal(piso) ? piso === SUCURSAL + PISOS_SUCURSAL.length - 1 : piso >= FLOOR_NAMES_ES.length - 1;
export const siguientePiso = (piso: number): number | null => esUltimo(piso) ? null : piso + 1;

/** Cómo se dice dónde vas: "Piso 3" de 6, "Tramo 2" de 4 o "Piso 1" de 3, con su nombre. */
export function donde(piso: number) {
  const lugar = lugarDe(piso), tren = lugar === 'tren', n = piso - primerPiso(lugar) + 1, l = tren ? TRAMOS : lugar === 'sucursal' ? PISOS_SUCURSAL : FLOOR_NAMES_ES, palabra = tren ? 'Tramo' : 'Piso';
  return { lugar, tren, n, de: l.length, palabra, dice: `${palabra} ${n}`, nombre: l[n - 1] ?? '' };
}
