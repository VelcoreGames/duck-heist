// La alerta del banco: un número de 0 a 100 que prende una sirena cada 20 puntos. Aquí vive qué la sube,
// qué la baja y qué cambia con cada sirena. El Atraco sin fin usa su presión y no pasa por aquí.
import { CANVAS_HEIGHT, CANVAS_WIDTH, DOOR_TILE, DIR_VECTORS, ROOM_WIDTH, RoomType, TILE_FLOOR, TILE_SIZE, type Dir } from '../game/constants';
import { WEAPONS } from '../game/data';
import { getBuild } from '../game/itemRules';
import type { MapRoom } from '../game/mapgen';
import type { GameEngine, RoomContent } from '../game/types';
import { AJUSTE, recargo, REGLA } from '../sebusca/sebusca';
import { equivale, esTren } from '../tren/tren';

/** Cuánto mueve la alerta cada cosa. Ajustado midiendo atracos: tools/atraco_prueba.cjs atracos. */
export const MOTIVOS = { piso: 18, paloma: 12, camara: 6, escandalo: 1.5, alarma: 3, pleito: 3, caos: 4, camaras: -6, interroga: -10, soborno: -15, limpia: -1, /** El revisor del tren: una sirena completa. */ boleto: 20, /** Abrir la olla de tamales: huele hasta la calle. */ tamales: 10 };
export type Motivo = keyof typeof MOTIVOS;
export const NIVELES: { nombre: string; cambia: string }[] = [
  { nombre: 'Tranquilo', cambia: 'Al entrar a una sala tardan un segundo en darse cuenta.' },
  { nombre: 'Sospechan', cambia: 'Los guardias reaccionan en cuanto entras.' },
  { nombre: 'Te buscan', cambia: 'Hay un guardia más en cada pelea.' },
  { nombre: 'Llegan refuerzos', cambia: 'A media pelea entran dos guardias más por una puerta.' },
  { nombre: 'Unidades especiales', cambia: 'Los refuerzos son antidisturbios, granaderos o perros.' },
  { nombre: 'Banco cerrado', cambia: 'También hay guardias en las salas que ya limpiaste.' },
];
/** Lo que cambia con esas sirenas en este atraco: en Se busca los refuerzos se adelantan. */
export const nivelDeAlerta = (e: GameEngine, n: number) => (n === 1 || n === 2) && desdeRefuerzos(e) <= n ? { ...NIVELES[n], cambia: n === 1 ? 'A media pelea entran dos guardias más por una puerta.' : 'Hay un guardia más en cada pelea y a la mitad llegan otros dos.' } : NIVELES[n];
/** Para la primera vez en cada atraco, debajo del nombre. */
export const EXPLICA = 'Cada sirena trae más guardias y 10 % más migajas. La bajas en la tienda, tirando cámaras o si nadie te toca.';

export const sirenas = (alerta: number) => Math.max(0, Math.min(5, Math.floor(alerta / 20)));
export const conSirenas = (e: GameEngine) => e.gameMode !== 'endless';
export const sirenasDe = (e: GameEngine) => conSirenas(e) ? sirenas(e.alert) : 0;

export function mueveAlerta(e: GameEngine, n: number) {
  if (conSirenas(e)) fijaAlerta(e, e.alert + n * (n > 0 ? getBuild(e.player).alertGrowth : 1));
}
/** La deja en ese número y, si cambió la cuenta de sirenas, saca el letrero. */
export function fijaAlerta(e: GameEngine, n: number) {
  const antes = sirenas(e.alert); e.alert = Math.max(0, Math.min(100, n));
  const nivel = sirenas(e.alert); if (nivel === antes) return;
  const explica = !e.alertaExplicada; e.alertaExplicada = true;
  e.letreroAlerta = { nivel, sube: nivel > antes, explica, timer: explica ? 330 : 170 };
}
export const subeAlerta = (e: GameEngine, m: Motivo) => { if (!e.juntos || e.juntos.alerta(m)) mueveAlerta(e, MOTIVOS[m]); };
export const bajaAlerta = subeAlerta;

