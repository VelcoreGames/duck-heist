// Lo que la pantalla de juego necesita saber del motor, ya dicho en palabras. No cambia nada del
// juego: solo lee. La regla de qué se ve en cada momento vive aquí y no en Hud.tsx.
import { logroDe } from '../logros/logros';
import { cuentaReto, dichoPaga, dichoReto, seVeReto } from '../retos/retos';
import { ALCANCE_PAN, CADA_OLA, dichoPisos, TARJETA_PAN } from '../atraco/fuga';
import { combinaCon, conDeCerca, diceDe, yaCombina, type Pareja } from '../objetos/objetos';
import { aceptaSoborno, ALCANCE_SOBORNO, conSirenas, EXPLICA, nivelDeAlerta, precioSoborno, sirenas } from '../atraco/alerta';
import { seAhoga, seCalienta } from '../atraco/armas';
import { CANVAS_HEIGHT as H, CANVAS_WIDTH as W, DIR_VECTORS, DOOR_TILE, GameState, RoomType, type Dir } from '../game/constants';
import { shopPrice } from '../game/engine';
import { ACTIVE_ITEMS, getSkin, ITEMS, WEAPONS } from '../game/data';
import { BOSSES, MINIBOSSES, SUBBOSSES } from '../game/bossExpansion';
import { medalForScore } from '../game/dailyChallenge';
import { EVENTS } from '../game/events';
import { visibleRoomKeys } from '../game/floorMap';
import { FOODS, getBuild } from '../game/itemRules';
import { compa } from '../banda/banda';
import { ALCANCE_JAULA, DESPEDIDA, lejosDeJaula, REGALO } from '../banda/celda';
import { CABEN, esquivePide, gratis, traeTupper } from '../banda/habilidades';
import { specialRoomKeyCost, specialRoomLocked } from '../game/keyAccess';
import type { MapRoom } from '../game/mapgen';
import type { DailyMedal, Enemy, GameEngine, RoomContent } from '../game/types';
import { ALCANCE_EVENTO, ALCANCE_PUESTO, PEDESTAL_INTERACT_RADIUS, pedestalInteractPoint, puntoEvento, puntoPuesto } from '../game/worldProps';
import { ALCANCE_ENGANCHE, dichoTechos, ENGANCHE, esFurgon, JALA, TARJETA_MASA } from '../tren/salida';
import { TARJETA_AHORROS } from '../sucursal/sucursal';
import { donde, equivale, esSucursal, esTren } from '../tren/tren';
import { seAvisa as delVagon } from '../tren/sucesos';
import { alTecho, ALCANCE_ESCALERA, avisaPuente, ESCALERA } from '../tren/techo';
import { ALCANCE_MUEBLE, ALCANCE_OLLA, ALCANCE_TAMAL, FIESTA, MIGAJAS, quedaRebanada, REBANADAS, SALEN, sirveTamal, TAMALES, yaHubo } from '../rosca/rosca';
import { marcas } from '../marcas/marcas';
import { aSeguir, PRIMERO } from '../marcas/tabla';
import { cuenta, frase, nombre } from '../menus/nombres';
import { ALCANCE_MESA, cambioDe, enTarjeta, hallada, NIVELES, nivelDe, puntoMesa, seQueda } from '../taller/taller';

export type Clase = 'objeto' | 'comida' | 'tienda' | 'cofre' | 'jaula' | 'puerta' | 'escalera' | 'evento' | 'soborno' | 'taller' | 'pan' | 'enganche' | 'rebanada' | 'olla' | 'tamal';
/** Lo que está a la mano. `accion` solo viene cuando apretar "usar" de verdad hace algo. */
export interface Cerca {
  clase: Clase; id: string; x: number; y: number; nombre: string; texto: string; nota?: string;
  precio?: { n: number; de: 'migajas' | 'llaves'; falta: number }; accion: string | null;
  opciones?: string[]; elegida?: number; recicla?: number; nuevo?: boolean;
  /** Se mantiene apretado, no basta un toque. */
  sostener?: boolean;
  /** Un arma: en qué nivel viene. */
  nivel?: number;
  /** Con qué de lo que llevas se junta; con `armada`, la combinación que acabas de armar. */
  combina?: Pareja[]; armada?: boolean;
  /** Un arma cuando ya cargas dos: la que traes en la mano es la que se queda. */
  deja?: { nombre: string; dice: string };
}
export interface Etiqueta { x: number; y: number; texto: string; migajas?: boolean; caro?: boolean; combina?: boolean }
export interface Foto {
  vida: number; maxima: number; escudo: number; poca: boolean;
  /** Lo que lleva en el tupper Doña Tupper; `null` con los demás. */
  tupper: string[] | null;
  /** Cuántas sirenas hay prendidas, o `null` en el Atraco sin fin, que no las usa. */
  sirenas: number | null; cambioAlerta: { nivel: number; sube: boolean; nombre: string; cambia: string; explica: string | null } | null;
  armas: { id: string; enMano: boolean; nivel: number }[]; carga: 'recarga' | 'calor' | 'carga'; ahogada: boolean;
  activo: { id: string; listo: boolean } | null; esquivaLista: boolean;
  calma: boolean; tab: boolean; mapa: boolean; migajas: number | null; monedas: number | null; llaves: number | null;
  jefes: { id: number; nombre: string; fases: number; piezas: boolean[] }[];
  reloj: { texto: string; corre: boolean; /** Quedan diez segundos o menos. */ prisa?: boolean; /** En el tren el tiempo es un trenecito que se acerca a la estación. */ tren?: boolean } | null;
  /** Con el Pan Dorado o la Masa Madre en la espalda: cuántos trozos (o burbujas) le quedan y qué falta para salir. */
  fuga: { trozos: number; faltan: string; masa?: boolean } | null;
  /** Con Rosca de Reyes: cuántas rebanadas van y, si te salió el muñequito, qué tan caliente está tu olla. */
  rosca: { van: number; /** Peleas que lleva la olla; -1 si la de este piso ya se abrió; nulo si la corona no es tuya. */ olla: number | null } | null;
  /** Acaba de salir el muñequito: a ti o a alguien más. */
  muneco: { tuyo: boolean; de: string; tren: boolean } | null;
  /** El reto de este piso: qué pide, cómo va y qué paga. */
  reto: { dice: string; cuenta: string | null; estado: 'va' | 'ya' | 'no'; paga: string } | null;
  /** El logro que se acaba de cumplir: si son varios, dice el primero y cuántos más. */
  logro: { nombre: string; mas: number; ropa: string | null; premio: string } | null;
  modo: { ronda: number; /** En Puros jefes se cuentan peleas; aquí, cuántas veces se ha enfurecido el jefe. */ furia?: number } | { puntos: number; medalla: DailyMedal; /** A qué amigo sigues en la tabla de hoy; sin puntos, ya los pasaste a todos. */ sigo: { u: string; puntos?: number } | null } | null;
  /** En el tren: lo que está por pasar (o pasando) en el vagón. */
  suceso: ReturnType<typeof seAvisa>;
  letrero: string | null; aviso: string | null; pista: string | null; ayuda: boolean; reinicia: boolean;
  cerca: Cerca | null; etiquetas: Etiqueta[]; vendedor: string | null;
  /** Con Tab: lo que llevas. `plano` cambia cuando el mapa chico se tiene que volver a dibujar. */
  objetos: string[] | null; plano: string;
}

