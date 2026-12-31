import type mapa from './sonidos/mapa.json';
import type { Estado, Jugada, Ronda, Ultima } from './tipos.ts';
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
  if (r.juego === 'bomba') return r.respuestas.some(a => a.fase === 'jugar' && a.valor === yo) ? 'mal' : null;
  if (r.juego === 'cuento' || r.juego === 'sintonia') return r.voy ? 'mal' : null;
  return r.juego === 'conoces' && r.quien !== yo && r.respuestas.some(a => a.jugador === yo) ? 'mal' : null;
}

/** Lo que hicieron los demás en la mesa de Última carta. Lo mío ya sonó al tocarlo. */
export function deUltima(u: Ultima, yo: string): Sonido | null {
  const x = u.ultimo;
  if (!x || x.quien === yo) return null;
  if (x.a === yo) return x.n ? 'llega' : 'paso';
  return x.que === 'jugo' ? 'carta' : x.que === 'canto' ? 'verde' : x.que === 'cacho' ? 'vencida' : x.n ? 'saca' : 'paso';
}

/** Lo que tiene que sonar entre dos vistas de la sala. Lo que hago yo suena al tocarlo; aquí va lo que hacen los demás, el turno y las rondas. */
export function sonidosDe(antes: Estado | null, e: Estado): Suena[] {
  const { sala, yo, ronda: r, ultima: u } = e;
  const preparo = (x: Ronda | null | undefined) => x?.fase === 'preparar' && x.quien === yo.id;
  const meToca = sala.estado === 'jugando' && (preparo(r) || (u?.fase === 'jugar' && u.turno === yo.id) || (sala.tipo === 'verdad' && sala.turno === yo.id && !e.jugadas.some(g => g.estado === 'aceptada')));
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
  } else if (r) {
    const a = antes.ronda;
    if (!a || a.num !== r.num) suenan.push({ s: 'saca', db }, ...(meToca ? [{ s: 'teToca', cuando: 0.6 } as Suena] : []));
    else if (a.fase !== r.fase) {
      if (r.fase === 'resultado') {
        suenan.push({ s: 'revela', db });
        const como = deResultado(r, yo.id);
        if (como) suenan.push({ s: como, cuando: 0.85, db });
      } else if (r.fase === 'adivinar' && r.quien === yo.id) suenan.push({ s: 'teToca' });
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