/** Un arma escandalosa cuenta una vez por pelea. */
export function ruido(e: GameEngine, r: MapRoom, c: RoomContent, arma: string) {
  if (c.ruidoContado || r.cleared || !c.enemies.length || WEAPONS[arma]?.ruido !== 'escandalosa') return;
  c.ruidoContado = true; subeAlerta(e, 'escandalo');
}
/** Con una sirena caen las de siempre; cada otra suma 10 %. */
/** En el tren hay la mitad de salas y casi las mismas tiendas: cada guardia suelta el doble. */
const MIGAJAS = 2;
export const suerteDeMigajas = (e: GameEngine) => (conSirenas(e) ? .9 + sirenasDe(e) * .1 : 1) * (esTren(e.map.floorIndex) ? MIGAJAS : 1);
export const suerteDeCofre = (e: GameEngine) => sirenasDe(e) * .05;

// ---- El soborno: en la tienda, junto a quien atiende.
export const SOBORNO = { x: CANVAS_WIDTH / 2 + 62, y: CANVAS_HEIGHT * .3 };
export const ALCANCE_SOBORNO = 30;
export const precioSoborno = (e: GameEngine) => Math.ceil((14 + equivale(e.map.floorIndex) * 4) * recargo(e));
/** Con menos de dos sirenas nadie te busca todavía: no hay nada que callar. */
export const aceptaSoborno = (e: GameEngine) => sirenasDe(e) >= 2;
/** Paga por bajar la alerta. Solo una vez por tienda. */
export function sobornar(e: GameEngine, aLaMano = false): boolean {
  const s = e.contents.get(e.currentKey)?.soborno, n = precioSoborno(e); if (!s || s.usado || !aceptaSoborno(e) || e.player.crumbs < n) return false;
  if (!aLaMano && Math.hypot(e.player.x + 7 - s.x, e.player.y + 8 - s.y) >= ALCANCE_SOBORNO) return false;
  e.player.crumbs -= n; s.usado = true; bajaAlerta(e, 'soborno'); return true;
}

// ---- Al entrar a una sala
export const NO_SE_DAN_CUENTA = 60;
const PELEA = new Set([RoomType.COMBAT, RoomType.CHALLENGE]);
export type Pon = (tipo: string, x: number, y: number) => void;
/** Lo que la alerta le hace a la sala en la que acabas de entrar. */
export function alEntrar(e: GameEngine, r: MapRoom, c: RoomContent, primera: boolean, pon: Pon) {
  if (!conSirenas(e)) return;
  if (r.type === RoomType.SHOP) c.soborno ??= { ...SOBORNO, usado: false };
  if (!r.cleared && c.enemies.length && !c.enemies.some(q => q.isBoss)) { c.deInicio ??= c.enemies.length; if (!sirenasDe(e)) c.seDanCuenta = NO_SE_DAN_CUENTA; }
  // Con el banco cerrado queda una pareja de ronda en lo que ya limpiaste. Las puertas siguen abiertas.
  if (r.cleared && !primera && r.type === RoomType.COMBAT && sirenasDe(e) === 5 && !c.ronda && !c.enemies.length) {
    c.ronda = true; for (const t of cerca(e, r, e.player.x > CANVAS_WIDTH / 2 ? { x: 3, y: 5 } : { x: ROOM_WIDTH - 4, y: 5 }, 2)) pon(de(COMUNES, e, t.x), t.x, t.y);
  }
}
const COMUNES = ['policia_pato', 'policia_rapido', 'policia_escopeta'], ESPECIALES = ['policia_antidisturbios', 'policia_granadero', 'ganso_k9'];
/** Elige sin gastar la suerte de la semilla. */
const de = (lista: string[], e: GameEngine, n: number) => lista[(e.frame + n) % lista.length];

