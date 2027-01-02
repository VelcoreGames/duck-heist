// Qué conviene hacer ahora. Se saca de cómo va el mapa y de lo que traes, así que nunca se queda atorada ni pide algo ya hecho.
import { aMar, rumboDe } from './carta.ts';
import { C, PIEZA, PISTAS, UTIL, type Bolsa, type Cosa, type Isla } from './datos.ts';
import type { Motor } from './motor.ts';
import type { Jugador } from './tipos.ts';

export interface Meta { id: string; titulo: string; /** Cómo se hace. */ dice: string; /** Lo que hay que juntar, para enseñar cuánto falta. */ pide?: Bolsa; icono: string; /** La isla a la que lleva, para marcarla en la carta y en la brújula. */ a?: Isla }
const junta = (j: Jugador, pide: Bolsa) => (Object.entries(pide) as [Cosa, number][]).every(([c, n]) => (j.bolsa[c] ?? 0) >= n);

/** Hacia dónde queda una isla desde donde se está parado, o desde la propia barca. */
export function hacia(m: Motor, j: Jugador, a: Isla): string { const s = m.sitio(a), [x, y] = j.isla === 'mar' ? [j.x, j.y] : aMar(m.sitio(j.isla), j.x, j.y); return rumboDe({ x, y }, s); }
/** La isla de la historia que toca visitar. */
export function destino(m: Motor, j: Jugador): Isla | null {
  const hoja = (k: number) => !!(m.mapa.pistas >> k & 1); if (m.mapa.vencio) return null; if (!hoja(0)) return 'naufragio'; if (!hoja(1) || j.niv.pico < 2) return 'cobre'; if (!hoja(2)) return 'hierro'; return m.pistasLeidas() >= PISTAS ? 'puerto' : null;
}
/** Manda a una isla: por su nombre si ya se vio, y si no, por lo que se dice de ella. */
function ve(m: Motor, j: Jugador, a: Isla, id: string, busca: string, rumor: string, llega: string): Meta {
  const s = m.sitio(a), r = hacia(m, j, a), ya = m.vista(a), enMar = j.isla === 'mar'; return { id, a, titulo: ya ? `Viaja a ${s.nombre}` : busca, dice: ya ? `Queda al ${r}. ${llega}` : enMar ? `${rumor} al ${r}. Sigue la brújula` : `${rumor} al ${r}. Sube a tu barco`, icono: 'signo:barco' };
}

