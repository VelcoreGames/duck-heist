import lista from './cartas.json';
import mazos from './mazos.json';
import type { DatosCarta, Familia, Tarjeta } from './tipos';

export const CARTAS: Record<number, DatosCarta> = Object.fromEntries((lista as DatosCarta[]).map(c => [c.num, c]));
export const TARJETAS: Record<number, Tarjeta> = Object.fromEntries((mazos as Tarjeta[]).map(c => [c.num, c]));
/** Las palabras del mismo tema, para que el impostor adivine. */
export const palabrasDe = (grupo: string | null) => (mazos as Tarjeta[]).filter(c => c.mazo === 'palabra' && c.grupo === grupo);
export const FAMILIAS: Record<Familia, string> = {
  favor: 'Favor', mando: 'Yo mando', juntos: 'Juntos', carino: 'Cariño', reto: 'Reto', verde: 'Respuesta', pregunta: 'Pregunta',
};

export const CORAZON = 'M50 84 C20 62 8 46 8 31 A21 21 0 0 1 50 24 A21 21 0 0 1 92 31 C92 46 80 62 50 84 Z';