/** Las baldosas libres más cercanas a un punto a las que se llega caminando, lejos de encima de ti. */
export function cerca(e: GameEngine, r: MapRoom, a: { x: number; y: number }, n: number) {
  const px = Math.floor((e.player.x + 7) / TILE_SIZE), py = Math.floor((e.player.y + 8) / TILE_SIZE), va = new Set<string>(), libres: { x: number; y: number }[] = [], cola = [[px, py], [px + 1, py], [px - 1, py], [px, py + 1], [px, py - 1]];
  while (cola.length) { const [x, y] = cola.shift()!, k = `${x},${y}`; if (r.layout[y]?.[x] !== TILE_FLOOR || va.has(k)) continue; va.add(k); libres.push({ x, y }); cola.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]); }
  const d = (t: { x: number; y: number }, q: { x: number; y: number }) => Math.hypot(t.x - q.x, t.y - q.y), todos = (e.juntos?.todos ?? [e.player]).map(p => ({ x: Math.floor((p.x + 7) / TILE_SIZE), y: Math.floor((p.y + 8) / TILE_SIZE) })), lejos = libres.filter(t => todos.every(p => d(t, p) >= 3.2));
  return (lejos.length >= n ? lejos : libres).sort((p, q) => d(p, a) - d(q, a)).slice(0, n);
}

// ---- Refuerzos: a media pelea, con aviso, por la puerta que te queda más lejos.
export const AVISO_REFUERZOS = 80;
/** Con cuántas sirenas llegan. */
export const desdeRefuerzos = (e: GameEngine) => e.nivel >= REGLA.refuerzos ? AJUSTE.refuerzos : 3;
export const vienenRefuerzos = (c: RoomContent) => !!c.refuerzos && !c.refuerzos.hechos;
/** Un cuadro de la alerta. `pon` mete un guardia en una baldosa; `anuncia` suena y avisa. */
export function pasoAlerta(e: GameEngine, r: MapRoom, c: RoomContent, pon: Pon, anuncia: () => void) {
  if (e.letreroAlerta && --e.letreroAlerta.timer <= 0) e.letreroAlerta = null;
  if ((c.seDanCuenta ?? 0) > 0) c.seDanCuenta!--;
  if (e.juntos?.espejo) { if (c.refuerzos && !c.refuerzos.hechos && --c.refuerzos.en <= 0) c.refuerzos.hechos = true; return; }
  if (!conSirenas(e) || r.cleared || !PELEA.has(r.type)) return;
  if (!c.refuerzos) {
    if (sirenasDe(e) < desdeRefuerzos(e) || !c.deInicio || !c.enemies.length || c.enemies.length > c.deInicio / 2) return;
    const lejos = (d: Dir) => Math.hypot(DOOR_TILE[d].x * TILE_SIZE - e.player.x, DOOR_TILE[d].y * TILE_SIZE - e.player.y);
    c.refuerzos = { en: AVISO_REFUERZOS, puerta: [...r.doors].filter(d => e.map.rooms.get(vecina(r, d))?.revealed !== false).sort((a, b) => lejos(b) - lejos(a))[0] ?? null, hechos: false }; anuncia(); return;
  }
  if (c.refuerzos.hechos || --c.refuerzos.en > 0) return;
  c.refuerzos.hechos = true; const t = c.refuerzos.puerta ? DOOR_TILE[c.refuerzos.puerta] : { x: ROOM_WIDTH >> 1, y: 5 }, lista = sirenasDe(e) >= 4 ? ESPECIALES : COMUNES;
  cerca(e, r, t, 2).forEach((q, i) => pon(de(lista, e, i), q.x, q.y));
}
const vecina = (r: MapRoom, d: Dir) => `${r.gx + DIR_VECTORS[d].x},${r.gy + DIR_VECTORS[d].y}`;