const lejos = (e: GameEngine, x: number, y: number) => Math.hypot(e.player.x + 7 - x, e.player.y + 8 - y);
/** Desde dónde se asoma la tarjeta con la sala limpia, antes de poder tomar la cosa. */
const ASOMA = 46;

/** De un arma se dice en qué nivel viene y, si alguien ya le hizo su cambio, lo que hace con él. */
function ficha(id: string, e?: GameEngine, q?: object | null): Pick<Cerca, 'nombre' | 'texto' | 'nivel' | 'combina' | 'deja'> {
  const a = WEAPONS[id], o = a ?? ITEMS[id] ?? ACTIVE_ITEMS[id] ?? FOODS[id], w = a && e && e.gameMode !== 'endless' ? hallada(e, id, q) : null, k = cambioDe(w), par = e && !FOODS[id] ? combinaCon(e, id) : [], cerca = e && conDeCerca(e, id), deja = a && e && seQueda(e, w ?? a);
  return { nombre: nombre(o?.name ?? id), texto: k ? `${k.nombre}: ${k.dice[0].toLowerCase()}${k.dice.slice(1)}` : frase((a ? a.special : FOODS[id] ? o?.description : diceDe(e, id)) ?? '') + (cerca ? ` ${cerca}` : ''), ...(w ? { nivel: nivelDe(w) } : null), ...(par.length ? { combina: par } : null), ...(deja ? { deja: { nombre: `${nombre(WEAPONS[deja.id].name)}${w ? `, nivel ${deja.nivel}` : ''}`, dice: deja.dice } } : null) };
}
function verbo(e: GameEngine, q: { itemId: string; isWeapon: boolean }, normal: string) {
  const p = e.player;
  return q.isWeapon && p.weapons.every(Boolean) || !q.isWeapon && ACTIVE_ITEMS[q.itemId] && p.activeItem && p.activeItem !== q.itemId ? 'Cambiar' : normal;
}
/** Lo mismo que paga recycleNearestEndlessFloorItem. */
const reciclaje = (id: string, arma: boolean) => 4 + Math.max(1, (WEAPONS[id] ?? ITEMS[id] ?? ACTIVE_ITEMS[id])?.rarity ?? 1) * 3 + (arma ? 3 : 0);

export const NOMBRE_SALA: Partial<Record<RoomType, string>> = {
  [RoomType.ITEM]: 'Sala del tesoro', [RoomType.TREASURE]: 'Sala del tesoro', [RoomType.SHOP]: 'Tienda', [RoomType.GUN_VAN]: 'Camioneta de armas', [RoomType.CHALLENGE]: 'Desafío',
  [RoomType.CHOICE]: 'Elige un premio', [RoomType.BOSS]: 'Jefe del piso', [RoomType.SUBBOSS]: 'Alguien te cierra el paso', [RoomType.MINIBOSS]: 'Alguien te cierra el paso', [RoomType.EVENT]: 'Un asunto pendiente', [RoomType.SECRET]: 'Bóveda secreta',
};
/** Lo que se avisa al viajar: lo del vagón o, arriba, el puente bajo. */
const seAvisa = (c?: RoomContent) => avisaPuente(c) ? { que: 'puente' as const, lado: 1 as const, ya: false } : delVagon(c);
const nombreSala = (r: MapRoom) => r.piso !== undefined ? undefined : r.type === RoomType.BOSS && esTren(r.floorIndex ?? 0) ? 'Jefe del tramo' : r.preso ? 'Celda' : r.techo ? 'Techo' : r.type === RoomType.EVENT && r.template === 'cafe' ? 'Café' : NOMBRE_SALA[r.type];
const DENTRO: Partial<Record<RoomType, string>> = {
  [RoomType.ITEM]: 'Adentro hay algo que vale la pena.', [RoomType.TREASURE]: 'Adentro hay algo que vale la pena.', [RoomType.SHOP]: 'Objetos y comida a cambio de migajas.',
  [RoomType.GUN_VAN]: 'Armas a cambio de migajas.', [RoomType.CHOICE]: 'Varios premios: te llevas uno.', [RoomType.EVENT]: 'Comida y un descanso.', [RoomType.SECRET]: 'Nadie debería saber de este lugar.',
};
const MODIFICADORES: Record<string, string> = { blackout: 'Se fue la luz', alarm: 'La alarma está encendida', waxed: 'El piso está encerado', cameras: 'Hay cámaras encendidas', openVault: 'Dejaron la bóveda abierta' };