export function meta(m: Motor, j: Jugador): Meta | null {
  if (j.isla === 'mar') {
    const a = destino(m, j); if (a === 'naufragio') return ve(m, j, a, 'vuelve', 'Vuelve a donde naufragaste', 'Queda', 'Te falta leer la botella de la playa'); if (a === 'cobre') return ve(m, j, a, 'vecobre', 'Busca la isla del cobre', 'Dicen que hay cobre', 'Ahí hay cobre'); if (a === 'hierro') return ve(m, j, a, 'vehierro', 'Busca la isla del hierro', 'Dicen que hay hierro', 'Ahí los jabalíes vienen acorazados'); if (a === 'puerto') return ve(m, j, a, 'vepuerto', 'Busca el Puerto del Traidor', 'Está entre la bruma,', 'Lleva pan y tu mejor equipo');
    const falta = m.carta.l.filter(s => !m.pisada(s.isla)).sort((p, q) => Math.hypot(p.x - j.x, p.y - j.y) - Math.hypot(q.x - j.x, q.y - j.y))[0]; return falta ? { id: 'explora', a: falta.isla, titulo: 'Descubre otra isla', dice: `Hay tierra al ${hacia(m, j, falta.isla)}`, icono: 'signo:barco' } : null;
  }
  const h = m.mapa.hitos, pistas = m.mapa.pistas, n = m.pistasLeidas(), isla = j.isla, hoja = (k: number) => !!(pistas >> k & 1), t = m.tierra(isla);
  const util = (u: 'hacha' | 'pico' | 'cana' | 'espada' | 'armadura' | 'lanza', k: number, dice: string): Meta => ({ id: `${u}${k}`, titulo: `Haz ${u === 'pico' ? 'un' : u === 'hacha' ? 'un' : 'una'} ${UTIL[u].nombre.toLowerCase()}${k > 1 ? ` de ${['', '', 'cobre', 'hierro'][k]}` : ''}`, dice, pide: UTIL[u].pide[k]!, icono: `util:${u}:${k}` });
  const pieza = (p: keyof typeof PIEZA, titulo: string, dice: string): Meta => ({ id: p, titulo, dice, pide: PIEZA[p].pide, icono: `pieza:${p}` });
  if (m.mapa.vencio) return h.final ? null : { id: 'libre', titulo: 'Tu receta está de vuelta', dice: 'Cada horneada te da el doble. Sigue construyendo', icono: 'cosa:pan' };
  if (isla === 'naufragio' && !hoja(0)) return { id: 'botella', titulo: 'Lee la botella de la playa', dice: 'Está cerca de donde despertaste', icono: 'signo:hoja' };
  if (!j.niv.hacha) return util('hacha', 1, junta(j, UTIL.hacha.pide[1]!) ? 'Ya tienes todo: hazla en la Mochila' : 'Junta troncos y piedras sueltas en la playa');
  if (!j.niv.pico) return util('pico', 1, junta(j, UTIL.pico.pide[1]!) ? 'Ya tienes todo: hazlo en la Mochila' : 'Con él picas peñas y minerales');
  if (!h['pone:horno'] && !m.hay(isla, C.horno)) return pieza('horno', 'Construye un horno', 'Búscalo en Construir y ponlo cerca de ti');
  if (!h.hornea) return { id: 'pan', titulo: 'Hornea tu primer pan', dice: 'Corta trigo y acércate al horno', pide: { trigo: 2, madera: 1 }, icono: 'cosa:pan' };
  if (!h['pone:fogata']) return pieza('fogata', 'Prende una fogata', 'De noche ahuyenta a los jabalíes');
  if (isla === 'naufragio' && !h.saluda && t.pueblo) return { id: 'pueblo', titulo: `Busca ${m.aldea.plano.naufragio!.nombre}`, dice: 'Sigue la vereda: hay un pueblo y gente con quien hablar', icono: 'signo:platica' };
  if (!h['pone:cama']) return pieza('cama', 'Hazte una cama', 'Duerme en la noche y amanece de una vez');
  if (!h['pone:banco']) return pieza('banco', 'Pon una mesa de trabajo', 'Con ella haces cofres y muebles');
  if (!h['pone:cofre']) return pieza('cofre', 'Pon un cofre', 'Si mueres, despiertas junto a él');
  if (!h.amigo) return { id: 'chango', titulo: 'Hazte amigo de un chango', dice: 'Viven en el bosque y piden plátanos', pide: { platano: 3 }, icono: 'cosa:platano' };
  if (!h.manda && m.animales.some(a => a.tipo === 'chango' && a.dueno === j.id && a.isla === isla)) return { id: 'manda', titulo: 'Dale una orden a tu chango', dice: 'Trabaja solo cuando se lo pides', icono: 'signo:chango' };
  if (!m.mapa.barco && !h['pone:barco']) return pieza('barco', 'Construye un barco', 'Va en el agua, junto a la orilla');
  if (!hoja(1)) return isla === 'cobre' ? { id: 'hoja2', titulo: 'Busca la botella en la playa', dice: 'Trae la segunda hoja de la bitácora', icono: 'signo:hoja' } : ve(m, j, 'cobre', 'vecobre', 'Busca la isla del cobre', 'Dicen que hay cobre', 'Sube a tu barco');
  if (j.niv.pico < 2) return util('pico', 2, isla === 'cobre' ? `Pica las vetas de cobre o haz trueque con ${m.marchante('cobre')!.nombre}` : `El cobre está en ${m.sitio('cobre').nombre}`);
  if (!h['pone:fragua'] && !m.hay(isla, C.fragua) && j.niv.espada < 2) return pieza('fragua', 'Construye una fragua', 'Junto a ella se forjan la espada y la armadura');
  if (j.niv.espada < 2) return util('espada', 2, 'Se forja en la Mochila, junto a la fragua');
  if (!hoja(2)) return isla === 'hierro' ? { id: 'hoja3', titulo: 'Busca la botella en la playa', dice: 'Trae la última hoja de la bitácora', icono: 'signo:hoja' } : ve(m, j, 'hierro', 'vehierro', 'Busca la isla del hierro', 'Dicen que hay hierro', 'Ahí los jabalíes vienen acorazados');
  if (j.niv.armadura < 2) return util('armadura', 2, 'Don Rancio pega duro. Se forja junto a la fragua');
  if (isla === 'puerto') return { id: 'rancio', titulo: 'Enfrenta a Don Rancio', dice: 'Espera a que ataque y pégale cuando se descuide', icono: 'util:espada:3' };
  return n >= PISTAS ? ve(m, j, 'puerto', 'vepuerto', 'Busca el Puerto del Traidor', 'Está entre la bruma,', 'Lleva pan y tu mejor equipo') : null;
}
