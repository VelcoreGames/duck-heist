// Qué se lee en voz alta de cada juego. Solo lo que ya ven todos: nunca lo secreto (la palabra del Impostor, lo que hay que actuar, la de Paranoia) ni nada subido de tono.
import type { DeUno, Partida, Sale } from './celular';
import { HUECO } from './rondas.ts';
import { esCaliente } from './textos.ts';
import type { Ronda, Tarjeta } from './tipos';

/** El espacio en blanco se oye como una pausa. */
const suelto = (t: string) => t.replace(HUECO, '…').replace(/…\.$/, '…');
const conOpciones = (t: string, l: string[] = []) => [suelto(t), ...l].join(l.length ? '. ' : '');
const entre = (l: string[] = []) => l.join(' o ');

/** Lo que dice la ronda. `completa`: la frase ganadora ya con su respuesta. */
export function leeRonda(r: Ronda, carta: Tarjeta | null, completa: string | null = null): string {
  if (esCaliente(r.juego) || carta?.picante) return '';
  const t = r.propia ?? carta?.nombre ?? '';
  if (r.fase === 'resultado') return r.juego === 'frase' && completa ? completa : r.juego === 'paranoia' && r.mas?.salio ? t : '';
  if (r.juego === 'cuento') return r.fase === 'preparar' || r.fase === 'responder' ? t : '';
  if (r.fase !== 'responder') return '';
  switch (r.juego) {
    case 'nunca': case 'probable': case 'telepatia': case 'piensen': case 'fondo': case 'frase': return suelto(t);
    case 'conoces': return conOpciones(t, carta?.opciones);
    case 'sintonia': return `${entre(carta?.opciones)}. ${r.pista ? `La pista es: ${r.pista}` : ''}`.trim();
    case 'basta': return r.mas?.letra ? `Letra ${r.mas.letra}` : '';
    default: return '';
  }
}
/** Lo mismo, con un solo celular. */
export function leeCelular(p: Partida, va: Sale | null): string {
  if (!va) return '';
  const fase = 'fase' in p ? p.fase : 'listo';
  switch (p.juego) {
    case 'nunca': case 'probable': case 'piensen': case 'fondo': case 'verdad': return suelto(va.texto);
    case 'cuento': return fase === 'resultado' ? '' : va.texto;
    case 'conoces': return fase === 'listo' ? conOpciones(va.texto, va.opciones) : '';
    case 'sintonia': return fase === 'listo' ? entre(va.opciones) : '';
    default: return ''; // el de La bomba se dice cuando se prende (pantallas/MiTurno.tsx)
  }
}
/** Los que sí tienen algo que leer. */
export const seLee = (j: DeUno) => !['mimica', 'prohibida', 'impostor', 'tres'].includes(j);