/** Las cosas de la sala en el mismo orden en que el motor decide cuál se toma. */
function cosas(e: GameEngine, r: MapRoom, c: RoomContent) {
  const lista: { q: Cerca; d: number; alcance: number }[] = [], p = e.player;
  const pon = (q: Cerca, d: number, alcance: number) => { lista.push({ q, d, alcance }); };
  for (let i = c.items.length - 1; i >= 0; i--) {
    const it = c.items[i]; if (it.vacuuming) continue;
    const x = it.x + 8, y = it.y + 8;
    pon({ clase: 'objeto', id: it.itemId, x, y, ...ficha(it.itemId, e, it), accion: verbo(e, it, 'Tomar'), recicla: e.gameMode === 'endless' && lejos(e, x, y) < 34 ? reciclaje(it.itemId, it.isWeapon) : undefined }, lejos(e, x, y), e.swapGuard > 1 ? 0 : 24);
  }
  for (const [ped, elige] of [[c.pedestal, false], ...(c.choiceTaken ? [] : c.choices ?? []).map(x => [x, true])] as [RoomContent['pedestal'], boolean][]) {
    if (!ped || ped.taken) continue;
    const u = pedestalInteractPoint(ped);
    pon({ clase: 'objeto', id: ped.itemId, x: u.x, y: ped.y + 4, ...ficha(ped.itemId, e), nota: elige ? 'Solo puedes llevarte uno.' : ped.bossLoot ? 'Lo cuidaba el jefe.' : undefined, accion: verbo(e, ped, 'Tomar') }, lejos(e, u.x, u.y), PEDESTAL_INTERACT_RADIUS);
  }
  if (c.event && !c.dangerEventActive) {
    const ev = c.event, def = EVENTS[ev.kind], opciones = def.options.map(o => nombre(o.replace(' · ', ' por ')));
    pon({ clase: 'evento', id: ev.kind, x: ev.x + 8, y: ev.y + 8, nombre: nombre(def.name), texto: ev.message && ev.used ? ev.message : def.description, nota: ev.used ? undefined : ev.message || undefined, accion: ev.used ? null : opciones[ev.selected] ?? null, ...(ev.used ? {} : { opciones, elegida: ev.selected }) }, lejos(e, puntoEvento(ev).x, puntoEvento(ev).y), ev.used ? 0 : ALCANCE_EVENTO);
  }
  if (c.chest && !c.chest.opened) pon({ clase: 'cofre', id: 'cofre', x: c.chest.x + 10, y: c.chest.y + 8, nombre: 'Cofre', texto: 'Guarda un objeto y migajas.', nota: r.cleared ? undefined : 'Se abre cuando no quede ningún guardia.', accion: r.cleared ? 'Abrir' : null }, lejos(e, c.chest.x + 10, c.chest.y + 8), 28);
  if (c.jaula && !c.jaula.abierta && r.cleared) pon({ clase: 'jaula', id: c.jaula.quien, x: c.jaula.x, y: c.jaula.y - 26, nombre: `Jaula de ${compa(c.jaula.quien).nombre}`, texto: 'Ábrela y se une a la banda para siempre.', accion: 'Abrir' }, lejosDeJaula(p, c.jaula), ALCANCE_JAULA);
  for (const s of c.shopItems ?? []) {
    if (s.sold) continue;
    const n = shopPrice(e, s), falta = Math.max(0, Math.ceil(n - p.crumbs)), lleno = !!s.isFood && p.hp >= p.maxHp;
    pon({ clase: 'tienda', id: s.itemId, x: s.x, y: s.y, ...ficha(s.itemId, e), precio: { n, de: 'migajas', falta }, nota: falta ? `Te ${falta === 1 ? 'falta' : 'faltan'} ${cuenta(falta, 'migaja', 'migajas')}.` : lleno ? 'Ya tienes la vida completa.' : undefined, accion: falta || lleno ? null : verbo(e, { itemId: s.itemId, isWeapon: !!s.isWeapon }, 'Comprar') }, lejos(e, puntoPuesto(s).x, puntoPuesto(s).y), ALCANCE_PUESTO);
  }
  if (c.soborno && !c.soborno.usado) {
    const n = precioSoborno(e), falta = Math.max(0, Math.ceil(n - p.crumbs)), busca = aceptaSoborno(e);
    pon({ clase: 'soborno', id: 'soborno', x: c.soborno.x, y: c.soborno.y, nombre: 'Soborno', texto: 'Por unas migajas aquí nadie te vio. Baja la alerta del banco.', precio: { n, de: 'migajas', falta: busca ? falta : 0 }, nota: !busca ? 'Se acepta desde dos sirenas.' : falta ? `Te ${falta === 1 ? 'falta' : 'faltan'} ${cuenta(falta, 'migaja', 'migajas')}.` : undefined, accion: busca && !falta ? 'Sobornar' : null }, lejos(e, c.soborno.x, c.soborno.y), ALCANCE_SOBORNO);
  }
  if (c.taller && r.cleared) {
    const w = p.weapons[p.activeWeapon] ?? p.weapons[0], m = puntoMesa(c.taller);
    pon({ clase: 'taller', id: 'taller', x: c.taller.x, y: c.taller.y, nombre: 'Taller', texto: 'Sube de nivel tus armas con migajas.', nota: w ? `${nombre(w.name)}: nivel ${nivelDe(w)} de ${NIVELES}.` : undefined, accion: 'Abrir' }, lejos(e, m.x, m.y), ALCANCE_MESA);
  }
  if (c.pan) pon({ clase: 'pan', id: 'pan', x: c.pan.x, y: c.pan.y, ...(esTren(e.map.floorIndex) ? { nombre: 'La Masa Madre', texto: TARJETA_MASA(e.difficulty, e.nivel), accion: 'Llevártela' } : esSucursal(e.map.floorIndex) ? { nombre: 'Los Ahorros', texto: TARJETA_AHORROS, accion: 'Llevártelos' } : { nombre: 'El Pan Dorado', texto: TARJETA_PAN(e.difficulty, e.nivel), accion: 'Llevártelo' }) }, lejos(e, c.pan.x, c.pan.y + 22), ALCANCE_PAN);
  if (c.stairs?.unlocked) pon({ clase: 'escalera', id: 'escalera', x: c.stairs.x + 16, y: c.stairs.y + 12, ...(esTren(e.map.floorIndex) ? { nombre: 'Siguiente tramo', texto: `Es el ${donde(e.map.floorIndex + 1).n}: ${donde(e.map.floorIndex + 1).nombre.toLowerCase()}. Ya no podrás regresar.`, accion: 'Pasar' } : { nombre: 'Escaleras', texto: `Bajan al piso ${donde(e.map.floorIndex).n + 1}. Ya no podrás regresar.`, accion: 'Bajar' }) }, lejos(e, c.stairs.x + 16, c.stairs.y + 16), 34);
  if (!e.transition.active && alTecho(e, r)) pon({ clase: 'escalera', id: 'techo', x: ESCALERA.x, y: ESCALERA.y + 4, nombre: 'Al techo', texto: 'Lleva al vagón que sigue, por arriba: la mitad de los guardias y un tercio de las migajas.', nota: 'Por dentro hay un guardia más y un cofre.', accion: 'Subir' }, lejos(e, ESCALERA.x, ESCALERA.y), ALCANCE_ESCALERA);
  if (e.fuga && !e.transition.active && esFurgon(r)) pon({ clase: 'enganche', id: 'enganche', x: ENGANCHE.x, y: ENGANCHE.y, nombre: 'El enganche', texto: e.fuga.jala ? 'No lo sueltes. Lo que avanzaste se queda.' : e.juntos ? 'Jala tres segundos sin soltar. Si jalan dos, tarda la mitad.' : 'Jala tres segundos sin soltar y el vagón se separa.', accion: 'Jalar', sostener: true }, lejos(e, ENGANCHE.x, ENGANCHE.y), ALCANCE_ENGANCHE);
  if (c.olla && c.olla.abre === undefined) pon({ clase: 'olla', id: 'olla', x: c.olla.x, y: c.olla.y - 6, nombre: 'Olla de tamales', texto: `Escoges un tamal de tres${e.juntos ? ', cada quien el suyo' : ''}. Hay una olla por ${esTren(e.map.floorIndex) ? 'tramo' : 'piso'}.`, nota: p.corona ? 'Al abrirla el olor sube la alerta media sirena.' : e.run.rosca?.corona == null ? 'La abre quien recoja el muñequito.' : `La abre ${e.juntos?.nombreDe(e.run.rosca.corona) ?? 'quien trae la corona'}: trae la corona.`, accion: p.corona ? 'Abrir' : null }, lejos(e, c.olla.x, c.olla.y), ALCANCE_OLLA);
  if (c.olla && (c.olla.abre ?? 0) >= SALEN && c.olla.tomado === undefined) for (const { x, y, k } of c.olla.tres.map(([a, b], k) => ({ x: c.olla!.x + a, y: c.olla!.y + b, k })).sort((a, b) => lejos(e, a.x, a.y) - lejos(e, b.x, b.y))) pon({ clase: 'tamal', id: 'tamal' + k, x, y, ...TAMALES[k], nota: sirveTamal(e, k) ? 'Solo puedes comerte uno.' : 'Ya tienes la vida completa.', accion: sirveTamal(e, k) ? 'Comer' : null }, lejos(e, x, y), ALCANCE_TAMAL);
  if (c.rebanada?.en === 'mueble' && r.cleared) pon({ clase: 'rebanada', id: 'rebanada', x: c.rebanada.x, y: c.rebanada.y - 4, nombre: 'Rebanada de rosca', texto: `Un corazón. Si estás completo, ${MIGAJAS} migajas.`, accion: 'Sacar' }, lejos(e, c.rebanada.x, c.rebanada.y), ALCANCE_MUEBLE);
  if (r.cleared && !e.transition.active) for (const { x, y, sala } of puertas(e, r)) {
    if (!specialRoomLocked(sala)) continue;
    const libre = gratis(e), n = specialRoomKeyCost(sala), falta = libre ? 0 : Math.max(0, n - p.bankKeys);
    pon({ clase: 'puerta', id: sala.type, x, y, nombre: nombreSala(sala) ?? 'Puerta cerrada', texto: DENTRO[sala.type] ?? '', precio: libre ? undefined : { n, de: 'llaves', falta }, nota: libre ? 'Gratis con la ganzúa.' : falta ? `Te ${falta === 1 ? 'falta' : 'faltan'} ${cuenta(falta, 'llave', 'llaves')}.` : undefined, accion: falta ? null : 'Abrir' }, lejos(e, x, y), 50);
  }
  return lista;
}
function puertas(e: GameEngine, r: MapRoom) {
  return r.doors.flatMap((d: Dir) => { const v = DIR_VECTORS[d], t = DOOR_TILE[d], sala = e.map.rooms.get(`${r.gx + v.x},${r.gy + v.y}`); return !sala || sala.type === RoomType.SECRET && !sala.revealed ? [] : [{ d, sala, x: t.x * 32 + 16, y: t.y * 32 + 16 }]; });
}
function buscaCerca(e: GameEngine, r: MapRoom, c: RoomContent, calma: boolean): Cerca | null {
  const todas = cosas(e, r, c), toma = todas.find(t => t.d < t.alcance); if (toma) return toma.q;
  if (!calma) return null;
  // Mientras quien salió de la jaula festeja y se va, no se le pone una tarjeta encima.
  if (!(c.jaula?.abierta && c.jaula.abierta < DESPEDIDA)) for (const f of c.pickups) if (FOODS[f.type]) { const lleno = e.player.hp >= e.player.maxHp; if (lleno) todas.push({ q: { clase: 'comida', id: f.type, x: f.x, y: f.y, ...ficha(f.type), nota: !traeTupper(e.player) ? 'Ya tienes la vida completa.' : (e.player.tupper?.length ?? 0) < CABEN ? 'Pásale por encima y va al tupper.' : 'El tupper va lleno.', accion: null }, d: lejos(e, f.x, f.y), alcance: 0 }); }
  const asoma = todas.filter(t => t.d < Math.max(ASOMA, t.alcance)).sort((a, b) => a.d - b.d)[0];
  return asoma ? { ...asoma.q, accion: null, recicla: undefined } : null;
}

