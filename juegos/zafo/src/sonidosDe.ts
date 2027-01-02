import type mapa from './sonidos/mapa.json';
import type { Estado, Jugada, Mesa, Ronda, Ultima } from './tipos.ts';
import { valorDe } from './naipes.ts';
import { cerradasNuevas, novedades } from './utiles.ts';

export type Sonido = keyof typeof mapa.sonidos;
export interface Suena { s: Sonido; db?: number; cuando?: number; }

/** Cómo suena lo que le pasó a una carta en la que yo estoy. */
export function deJugada(g: Jugada, yo: string): Sonido {
  if (g.para === yo) return g.estado === 'cumplida' ? 'puntos' : g.estado === 'aceptada' ? 'paso' : 'vencida';
  switch (g.estado) {
    case 'aceptada': return g.respuesta ? 'verde' : 'va';
    case 'cancelada': case 'rebotada': case 'suplida': return 'verde';
    case 'pasada': return 'paso';
    case 'vencida': case 'no_cumplida': return 'vencida';
    default: return 'cumplida';
  }
}

/** Cómo me fue en la ronda. Null si en ese juego no se gana ni se pierde. */
export function deResultado(r: Ronda, yo: string): Sonido | null {
  if (r.juego === 'impostor') {
    const libre = (r.puntos[r.quien ?? ''] ?? 0) > 0;
    return r.quien === yo ? (libre ? 'bien' : 'mal') : libre ? 'escapa' : 'bien';
  }
  if ((r.puntos[yo] ?? 0) > 0) return 'bien';
  if (r.juego === 'antojos') return r.mas?.coinciden ? 'bien' : null;
  if (r.juego === 'lobo' || r.juego === 'telepatia') return r.voy ? 'mal' : null;
  if (r.juego === 'piensen') return (r.puntos[yo] ?? 0) < 0 ? 'mal' : null;
  if (r.juego === 'tres') return r.quien === yo ? 'mal' : null;
  if (r.juego === 'paranoia') return r.mas?.nombro === yo ? 'mal' : null;
  if (r.juego === 'bomba') return r.respuestas.some(a => a.fase === 'jugar' && a.valor === yo) ? 'mal' : null;
  if (r.juego === 'cuento' || r.juego === 'sintonia') return r.voy ? 'mal' : null;
  return r.juego === 'conoces' && r.quien !== yo && r.respuestas.some(a => a.jugador === yo) ? 'mal' : null;
}

/** Lo que hicieron los demás en la mesa de Última carta. Lo mío ya sonó al tocarlo. */
export function deUltima(u: Ultima, yo: string): Sonido | null {
  const x = u.ultimo;
  if (x?.fuera) return x.fuera === yo ? 'mal' : 'vencida';
  if (!x || x.quien === yo) return null;
  // Sin piedad: las manos cambian de dueño.
  if (x.que === 'jugo' && (valorDe(x.naipe!) === 0 || (valorDe(x.naipe!) === 7 && x.a))) return 'voltea';
  if (x.a === yo) return x.n ? 'llega' : 'paso';
  return x.que === 'jugo' ? 'carta' : x.que === 'canto' ? 'verde' : x.que === 'cacho' ? 'vencida' : x.n ? 'saca' : 'paso';
}

