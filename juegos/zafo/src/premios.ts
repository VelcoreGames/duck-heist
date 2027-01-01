// Los premios de la noche: un título para cada quien por lo que hizo. La base manda los números (mdu_hazanas) y aquí se reparten.
import type { Hazana, Jugador, Noche } from './tipos';

const veces = (n: number) => (n === 1 ? 'una vez' : `${n} veces`), cosas = (n: number, una: string, varias: string) => (n === 1 ? `1 ${una}` : `${n} ${varias}`);
/** Del que más platica al que menos. `desde`: con menos de eso no da para premio. */
const PREMIOS: { de: Hazana; desde: number; t: string; d: (n: number) => string }[] = [
  { de: 'confeso', desde: 3, t: 'Libro abierto', d: n => `Confesó ${cosas(n, 'cosa', 'cosas')} en Yo nunca.` },
  { de: 'engano', desde: 2, t: 'Cara de póker', d: n => `Engañó a alguien ${veces(n)}.` },
  { de: 'votado', desde: 3, t: 'En boca de todos', d: n => `Recibió ${cosas(n, 'voto', 'votos')} en Más probable.` },
  { de: 'actua', desde: 3, t: 'Premio a la actuación', d: n => `Le adivinaron ${cosas(n, 'mímica', 'mímicas')}.` },
  { de: 'bomba', desde: 2, t: 'Manos de mantequilla', d: n => `La bomba le explotó ${veces(n)}.` },
  { de: 'valiente', desde: 2, t: 'No le tiembla la mano', d: n => `Cumplió ${cosas(n, 'reto', 'retos')}.` },
  { de: 'chiste', desde: 2, t: 'Alma de la fiesta', d: n => `Sus frases se llevaron ${cosas(n, 'voto', 'votos')}.` },
  { de: 'olfato', desde: 2, t: 'Detector de mentiras', d: n => `Descubrió a alguien ${veces(n)}.` },
  { de: 'explica', desde: 3, t: 'Pico de oro', d: n => `Con sus pistas salieron ${cosas(n, 'palabra', 'palabras')}.` },
  { de: 'adivina', desde: 3, t: 'Mente veloz', d: n => `Adivinó ${cosas(n, 'palabra', 'palabras')}.` },
  { de: 'rapidez', desde: 2, t: 'Lengua de rayo', d: n => `Dijo tres cosas en 5 segundos ${veces(n)}.` },
  { de: 'santo', desde: 4, t: 'Un pan de Dios', d: n => `Dijo "yo nunca" ${veces(n)}. ¿Será cierto?` },
  { de: 'estrellas', desde: 2, t: 'Artista de la casa', d: n => `Sus hojas juntaron ${cosas(n, 'estrella', 'estrellas')}.` },
  { de: 'conoce', desde: 2, t: 'Les lee la mente', d: n => `Supo qué iban a contestar ${veces(n)}.` },
  { de: 'misterio', desde: 2, t: 'Todo un misterio', d: n => `No supieron qué iba a contestar ${veces(n)}.` },
  { de: 'sintonia', desde: 3, t: 'En la misma frecuencia', d: n => `Sumó ${cosas(n, 'punto', 'puntos')} en Sintonía.` },
  { de: 'letras', desde: 2, t: 'Diccionario con patas', d: n => `Ganó puntos en ${cosas(n, 'letra', 'letras')} de ¡Basta!` },
  { de: 'sincero', desde: 2, t: 'Sin pelos en la lengua', d: n => `Contestó ${cosas(n, 'pregunta', 'preguntas')} de frente.` },
  { de: 'nombrado', desde: 2, t: 'Le zumban los oídos', d: n => `Dijeron su nombre ${veces(n)} en Paranoia.` },
  { de: 'oveja', desde: 1, t: 'Fuera de serie', d: n => `Pensó distinto a todos ${veces(n)}.` },
  { de: 'rebano', desde: 2, t: 'La voz del pueblo', d: n => `Pensó como casi todos ${veces(n)}.` },
  { de: 'lento', desde: 2, t: 'Con calma y nos amanecemos', d: n => `Se le fue el tiempo ${veces(n)} en Di 3.` },
  { de: 'paso', desde: 2, t: 'Mejor no pregunten', d: n => `Pasó ${veces(n)}.` },
];
const jugadas = (n: number) => cosas(n, 'juego', 'juegos');
/** Para quien no hizo nada de lo de arriba. Ninguno se repite: después del último se acaban. */
const DE_CONSUELO: { t: string; d: string }[] = [
  { t: 'Buena compañía', d: 'Sin su presencia no era lo mismo.' }, { t: 'Perfil bajo', d: 'Jugó sin hacer ruido.' }, { t: 'Reserva de la casa', d: 'Se está guardando para la próxima.' },
  { t: 'Porra oficial', d: 'Puso el ambiente.' }, { t: 'Con la mente fría', d: 'Nadie le sacó nada.' }, { t: 'Agente de incógnito', d: 'Nadie supo qué tramaba.' },
  { t: 'Paciencia de santo', d: 'Aguantó toda la noche.' }, { t: 'Testigo de todo', d: 'Lo vio todo y lo va a contar.' }, { t: 'La sorpresa que viene', d: 'La próxima noche es suya.' }, { t: 'Hasta el final', d: 'Aquí sigue, y eso cuenta.' },
];
export interface Premio { id: string; t: string; d: string; }

/** Un premio para cada quien, sin repetir, en el orden en que vienen. Con los mismos números siempre salen los mismos, así que todos los celulares ven lo mismo. */
export function premiosDe(jugadores: Pick<Jugador, 'id' | 'activo'>[], hazanas: Noche['hazanas']): Premio[] {
  const gente = jugadores.filter(j => j.activo).map(j => j.id), n = (id: string, h: Hazana) => hazanas?.[id]?.[h] ?? 0, suyo = new Map<string, Premio>(), dados = new Set<Hazana>();
  const dar = (id: string, p: typeof PREMIOS[number]) => { suyo.set(id, { id, t: p.t, d: p.d(n(id, p.de)) }); dados.add(p.de); };
  // Primero lo que alguien hizo más que los demás: ese premio le queda como a nadie.
  const claros = PREMIOS.flatMap((p, i) => {
    const orden = gente.map(id => ({ id, n: n(id, p.de) })).sort((a, b) => b.n - a.n), [uno, dos] = orden;
    return uno && uno.n >= p.desde && uno.n > (dos?.n ?? 0) ? [{ p, i, id: uno.id, saca: uno.n / Math.max(1, (dos?.n ?? 0) + 1) }] : [];
  }).sort((a, b) => b.saca - a.saca || a.i - b.i);
  for (const c of claros) if (!suyo.has(c.id) && !dados.has(c.p.de)) dar(c.id, c.p);
  // A quien falta, lo mejor que haya hecho de lo que nadie se ha llevado.
  for (const id of gente) {
    if (suyo.has(id)) continue;
    const mejor = PREMIOS.filter(p => !dados.has(p.de) && n(id, p.de) >= p.desde).sort((a, b) => n(id, b.de) / b.desde - n(id, a.de) / a.desde)[0];
    if (mejor) dar(id, mejor);
  }
  const resto = [...DE_CONSUELO];
  let ganador = false;
  return gente.map(id => {
    const ya = suyo.get(id), gano = n(id, 'gano');
    if (ya) return ya;
    if (gano && !ganador) { ganador = true; return { id, t: 'Aquí se viene a ganar', d: `Ganó ${jugadas(gano)}.` }; }
    return { id, ...resto.shift()! };
  });
}