const plural = (n: string, uno: string, varios: string) => cuenta(Number(n), uno, varios);
const DICHOS: [RegExp, (m: RegExpMatchArray) => string][] = [
  [/^ATRACO SIN FIN · RONDA 1$/, () => 'Empieza la ronda 1.'], [/^RONDA (\d+) LISTA · SIGUE (\d+)$/, m => `Ronda ${m[1]} lista. Sigue la ${m[2]}.`],
  [/^RONDA (PERFECTA|SUPERADA)(.*)$/, m => `${m[1] === 'PERFECTA' ? 'Ronda perfecta: no te tocaron.' : 'Pasaste la ronda.'}${/\+(\d+)/.test(m[2]) ? ` Recogiste ${m[2].match(/\+(\d+)/)![1]} migajas.` : ''}`],
  [/^PUROS JEFES · PELEA 1$/, () => 'Pelea 1. Gana antes de que se enfurezca.'], [/^PELEA (\d+) LISTA · SIGUE (\d+)$/, m => `Pelea ${m[1]} lista. Sigue la ${m[2]}.`], [/^MIGAS CONSERVADAS · SIGUIENTE PELEA$/, () => 'Guardaste tus migajas. Sigue la otra pelea.'],
  [/^PELEA (PERFECTA|GANADA)(.*)$/, m => `${m[1] === 'PERFECTA' ? 'Pelea perfecta: no te tocaron.' : 'Ganaste la pelea.'}${/\+(\d+)/.test(m[2]) ? ` Recogiste ${m[2].match(/\+(\d+)/)![1]} migajas.` : ''}`], [/^FURIA$/, () => 'Te tardaste: ahora ataca más seguido.'],
  [/^MIGA(JA)?S INSUFICIENTES$/, () => 'No te alcanzan las migajas.'], [/^MIGAS CONSERVADAS/, () => 'Guardaste tus migajas. Sigue la otra ronda.'], [/^RECICLADO · \+(\d+)/, m => `Lo cambiaste por ${plural(m[1], 'migaja', 'migajas')}.`],
  [/^PRESIÓN 100%/, () => 'La presión llegó al máximo: vienen refuerzos.'], [/^¡?REFUERZOS? (EN CAMINO|DURANTE)/, () => 'Vienen refuerzos.'], [/^LLAVES? BANCARIAS? · (\d+)$/, m => m[1] === '1' ? 'Encontraste una llave.' : `Encontraste una llave. Llevas ${m[1]}.`],
  [/^PUERTA ABIERTA/, () => 'Abriste la puerta con 1 llave.'], [/^CERRADURA MAESTRA/, () => 'Abriste la puerta con 2 llaves.'], [/^REQUIERE (\d)/, m => `Necesitas ${plural(m[1], 'llave', 'llaves')}.`],
  [/^SALA PERFECTA$/, () => 'Sala perfecta: no te tocaron.'], [/^(\d) SALAS · /, m => `${m[1]} salas seguidas sin que te toquen.`], [/^OBJETO REPETIDO · \+(\d+)/, m => `Ya lo tenías: ${m[1]} migajas.`], [/^RECOGIENDO/, () => 'Recogiendo el botín…'],
  [/^PELIGRO · (.+)$/, m => `Peligro: ${m[1].toLowerCase()}.`], [/^MÓDULO DESTRUIDO/, () => 'Le rompiste una pieza al jefe.'], [/^ENRAGE · (.+)$/, m => `${nombre(m[1], true)} se enfurece.`], [/^FASE \d · (.+)$/, m => `${nombre(m[1], true)} cambia de ataque.`],
  [/^UNA PALOMA DA EL AVISO$/, () => 'Una paloma da el aviso.'], [/^CÁMARAS DESACTIVADAS$/, () => 'Apagaste las cámaras.'],
  [/^BOTÍN DEL JEFE$/, () => 'El jefe dejó su botín.'], [/^VIDA COMPLETA$/, () => 'Ya tienes la vida completa.'],
  [/^PRESO · (\w+)$/, m => `Aquí tienen a ${compa(m[1]).nombre}. Acaba con los guardias.`], [/^JAULA CON GUARDIAS$/, () => 'Primero acaba con los guardias.'],
  [/^LIBRE · (\w+)$/, m => `Liberaste a ${compa(m[1]).nombre}. ${REGALO[compa(m[1]).id].dice}`],
  [/^AL TUPPER · (.+)$/, m => `Al tupper: ${nombre(m[1]).toLowerCase()}.`], [/^SE COMIÓ · (.+)$/, m => `Sacó del tupper: ${nombre(m[1]).toLowerCase()}.`], [/^ABIERTA CON LA GANZÚA$/, () => 'La abriste con la ganzúa, sin gastar llaves.'],
  [/^ROSCA COMPLETA$/, () => 'Completaste la rosca. El Pato rosca te espera en el armario.'], [/^HOY HAY ROSCA$/, () => 'Hoy hay rosca: ocho rebanadas escondidas.'], [/^HUELE A ROSCA$/, () => HUELE],
  [/^OLLA LISTA$/, () => 'Ya están los tamales. Abre la olla.'], [/^OLLA LISTA · DE OTRO$/, () => 'Ya están los tamales.'], [/^REBANADA (\d) · DE (.+)$/, m => `${m[2]} se comió la rebanada ${m[1]} de ${REBANADAS}.`], [/^TAMAL (\d)$/, m => ['Tamal verde: un corazón.', 'Tamal rojo: 25 % más fuerte en la próxima pelea.', 'Tamal de dulce: un escudo.'][Number(m[1])]],
  [/^REBANADA (\d)( · LLENO)?$/, m => `Rebanada ${m[1]} de ${REBANADAS}.${m[2] ? ` Ya estabas completo: ${MIGAJAS} migajas.` : ''}`],
];
const HUELE = 'Huele a rosca';
/** El motor avisa en mayúsculas y con palabras viejas; aquí se vuelve una frase. */
export function aviso(t: string): string {
  for (const [r, f] of DICHOS) { const m = t.match(r); if (m) return f(m); }
  return frase(t).replace(/ · /g, '. ');
}
const DEL_JEFE = /^(FASE|ENRAGE|MÓDULO|¡?REFUERZO)/;