/** Lo que pasó en un juego de baraja. Mis toques ya sonaron; aquí va lo de los demás y cómo salió. */
export function deMesa(a: Mesa, m: Mesa, yo: string): Suena[] {
  const x = m.ultimo, mio = m.asientos.find(s => s.id === yo), otro = x?.quien !== yo;
  if (a.mano !== m.mano && m.juego !== 'rey') return [{ s: m.fase === 'apostar' ? 'fichas' : 'baraja' }];
  if (a.fase !== m.fase && m.fase === 'correr') return [{ s: 'galope' }];
  if (a.fase !== m.fase && m.fase === 'jugar') return [{ s: 'baraja' }];
  if (a.fase !== m.fase && m.fase === 'resultado') {
    const gana = m.juego === 'papelitos' ? Math.sign((m.puntos[yo] ?? 0) - 3) : mio?.gana ?? (m.gano === yo ? 1 : m.debe === yo ? -1 : 0);
    return [{ s: 'revela' }, ...(gana ? [{ s: gana > 0 ? 'bien' : 'mal', cuando: 0.85 } as Suena] : []), ...(gana > 0 && mio?.gana ? [{ s: 'fichas', cuando: 1.2 } as Suena] : [])];
  }
  if (a.paso === m.paso) return [];
  if (m.fase === 'apostar') return m.asientos.some(s => s.id !== yo && s.listo && !a.asientos.find(y => y.id === s.id)?.listo) ? [{ s: 'ficha', db: -5 }] : [];
  const pierde = (id?: string | null): Suena[] => (id === yo ? [{ s: 'mal', cuando: 0.7 }] : x?.quien === yo || x?.a === yo ? [{ s: 'bien', cuando: 0.7 }] : []);
  switch (m.juego) {
    case 'piramide':
      if (x?.que === 'volteo') return otro ? [{ s: 'voltea' }] : [];
      if (x?.que === 'verdad' || x?.que === 'mentira') return [{ s: 'revela' }, ...pierde(x.que === 'verdad' ? x.a : x.quien)];
      return x?.que === 'dio' && otro ? [{ s: x.a === yo ? 'llega' : 'carta' }] : x?.que === 'duda' ? [{ s: x.quien === yo ? 'vencida' : 'lanza' }] : [];
    case 'autobus':
      if (a.dato.va === m.dato.va) return [];
      if (x?.que === 'bus') return [{ s: 'voltea' }, { s: x.era ? 'verde' : 'vencida', cuando: 0.45 }];
      return [{ s: 'saca' }, ...(m.dato.ult?.[yo] ? [{ s: m.dato.ult[yo].bien ? 'verde' : 'mal', cuando: 0.5 } as Suena] : [])];
    case 'pirinola': return x?.que === 'giro' && otro ? [{ s: 'moneda' }] : [];
    case 'presidente': return x?.que === 'tiro' ? [...(otro ? [{ s: 'carta' } as Suena] : []), ...(x.salio ? [{ s: 'verde', cuando: 0.3 } as Suena] : [])] : x?.que === 'pasar' && otro ? [{ s: 'paso' }] : [];
    case 'dudo': return x?.que === 'dudo' ? [{ s: 'revela' }, ...pierde(m.dato.abierto?.pierde)] : x?.que === 'pujo' ? (otro ? [{ s: 'ficha' }] : []) : a.dato.vuelta !== m.dato.vuelta ? [{ s: 'baraja' }] : [];
    case 'conquian': return !x ? [] : x.que === 'bajo' ? [{ s: 'verde' }] : otro || x.que === 'muerta' ? [{ s: x.que === 'tiro' ? 'carta' : x.que === 'destapo' ? 'voltea' : 'paso' }] : [];
    case 'rummy': return !x ? [] : x.que === 'bajo' || x.que === 'pego' ? [{ s: 'verde' }] : otro ? [{ s: x.que === 'robo' ? 'saca' : x.que === 'levanto' && x.n! > 1 ? 'llega' : 'carta' }] : [];
    case 'memorama': return !x ? [] : x.que === 'par' ? [{ s: 'puntos', cuando: 0.25 }] : [...(otro ? [{ s: 'voltea' } as Suena] : []), ...(x.que === 'fallo' ? [{ s: 'paso', cuando: 0.5 } as Suena] : [])];
    case 'papelitos': return x?.que === 'leyo' && a.dato.que === 'corre' && m.dato.que !== 'corre' ? [{ s: x.n ? 'cumplida' : 'paso' }] : a.dato.que !== 'corre' && m.dato.que === 'corre' && m.turno !== yo ? [{ s: 'leToca' }] : [];
    case 'poker': {
      const l: Suena[] = otro && x ? [{ s: x.que === 'igualar' ? 'ficha' : x.que === 'subir' ? 'fichas' : 'paso' }] : [];
      return a.mesa.length < m.mesa.length ? [...l, { s: 'saca', cuando: 0.25 }] : l;
    }
    case 'mayor': return a.mesa.length === m.mesa.length ? [] : [{ s: 'voltea' }, ...(x?.dijeron?.[yo] ? [{ s: mio?.estado === 'perdio' ? 'mal' : 'verde', cuando: 0.5 } as Suena] : [])];
    case 'mentirosa': {
      if (x?.que !== 'mentira') return x?.que === 'puso' && otro ? [{ s: 'carta' }] : [];
      const pierde = x.era ? x.quien : x.a;
      return [{ s: 'revela' }, ...(pierde === yo || x.quien === yo ? [{ s: pierde === yo ? 'mal' : 'bien', cuando: 0.7 } as Suena] : [])];
    }
    case 'burro': return x?.salio ? [{ s: 'verde' }] : otro && x ? [{ s: x.que === 'tiro' ? 'carta' : x.que === 'tomo' ? 'saca' : 'paso' }] : [];
    case 'rey': return x?.que === 'volteo' ? (otro ? [{ s: 'voltea' }] : []) : x?.a === yo ? [{ s: 'mal' }] : x?.que === 'perdio' && x.a ? [{ s: 'puntos' }] : [];
    // Contra la casa cada quien va por su lado: solo se oye que alguien más tomó.
    default: return m.asientos.some(s => s.id !== yo && s.n > (a.asientos.find(y => y.id === s.id)?.n ?? 0)) ? [{ s: 'saca', db: -6 }] : [];
  }
}

