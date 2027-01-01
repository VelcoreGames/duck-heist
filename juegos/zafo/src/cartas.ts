import lista from './cartas.json';
import { H } from './textosNoche';
import type { DatosCarta, Familia, Jugada } from './tipos';

export const CARTAS: Record<number, DatosCarta> = Object.fromEntries((lista as DatosCarta[]).map(c => [c.num, c]));
/** Las de Pregunta o reto que escribió el grupo llevan los puntos de una carta, pero con su propio texto. */
export const cartaDe = (g: Pick<Jugada, 'carta' | 'propia'>): DatosCarta => (g.propia ? { ...CARTAS[g.carta], nombre: CARTAS[g.carta].familia === 'pregunta' ? H.preguntaGrupo : H.retoGrupo, texto: g.propia } : CARTAS[g.carta]);
export const FAMILIAS: Record<Familia, string> = {
  favor: 'Favor', mando: 'Yo mando', juntos: 'Juntos', carino: 'Cariño', reto: 'Reto', verde: 'Respuesta', pregunta: 'Pregunta',
};