function reloj(e: GameEngine, r: MapRoom, c: RoomContent): Foto['reloj'] {
  if (e.fuga) { const tren = esTren(e.map.floorIndex); return { texto: e.fuga.tiempo > 0 ? tren ? 'Suelta el vagón' : 'Sal del banco' : 'Vienen por ti', corre: true, prisa: e.fuga.tiempo <= 600, ...(tren ? { tren } : null) }; }
  if (c.dangerEventActive) return (c.dangerEventTimer ?? 0) > 0 ? { texto: 'Aguanta', corre: true } : { texto: 'Acaba con los que quedan', corre: false };
  if (r.cleared) return null;
  if (c.challenge === 'alarm') return { texto: 'Aguanta la alarma', corre: true };
  if (c.challenge === 'flawless') return { texto: c.damaged ? 'Te tocaron: ya no hay premio extra' : 'Que nadie te toque', corre: false };
  return r.modifier === 'cameras' && !c.modifierResolved ? { texto: 'Rompe las cámaras', corre: true } : null;
}
/** Segundos que quedan y qué parte del total es. */
export function cuentaAtras(e: GameEngine): { s: number; parte: number } {
  const c = e.contents.get(e.currentKey); if (!c) return { s: 0, parte: 0 };
  // Sin tiempo, cuenta lo que falta para que entre la siguiente pareja.
  if (e.fuga) { const q = e.fuga.tiempo, falta = q > 0 ? q : CADA_OLA - (-q % CADA_OLA), de = q > 0 ? e.fuga.total : CADA_OLA; return { s: Math.ceil(falta / 60), parte: Math.max(0, Math.min(1, falta / de)) }; }
  const t = c.dangerEventActive ? c.dangerEventTimer ?? 0 : c.challenge === 'alarm' ? c.alarmTimer ?? 0 : c.securityTimer ?? 0, total = c.dangerEventActive ? c.dangerEventTotal ?? 1 : c.challenge === 'alarm' ? 1800 : 540;
  return { s: Math.ceil(t / 60), parte: Math.max(0, Math.min(1, t / Math.max(1, total))) };
}