/** Lo que tiene que sonar entre dos vistas de la sala. Lo que hago yo suena al tocarlo; aquí va lo que hacen los demás, el turno y las rondas. */
export function sonidosDe(antes: Estado | null, e: Estado): Suena[] {
  const { sala, yo, ronda: r, ultima: u, mesa: m } = e;
  const preparo = (x: Ronda | null | undefined) => x?.fase === 'preparar' && x.quien === yo.id;
  const meToca = sala.estado === 'jugando' && (preparo(r) || (u?.fase === 'jugar' && u.turno === yo.id) || (m?.fase === 'jugar' && m.turno === yo.id) || (sala.tipo === 'verdad' && sala.turno === yo.id && !e.jugadas.some(g => g.estado === 'aceptada')));
  if (!antes || antes.sala.id !== sala.id) return meToca ? [{ s: 'teToca' }] : [];
  // El final lo suena su pantalla, que también sale al abrir una partida que ya se acabó.
  if (sala.estado === 'terminada') return [];

  const activos = (x: Estado) => x.jugadores.filter(j => j.activo);
  // Con varios celulares en la misma mesa suenan todos a la vez: lo que es de todos baja un poco.
  const db = activos(e).length > 2 ? -4 : 0;
  if (sala.estado === 'jugando' && (antes.sala.estado !== 'jugando' || antes.sala.tipo !== sala.tipo)) return [{ s: 'empieza', db }, ...(meToca ? [{ s: 'teToca', cuando: 1.4 } as Suena] : [])];

  const suenan: Suena[] = [];
  const eran = new Set(activos(antes).map(j => j.id)), son = new Set(activos(e).map(j => j.id));
  if ([...son].some(id => !eran.has(id))) suenan.push({ s: 'entra', db });
  else if ([...eran].some(id => !son.has(id))) suenan.push({ s: 'sale', db });
  if (sala.estado !== 'jugando') return suenan;

  if (sala.tipo === 'verdad') {
    const g = cerradasNuevas(antes, e).at(-1);
    if (g) suenan.push({ s: g.estado === 'cumplida' ? 'puntos' : 'paso', db });
    const ya = new Set(antes.jugadas.filter(x => x.estado === 'aceptada').map(x => x.id));
    if (e.jugadas.some(x => x.estado === 'aceptada' && !ya.has(x.id))) suenan.push({ s: 'saca', db });
    else if (antes.sala.turno !== sala.turno) suenan.push(sala.turno === yo.id ? { s: 'teToca', cuando: g ? 0.7 : 0 } : { s: 'leToca', db, cuando: g ? 0.7 : 0 });
  } else if (u) {
    const a = antes.ultima;
    if (!a || a.mano !== u.mano) suenan.push({ s: 'empieza', db }, ...(meToca ? [{ s: 'teToca', cuando: 1.4 } as Suena] : []));
    else if (a.fase !== u.fase) suenan.push({ s: 'revela', db }, ...(u.gano === yo.id || u.debe === yo.id ? [{ s: u.gano === yo.id ? 'bien' : 'mal', cuando: 0.85, db } as Suena] : []));
    else if (a.paso !== u.paso) {
      const s = deUltima(u, yo.id);
      if (s) suenan.push({ s, db: s === 'llega' ? 0 : db });
      if (meToca && a.turno !== yo.id) suenan.push({ s: 'teToca', cuando: s ? 0.4 : 0 });
    }
  } else if (m) {
    const a = antes.mesa;
    if (!a) return [...suenan, { s: 'empieza', db }];
    const l = deMesa(a, m, yo.id);
    suenan.push(...l.map(x => ({ ...x, db: (x.db ?? 0) + db })));
    if (meToca && (a.turno !== yo.id || a.mano !== m.mano)) suenan.push({ s: 'teToca', cuando: a.mano !== m.mano && m.juego !== 'rey' ? 1.4 : l.length ? 0.5 : 0 });
  } else if (r) {
    const a = antes.ronda;
    if (!a || a.num !== r.num) suenan.push({ s: 'saca', db }, ...(meToca ? [{ s: 'teToca', cuando: 0.6 } as Suena] : []));
    else if (a.clave !== r.clave) {
      if (r.fase === 'resultado') {
        suenan.push({ s: 'revela', db });
        const como = deResultado(r, yo.id);
        if (como) suenan.push({ s: como, cuando: 0.85, db });
      } else if (r.fase === 'adivinar' && (r.juego === 'paranoia' ? r.mas?.nombro : r.quien) === yo.id) suenan.push({ s: 'teToca' });
      else if (r.fase === 'entregar') suenan.push({ s: 'cumplida', db });
      // Quien acaba de preparar ya oyó su propio botón.
      else if (!preparo(a)) suenan.push({ s: 'leToca', db });
    }
  } else {
    // Si pasaron varias cosas a la vez suena una: la que más me importa.
    const orden: Sonido[] = ['puntos', 'cumplida', 'va', 'verde', 'paso', 'vencida'];
    const s = novedades(antes, e).map(g => deJugada(g, yo.id)).sort((x, y) => orden.indexOf(x) - orden.indexOf(y))[0];
    if (s) suenan.push({ s });
  }
  return suenan;
}
