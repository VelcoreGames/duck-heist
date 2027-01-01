// Las tarjetas de los juegos de preguntas. Van aparte de las cartas porque pesan: solo las baja quien juega a uno de esos.
import mazos from './mazos.json';
import type { Tarjeta } from './tipos';

export const LISTA = mazos as Tarjeta[];
export const TARJETAS: Record<number, Tarjeta> = Object.fromEntries(LISTA.map(c => [c.num, c]));
/** Las palabras del mismo tema, para que el impostor adivine. */
export const palabrasDe = (grupo: string | null) => LISTA.filter(c => c.mazo === 'palabra' && c.grupo === grupo);