/** Cuánto llevas jalado del enganche, de 0 a 1. */
export const jalado = (e: GameEngine) => (e.fuga?.jala ?? 0) / JALA;

/** Ganar o gastar se ve un momento aunque estés peleando. Guarda lo que llevabas en la lectura anterior. */
export interface Rastro { migajas: number; monedas: number; verMigajas: number; verMonedas: number; ficha: GameEngine['pickupCard']; deQue: 'tomado' | 'visto' | 'cambio'; fx: number; fy: number; /** A qué amigo sigues en este intento del Diario. */ sigo: string; corrida: unknown; /** Cuadros que le faltan al consejo del mapa, que espera a que el mapa se vea. */ porMapa: number; mapa: boolean }
export const crearRastro = (e: GameEngine): Rastro => ({ migajas: e.player.crumbs, monedas: e.totalGoldenCrumbs, verMigajas: 0, verMonedas: 0, ficha: null, deQue: 'tomado', fx: 0, fy: 0, sigo: '', corrida: null, porMapa: 0, mapa: false });
const UN_MOMENTO = 110;
/** El amigo al que sigues en el Diario, si la tabla que se conoce es la del banco que estás jugando. */
function sigoA(e: GameEngine, r: Rastro): { u: string; puntos?: number } | null {
  if (r.corrida !== e.run) { r.corrida = e.run; r.sigo = ''; } const m = marcas.marcas; if (m.dia !== e.daily.key) return null;
  const jugaron = m.gente.filter(q => q.puntos !== undefined); r.sigo = aSeguir(jugaron, e.daily.score, r.sigo);
  return !r.sigo ? null : r.sigo === PRIMERO ? { u: '' } : { u: r.sigo, puntos: jugaron.find(q => q.u === r.sigo)!.puntos };
}
/** El motor usa la misma ficha para lo que tomas, para lo que ves por primera vez en una sala y para el arma a la que cambias. */
function deQueEs(e: GameEngine): Rastro['deQue'] {
  const t = e.pickupCard, p = e.player; if (!t) return 'tomado';
  if (t.isWeapon && !t.first && t.timer <= 40) return 'cambio';
  const tuyo = t.isWeapon ? p.weapons.some(w => w?.id === t.itemId) : p.items.includes(t.itemId) || p.activeItem === t.itemId;
  return tuyo || !enLaSala(e, t.itemId) ? 'tomado' : 'visto';
}
const enLaSala = (e: GameEngine, id: string) => { const r = e.map.rooms.get(e.currentKey), c = e.contents.get(e.currentKey); return r && c ? cosas(e, r, c).find(t => t.q.id === id && t.q.clase !== 'evento')?.q : undefined; };
export function sigue(r: Rastro, e: GameEngine) {
  if (r.migajas !== e.player.crumbs) { r.migajas = e.player.crumbs; r.verMigajas = e.frame + UN_MOMENTO; }
  if (r.monedas !== e.totalGoldenCrumbs) { if (e.totalGoldenCrumbs > r.monedas) r.verMonedas = e.frame + UN_MOMENTO; r.monedas = e.totalGoldenCrumbs; }
  if (e.tutorialHint?.kind === 'map') r.porMapa = 240; else if (e.tutorial.map) r.porMapa = 0; else if (r.porMapa && r.mapa) r.porMapa--;
  if (r.ficha !== e.pickupCard) { r.ficha = e.pickupCard; r.deQue = deQueEs(e); r.fx = e.player.x + 7; r.fy = e.player.y + 8; }
}

