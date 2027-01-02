import { conFichas } from './baraja.ts';
import type { Estado, Jugada, Mesa, Ronda, Ultima } from './tipos';
import { M } from './textosNuevos.ts';

/** A cada cuántas rondas hay vaso de agua. */
export const CADA_AGUA = 5;
export interface Tragos {
  /** Quiénes toman, de más a menos y ya juntos por cuántos les tocan. */
  toman: { ids: string[]; n: number; reto: string }[];
  /** Quien no toma alcohol cumple un reto en su lugar. */
  retos: { id: string; reto: string }[];
  agua: boolean;
}
type Cuentas = Record<string, number>;

const cada = (ids: string[], n = 1): Cuentas => Object.fromEntries(ids.map(id => [id, n]));
/** Quienes tienen lo más alto (o lo más bajo), si no están todos iguales. */
function peores(ids: string[], de: (id: string) => number): string[] {
  const l = ids.map(de), min = Math.min(...l);
  return l.length > 1 && Math.max(...l) > min ? ids.filter(id => de(id) === min) : [];
}

function deRonda(r: Ronda): Cuentas | null {
  if (r.fase !== 'resultado') return null;
  const quien = r.quien ?? '', p = (id: string) => r.puntos[id] ?? 0, m = r.mas ?? {}, otros = r.van.filter(id => id !== quien);
  const dijeron = (fase: string, valor?: string) => r.respuestas.filter(a => a.fase === fase && (valor === undefined || a.valor === valor)).map(a => a.jugador);
  switch (r.juego) {
    case 'nunca': return cada(dijeron('responder', 'si'));
    case 'probable': {
      const votos = (id: string) => r.respuestas.filter(a => a.fase === 'responder' && a.valor === id).length, max = Math.max(0, ...r.van.map(votos));
      return max > 1 ? cada(r.van.filter(id => votos(id) === max)) : {};
    }
    case 'conoces': case 'sintonia': return cada(otros.filter(id => dijeron('responder').includes(id) && !p(id)));
    case 'impostor': return p(quien) > 0 ? cada(otros) : cada([quien], 2);
    case 'frase': case 'dibujado': return cada(r.van.some(p) ? r.van.filter(id => !p(id)) : []);
    case 'cuento': { const caidos = dijeron('responder', r.pista === 'si' ? 'no' : 'si'); return cada(caidos.length ? caidos : [quien]); }
    case 'prohibida': case 'mimica': { const si = (r.respuestas.find(a => a.fase === 'jugar')?.valor ?? '').split(',').filter(Boolean); if (r.equipos) { const suyo = r.equipos.de[0].includes(quien) ? 0 : 1; return cada(r.equipos.de[si.length ? 1 - suyo : suyo]); } return si.length ? cada(otros.filter(id => !si.includes(id))) : cada([quien], 2); }
    case 'bomba': return cada([r.respuestas.find(a => a.fase === 'jugar')?.valor ?? ''], 2);
    case 'basta': { const eq = r.equipos?.hojas; if (r.equipos && eq) return eq[0] === eq[1] ? {} : cada(r.equipos.de[eq[0] > eq[1] ? 1 : 0]); const h = m.hojas ?? [], suma = (id: string) => h.find(x => x.jugador === id)?.palabras.reduce((s, x) => s + x.vale, 0) ?? 0; return cada(peores(h.map(x => x.jugador), suma)); }
    // Si se supo la pregunta pierde quien la escogió; si no, quien se queda con la duda.
    case 'paranoia': return cada([m.salio ? quien : m.nombro ?? '']);
    case 'telepatia': return m.iguales ? {} : cada(r.van);
    case 'piensen': return r.van.some(id => p(id) > 0) ? { ...cada(r.van.filter(id => p(id) <= 0)), ...cada(r.van.filter(id => p(id) < 0), 2) } : {};
    case 'tres': return p(quien) > 0 ? {} : cada([quien]);
    // Aquí nadie pierde: cada tres preguntas se brinda.
    case 'fondo': return r.num % 3 === 0 ? cada(r.van) : null;
    case 'lobo': { const papeles = m.papeles ?? {}; return cada(r.van.filter(id => papeles[id] && (papeles[id] === 'lobo') !== (m.gana === 'lobo'))); }
    default: return null;
  }
}

