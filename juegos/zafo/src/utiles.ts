import type { Estado, Jugada, Jugador, EnMano } from './tipos.ts';

/** Deja el código como lo guarda el servidor. También acepta el enlace completo pegado. */
export function normalizarCodigo(texto: string): string {
  const enlace = /[?&]sala=([^&#\s]+)/i.exec(texto);
  return limpio(enlace ? enlace[1] : texto).slice(0, 5);
}
export const normalizarPase = (texto: string) => limpio(texto).slice(0, 8);
const limpio = (texto: string) => texto.toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/0/g, 'O');

/** "3 días", "5 h", "12 min". Redondea hacia arriba para no prometer menos de lo que queda. */
export function tiempoRestante(hasta: string | null, ahora: number): string {
  if (!hasta) return '';
  const min = Math.ceil((new Date(hasta).getTime() - ahora) / 60000);
  if (min <= 1) return '1 min';
  if (min < 60) return `${min} min`;
  const h = Math.ceil(min / 60);
  if (h <= 24) return `${h} h`;
  const d = Math.ceil(h / 24);
  return `${d} días`;
}

const COLORES = ['#ffc42e', '#ff9fb1', '#8fb4ff', '#36cc80', '#ff8432', '#c3a6ff', '#ffe08a', '#7fe3d4', '#ffb27d', '#e6dbf0'];
export const colorDe = (i: number) => COLORES[((i % COLORES.length) + COLORES.length) % COLORES.length];

/** Lugares del podio: quien empata comparte lugar. */
export function lugares(jugadores: Jugador[]): (Jugador & { lugar: number })[] {
  const orden = jugadores.filter(j => j.activo).sort((a, b) => b.puntos - a.puntos || b.cumplidas - a.cumplidas);
  let lugar = 0;
  return orden.map((j, i) => {
    const antes = orden[i - 1];
    if (!antes || antes.puntos !== j.puntos || antes.cumplidas !== j.cumplidas) lugar = i + 1;
    return { ...j, lugar };
  });
}

export const abierta = (j: Jugada) => j.estado === 'lanzada' || j.estado === 'aceptada' || j.estado === 'por_confirmar';

/** Por qué no se le puede lanzar a alguien, o null si sí se puede. */
export function impedimento(j: Jugador): 'escudo' | 'dos' | null {
  return j.escudo ? 'escudo' : j.pendientes >= 2 ? 'dos' : null;
}

/** A quién se le puede pasar una carta con El Suplente. */
export const suplentes = (e: Estado, g: Jugada) => e.jugadores.filter(j => j.activo && j.id !== g.para && j.id !== g.de);

const VERDES = { desde: 139, hasta: 150 };
export const esVerde = (num: number) => num >= VERDES.desde && num <= VERDES.hasta;

/** Cartas verdes de mi mano que sirven para responder a esta jugada. */
export function verdesUtiles(e: Estado, g: Jugada): EnMano[] {
  if (g.sinVerde) return [];
  return e.mano.filter(m => esVerde(m.carta) && (m.carta !== 145 || suplentes(e, g).some(j => !impedimento(j))));
}

/** Nombres con una palabra que no cabe en la carta al tamaño normal, como "El Rompecabezas". */
/** Una pregunta de más de tres renglones: en los celulares bajitos va con letra un poco menor, y las larguísimas, con otra menor. */
export const textoLargo = (t?: string | null) => { const n = (t ?? '').length; return n > 75 ? 'mas' : n > 42 ? 'si' : undefined; };
export const palabraLarga = (nombre: string) => nombre.split(' ').some(p => p.length > 11);

/** Letras de la palabra más larga: la carta secreta achica su letra con esto para no partirla. */
export const letras = (texto: string) => Math.max(1, ...texto.split(' ').map(p => p.length));

/** Pregunta o reto: quién sigue después de `turno`. Los jugadores vienen en el orden en que entraron. */
export function sigueDe(jugadores: Jugador[], turno: string | null): Jugador | undefined {
  const i = jugadores.findIndex(j => j.id === turno);
  return [...jugadores.slice(i + 1), ...jugadores.slice(0, i + 1)].find(j => j.activo);
}

/** Cartas que se cerraron desde la vista anterior, de la más vieja a la más nueva. */
export function cerradasNuevas(antes: Estado | null, despues: Estado): Jugada[] {
  if (!antes || antes.sala.id !== despues.sala.id) return [];
  const ya = new Set(antes.jugadas.filter(g => !abierta(g)).map(g => g.id));
  return despues.jugadas.filter(g => !abierta(g) && !ya.has(g.id)).reverse();
}

/** Lo que me falta por hacer: responder, cumplir y confirmar. */
export function porHacer(e: Estado) {
  const yo = e.yo.id;
  return {
    responder: e.jugadas.filter(g => g.estado === 'lanzada' && g.para === yo),
    cumplir: e.jugadas.filter(g => g.estado === 'aceptada' && g.para === yo),
    confirmar: e.jugadas.filter(g => g.estado === 'por_confirmar' && g.de === yo),
  };
}

/** Cambios que me importan entre dos vistas de la sala, para avisar en pantalla. */
export function novedades(antes: Estado | null, despues: Estado): Jugada[] {
  if (!antes || antes.sala.id !== despues.sala.id) return [];
  const yo = despues.yo.id;
  const previas = new Map(antes.jugadas.map(g => [g.id, g]));
  return despues.jugadas.filter(g => {
    const p = previas.get(g.id);
    if (!p || p.estado === g.estado) return false;
    if (g.de === yo) return g.estado !== 'terminada';
    // A mí solo me avisa lo que decidió la otra persona o el reloj, no lo que acabo de hacer yo.
    return g.para === yo && (g.estado === 'cumplida' || g.estado === 'vencida' || g.estado === 'no_cumplida' || (p.estado === 'por_confirmar' && g.estado === 'aceptada'));
  });
}

/** Dónde puso alguien su marca en la escala de Sintonía, de 0 a 100. */
export interface Marca { id: string; nombre: string; valor: number; color: string; }

/** Los renglones donde va cada marca para que no se encimen las que cayeron cerca. */
export function acomodar(marcas: Marca[]): (Marca & { piso: number })[] {
  const hasta: number[] = [];
  return [...marcas].sort((a, b) => a.valor - b.valor).map(m => {
    let piso = hasta.findIndex(h => m.valor - h >= 12);
    if (piso < 0) piso = hasta.length;
    hasta[piso] = m.valor;
    return { ...m, piso };
  });
}

/** Sin acentos ni mayúsculas, para buscar. La ñ se queda como n. */
export const plano = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

/** Los demás de esa lista, sin mí y en el orden de la sala: la base no promete ninguno. */
export const losDemas = (ids: string[], yo: string, jugadores: { id: string }[]) => {
  const va = (id: string) => jugadores.findIndex(j => j.id === id);
  return ids.filter(id => id !== yo).sort((a, b) => va(a) - va(b));
};