/** Con ropa de premio manda ese: es el que más gusta. */
function deLogro(e: GameEngine): Foto['logro'] {
  const a = e.run.avisoLogro; if (!a || e.run.time >= a.hasta) return null; const l = a.ids.flatMap(id => logroDe(id) ?? []), x = l.find(q => q.ropa) ?? l[0]; if (!x) return null;
  return { nombre: x.nombre, mas: l.length - 1, ropa: x.ropa ?? null, premio: x.ropa ? nombre(getSkin(x.ropa).name, true) : `+${cuenta(x.monedas ?? 0, 'moneda', 'monedas')}` };
}

export function leer(e: GameEngine, rastro: Rastro = crearRastro(e)): Foto {
  const p = e.player, r = e.map.rooms.get(e.currentKey)!, c = e.contents.get(e.currentKey)!, arma = p.weapons[p.activeWeapon], sinFin = e.gameMode === 'endless', def = (b: Enemy) => BOSSES[b.bossType] ?? SUBBOSSES[b.bossType] ?? MINIBOSSES[b.bossType];
  const calma = sinFin ? !e.endless.roundActive : r.cleared && !c.dangerEventActive, tab = !!e.keys.tab && !e.touchMode, todo = calma || tab, jefes = c.enemies.filter(b => b.isBoss && b.hp > 0);
  // En el celular no caben el anuncio del muñequito y una tarjeta: primero el anuncio, dos segundos y medio.
  const fiesta = e.run.rosca?.fiesta ?? 0, primero = e.touchMode && fiesta > FIESTA - 150;
  let cerca = primero ? null : buscaCerca(e, r, c, calma);
  const t = e.pickupCard, etiqueta = e.roomLabelTimer > 0 ? e.roomLabel : '', delJefe = DEL_JEFE.test(etiqueta);
  const deQue = rastro.ficha === t ? rastro.deQue : deQueEs(e), visto = t && deQue === 'visto' ? enLaSala(e, t.itemId) : undefined;
  // Lo que acabas de tomar se explica en la misma tarjeta, en el lugar donde estaba. Peleando es solo un aviso.
  if (t && calma && deQue === 'tomado' && !cerca?.accion) cerca = { clase: 'objeto', id: t.itemId, x: rastro.ficha === t ? rastro.fx : p.x + 7, y: rastro.ficha === t ? rastro.fy : p.y + 8, ...ficha(t.itemId, e), nivel: undefined, deja: undefined, ...(e.synergyNotice ? { combina: yaCombina(e, t.itemId), armada: true } : null), accion: null, nuevo: t.first };
  // Lo que ves por primera vez se presenta en su sitio.
  else if (visto && calma && !cerca) cerca = { ...visto, accion: null, recicla: undefined, nuevo: true };
  const especial = etiqueta && !delJefe && !sinFin && !jefes.length ? etiqueta === 'HUELE A ROSCA' ? HUELE : r.modifier && !r.cleared && !nombreSala(r) ? MODIFICADORES[r.modifier] : nombreSala(r) : undefined;
  const etiquetas: Etiqueta[] = (c.shopItems ?? []).flatMap(s => s.sold || cerca?.clase === 'tienda' && cerca.x === s.x && cerca.y === s.y ? [] : [{ x: s.x, y: s.y + 17, texto: String(shopPrice(e, s)), migajas: true, caro: p.crumbs < shopPrice(e, s), combina: !s.isFood && combinaCon(e, s.itemId).length > 0 }]);
  // Lo que se junta con algo tuyo se ve desde lejos.
  if (calma) for (const q of cosas(e, r, c)) if (q.q.clase === 'objeto' && q.q.combina && !(cerca?.x === q.q.x && cerca.y === q.q.y)) etiquetas.push({ x: q.q.x, y: q.q.y + 20, texto: 'Combina', combina: true });
  if (calma && !sinFin && cerca?.clase !== 'puerta') for (const q of puertas(e, r)) { const n = nombreSala(q.sala); if (n && !specialRoomLocked(q.sala) && lejos(e, q.x, q.y) < 80) etiquetas.push({ x: q.x - DIR_VECTORS[q.d].x * 44, y: q.y - DIR_VECTORS[q.d].y * 34, texto: n }); }
  const mapa = todo && !sinFin && !(e.touchMode && cerca), pista = e.tutorialHint?.kind ?? (rastro.porMapa ? 'map' : null); rastro.mapa = mapa;
  return {
    vida: p.hp, maxima: p.maxHp, escudo: p.shield + p.contactShield + (p.helmetShield ? 1 : 0), poca: p.hp <= 1.5, tupper: traeTupper(p) ? [...p.tupper ?? []] : null,
    sirenas: conSirenas(e) ? sirenas(e.alert) : null, cambioAlerta: e.letreroAlerta && !(e.touchMode && cerca) ? { ...nivelDeAlerta(e, e.letreroAlerta.nivel), nivel: e.letreroAlerta.nivel, sube: e.letreroAlerta.sube, explica: e.letreroAlerta.explica ? EXPLICA : null } : null,
    armas: p.weapons.flatMap((w, i) => w ? [{ id: w.id, enMano: i === p.activeWeapon, nivel: nivelDe(w) }] : []), carga: arma && seCalienta(arma.id) && !arma.hace?.frio ? 'calor' : arma?.carga ? 'carga' : 'recarga', ahogada: p.overheat > 0,
    activo: p.activeItem ? { id: p.activeItem, listo: p.activeItemCooldown <= 0 } : null, esquivaLista: p.dashCooldown <= 0,
    calma, tab, mapa, migajas: todo && !e.fuga || rastro.verMigajas > e.frame ? Math.floor(p.crumbs) : null, monedas: rastro.verMonedas > e.frame ? e.totalGoldenCrumbs : null, llaves: todo && !sinFin && !e.fuga ? p.bankKeys : null,
    jefes: jefes.slice(0, 2).map(b => ({ id: b.id, nombre: nombre(def(b)?.name ?? 'Jefe', true), fases: BOSSES[b.bossType] ? 3 : SUBBOSSES[b.bossType] ? 2 : 1, piezas: (b.bossParts ?? []).filter(q => b.bossPhase >= (q.exposedPhase ?? 0)).map(q => !q.destroyed) })),
    reloj: jefes.length ? null : reloj(e, r, c),
    fuga: e.fuga && r.piso !== undefined ? { trozos: e.fuga.trozos, ...(esTren(r.piso) ? { faltan: dichoTechos(r.gx), masa: true } : { faltan: dichoPisos(r.piso) }) } : null,
    rosca: e.run.rosca && todo && !e.fuga ? { van: e.run.rosca.van, olla: p.corona ? yaHubo(e) ? -1 : e.run.rosca.calor : null } : null,
    muneco: fiesta && !(e.touchMode && cerca) ? { tuyo: !!p.corona, de: e.juntos?.nombreDe(e.run.rosca!.corona ?? 0) ?? '', tren: esTren(e.map.floorIndex) } : null,
    reto: seVeReto(e, todo) && !(e.touchMode && cerca && e.run.reto!.estado === 'va') ? { dice: dichoReto(e.run.reto!), cuenta: e.run.reto!.estado === 'va' ? cuentaReto(e.run.reto!) : null, estado: e.run.reto!.estado, paga: dichoPaga(e.run.reto!) } : null,
    logro: deLogro(e),
    modo: sinFin ? { ronda: Math.max(1, e.endless.round), ...(e.endless.jefes ? { furia: e.endless.furia } : null) } : e.gameMode === 'daily' ? { puntos: Math.round(e.daily.score), medalla: medalForScore(e.daily.score), sigo: sigoA(e, rastro) } : null,
    suceso: seAvisa(c), letrero: especial && !seAvisa(c) && !(e.touchMode && cerca) ? especial : null,
    aviso: e.restartHold > 0 ? null : t && deQue === 'cambio' ? `${nombre(t.name)}.` : t && !calma && deQue === 'tomado' ? `Tomaste ${nombre(t.name)}.` : e.synergyNotice ? `Nueva combinación: ${nombre(e.synergyNotice.name).toLowerCase()}.` : delJefe ? aviso(etiqueta) : e.toastTimer > 0 && e.toast ? aviso(e.toast) : null,
    pista: pista === 'map' && !mapa ? null : pista, ayuda: e.tutorialRun && equivale(e.map.floorIndex) === 0 && !e.touchMode && e.run.time < 60 * 45, reinicia: e.restartHold > 0,
    cerca, etiquetas, vendedor: c.shopItems && (c.merchantUntil ?? 0) > e.frame && c.merchantLine && !(e.touchMode && cerca) ? c.merchantLine : null,
    objetos: tab ? [...p.items] : null, plano: mapa ? [...visibleRoomKeys(e)].map(k => { const q = e.map.rooms.get(k)!; return `${k}${q.visited ? 1 : 0}${q.cleared ? 1 : 0}${specialRoomLocked(q) ? 1 : 0}${e.contents.get(k)?.stairs?.unlocked ? 1 : 0}${quedaRebanada(e, k) ? 'r' : ''}`; }).join() + e.currentKey : '',
  };
}
/** Con esto cambia, la pantalla se vuelve a escribir en ese mismo cuadro y no espera su turno. */
export const urge = (e: GameEngine) => { const p = e.player; return `${e.state}|${p.hp}|${p.maxHp}|${p.shield + p.contactShield}|${p.tupper?.length ?? 0}|${p.helmetShield}|${p.activeWeapon}|${p.weapons[0]?.id}|${p.weapons[1]?.id}|${nivelDe(p.weapons[0])}${nivelDe(p.weapons[1])}|${p.activeItem}|${p.activeItemCooldown <= 0}|${p.dashCooldown <= 0}|${e.keys.tab}|${e.currentKey}|${enTarjeta(e) ? 1 : 0}|${sirenas(e.alert)}|${e.fuga?.trozos}|${e.letreroAlerta ? 1 : 0}|${e.run.rosca ? `${e.run.rosca.van},${e.run.rosca.calor},${e.run.rosca.corona},${e.run.rosca.fiesta ? 1 : 0}` : ''}|${JSON.stringify(seAvisa(e.contents.get(e.currentKey)))}`; };
export const jugando = (e: GameEngine) => e.state === GameState.PLAYING && !enTarjeta(e);
/** Cuánto lleva el arma: recarga (de 0 a 1), calor o carga. */
export function llenado(e: GameEngine): number {
  const p = e.player, w = p.weapons[p.activeWeapon]; if (!w) return 0;
  if (seCalienta(w.id) && !w.hace?.frio) return seAhoga(w.id) && p.overheat > 0 ? 1 : Math.min(1, p.heat / 100);
  if (w.carga) return Math.min(1, p.charge / w.carga);
  return w.fireRate < 22 ? 1 : Math.max(0, Math.min(1, 1 - p.fireCooldown / w.fireRate)); // las rápidas parpadearían en cada disparo
}
/** De 0 a 1: cuánto se recuperó el objeto activo y el esquive. */
export const recargaActivo = (e: GameEngine) => entre01(1 - e.player.activeItemCooldown / Math.max(1, e.player.activeItemMaxCooldown));
export const recargaEsquive = (e: GameEngine) => entre01(1 - e.player.dashCooldown / Math.max(1, esquivePide(e.player) * getBuild(e.player).dashCooldown));
const entre01 = (n: number) => Math.max(0, Math.min(1, n));
/** Dónde está el vendedor, para poner junto lo que dice. */
export const VENDEDOR = { x: W / 2, y: H * .17 };
