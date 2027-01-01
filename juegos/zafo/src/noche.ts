import type { Estado, Jugador, Noche, Tipo } from './tipos';
import { maximoDe, minimoDe } from './textos.ts';
import { lugares } from './utiles.ts';

/** Cuánto se espera en el podio antes de pasar solos al juego que sigue, en segundos. */
export const ESPERA_SIGUIENTE = 20;
/** Si nadie estaba viendo cuando se acabó la espera, ya no arranca solo: se queda el botón. */
export const TARDE = 15;

/** La tabla de la noche. Gana quien junta más puntos; si empatan, quien ganó más juegos (va en `cumplidas`). */
export function tablaNoche(jugadores: Jugador[], noche: Pick<Noche, 'juegos'>) {
  const suma = (id: string) => noche.juegos.reduce((n, j) => n + (j.puntos[id] ?? 0), 0), ganados = (id: string) => noche.juegos.filter(j => j.puntos[id] === 3).length;
  return lugares(jugadores.map(j => ({ ...j, puntos: suma(j.id), cumplidas: ganados(j.id) })));
}

/** El juego de la lista que sigue. Se salta los que no quedan con la gente que está. */
export function siguienteDe({ noche, jugadores }: Pick<Estado, 'noche' | 'jugadores'>): Tipo | null {
  const son = jugadores.filter(j => j.activo).length;
  return noche?.lista.find(t => minimoDe(t) <= son && maximoDe(t) >= son) ?? null;
}

// Cuando se acaba la lista toca decir quién ganó. La base ya no guarda la que hubo, así que cada celular se acuerda.
const CLAVE = (sala: string) => `mdu_lista_${sala}`;
export function recordarLista({ sala, noche }: Pick<Estado, 'sala' | 'noche'>) {
  if (noche?.lista.length) try { sessionStorage.setItem(CLAVE(sala.id), String(noche.num)); } catch { /* sin permiso */ }
}
export function acaboLista({ sala, noche }: Pick<Estado, 'sala' | 'noche'>): boolean {
  if (!noche || noche.lista.length || noche.juegos.length < 2) return false;
  try { return sessionStorage.getItem(CLAVE(sala.id)) === String(noche.num); } catch { return false; }
}