function deMesa(m: Mesa): Cuentas | null {
  const van = m.asientos.filter(a => a.juega || m.puntos[a.id]), ids = van.map(a => a.id), a = (id: string) => van.find(x => x.id === id)!, x = m.ultimo;
  if (m.juego === 'dudo' && m.dato.abierto) return cada([m.dato.abierto.pierde]);
  if (m.fase !== 'resultado') return m.juego === 'rey' && !m.dato.abierta && x?.que === 'perdio' && x.a ? cada([x.a]) : null;
  if (conFichas(m.juego)) return cada(m.asientos.filter(y => (y.gana ?? 0) < 0).map(y => y.id));
  switch (m.juego) {
    // Los castigos ya se fueron tomando durante el juego.
    case 'piramide': case 'autobus': case 'dudo': return null;
    case 'pirinola': return cada(peores(ids, id => a(id).fichas));
    case 'presidente': return cada((m.dato.salieron ?? []).slice(-1), 2);
    case 'conquian': case 'rummy': case 'loteria': return m.gano ? cada(ids.filter(id => id !== m.gano)) : {};
    case 'memorama': return cada(peores(ids, id => a(id).ronda));
    case 'papelitos': { const [s = 0, l = 0] = m.dato.puntos ?? []; return s === l ? {} : cada((m.dato.equipos?.[s < l ? 0 : 1] ?? []).filter(id => ids.includes(id))); }
    default: return m.debe ? cada([m.debe], 2) : {};
  }
}

const deUltima = (u: Ultima): Cuentas | null => (u.fase !== 'resultado' ? null : { ...cada(u.orden.filter(id => id !== u.gano)), ...(u.debe ? { [u.debe]: 2 } : {}) });

/** El mismo reto sale en todas las pantallas: depende de la ronda y de a quién le toca. */
export function retoDe(...de: (string | number)[]): string {
  let h = 7;
  for (const c of de.join('|')) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0;
  return M.retos[h % M.retos.length];
}

/** Con el modo tragos prendido, a quién le toca según cómo quedó. Null mientras no haya nada que repartir. */
export function tragosDe({ sala, jugadores, ronda: r, ultima: u, mesa: m }: Pick<Estado, 'sala' | 'jugadores' | 'ronda' | 'ultima' | 'mesa'>): Tragos | null {
  if (!sala.tragos) return null;
  const cuentas = r ? deRonda(r) : u ? deUltima(u) : m ? deMesa(m) : null;
  const va = r ? r.num : u ? u.mano : m?.mano ?? 0, cual = `${sala.id}|${r?.juego ?? m?.juego ?? sala.tipo}|${va}|${m?.paso ?? 0}`;
  const agua = r ? r.fase === 'resultado' && r.num % CADA_AGUA === 0 : u ? u.fase === 'resultado' && u.mano === u.de : !!m && m.fase === 'resultado' && m.mano === m.de;
  if (!cuentas && !agua) return null;
  const todos = jugadores.filter(j => (cuentas?.[j.id] ?? 0) > 0), si = todos.filter(j => !j.sinAlcohol);
  const toman = [...new Set(si.map(j => cuentas![j.id]))].sort((a, b) => b - a).map(n => ({ n, ids: si.filter(j => cuentas![j.id] === n).map(j => j.id), reto: retoDe(cual, n) }));
  return { toman, retos: todos.filter(j => j.sinAlcohol).map(j => ({ id: j.id, reto: retoDe(cual, j.id) })), agua };
}

/** En los juegos de cartas que se lanzan, a quien no cumple le toca. */
export function tragoDeJugada(g: Jugada, { sala, jugadores, yo }: Pick<Estado, 'sala' | 'jugadores' | 'yo'>): string {
  if (!sala.tragos || !['pasada', 'no_cumplida', 'vencida'].includes(g.estado)) return '';
  const j = jugadores.find(x => x.id === g.para), n = g.para === yo.id ? 'tú' : j?.nombre ?? '';
  return ` ${j?.sinAlcohol ? M.retoDe(n, retoDe(g.id)) : M.toma(n, 1)}.`;
}
