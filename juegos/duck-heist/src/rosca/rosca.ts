// La Rosca de Reyes: ocho rebanadas escondidas en los muebles del atraco. Lo que lleva cada atraco va en `run.rosca` y lo de cada sala en su
// contenido, así que se guarda y se manda con lo demás. Sin `run.rosca` nada de esto existe: Diario, Sin fin y los guardados de antes.
// El sorteo tira su propio dado con el código del atraco: el de las salas, los guardias y los premios no se entera.
import { DOOR_TILE, OBSTACLE_BASE as BASE, OBSTACLES_PER_FLOOR as POR, ROOM_HEIGHT as H, ROOM_WIDTH as W, RoomType, TILE_SIZE as T } from '../game/constants';
import type { GameMap, MapRoom } from '../game/mapgen';
import { seededRandom } from '../game/random';
import type { DifficultyMode, GameEngine, RoomContent } from '../game/types';
import { obstacleMaxHp } from '../game/worldProps';
import { subeAlerta } from '../atraco/alerta';
import { apartadas } from '../tren/sucesos';
import { esTren, NIVEL_TECHO, type Lugar } from '../tren/tren';
import { apuntaRebanada, ROPA } from './charola';

export const REBANADAS = 8;
/** Cuántas por piso del banco. En el tren son dos por tramo. */
const POR_PISO = [2, 2, 1, 1, 1, 1], POR_TRAMO = 2;
/** Lo que da una rebanada cuando ya estás completo. */
export const MIGAJAS = 10;
/** Desde qué tan lejos la sacas del mueble y desde qué tan lejos la levantas del piso. */
export const ALCANCE_MUEBLE = 38, ALCANCE_PISO = 17;
/** Cuadros que tarda en caer del mueble. */
export const CAE = 20;
/** Peleas ganadas para que hierva la olla, y desde qué tan lejos se abre y se toma un tamal. */
export const HIERVE = 4, ALCANCE_OLLA = 36, ALCANCE_TAMAL = 24;
/** Cuadros que tardan los tamales en salir, y lo que dura el anuncio del muñequito. Jugando a solas, el primer segundo todo espera. */
export const SALEN = 40, FIESTA = 240, PAUSA = 60;
/** Lo que pega de más quien se comió el rojo, hasta ganar su siguiente pelea. */
export const PICA = 1.25;
/** Con la corona puesta los guardias te buscan más: entre tiro y tiro esperan esta parte de lo de siempre, y un poco más por cada amigo, que entre varios
 *  la rosca toca a menos. Es lo que cobra la corona; se midió con `tools/tren_prueba.cjs rosca`. */
export const TIRAN: Record<DifficultyMode, number> = { easy: .54, normal: .65, hard: .57, mad: .45 }, POR_AMIGO = .05;
export const TAMALES = [{ nombre: 'Tamal verde', texto: 'Te devuelve un corazón.' }, { nombre: 'Tamal rojo', texto: 'Tus tiros pegan 25 % más en la próxima pelea.' }, { nombre: 'Tamal de dulce', texto: 'Un escudo que aguanta un golpe.' }];

export interface Rosca {
  /** Rebanadas que han salido en este atraco, de ocho. */ van: number;
  /** A quién le salió el muñequito: su lugar en la sala, cero a solas. Nulo mientras no sale. */ corona: number | null;
  /** Con amigos, si se fue quien lo traía: dónde quedó tirado. */ suelto?: { x: number; y: number } | null;
  /** Peleas ganadas con la olla en la lumbre, hasta cuatro. */ calor: number;
  /** Ollas que ya se abrieron. */ ollas: number; /** Piso o tramo donde se abrió la última: hay una por piso. */ hecha?: number;
  /** Cuadros que le quedan al anuncio de que salió el muñequito. */ fiesta?: number;
  /** En este atraco completaste la charola de la guarida. Es solo tuyo: no viaja con amigos. */ completa?: boolean; /** Se completó con la del muñequito: se dice cuando acabe su anuncio. */ espera?: boolean;
}
/** La olla de tamales. `(x, y)` es la baldosa donde está; `tres`, a cuánto de ella cae cada tamal. */
export interface Olla {
  x: number; y: number; tres: [number, number][];
  /** Cuadros desde que se abrió. */ abre?: number;
  /** Cuál escogiste: 0 verde, 1 rojo, 2 de dulce. */ tomado?: number; /** Cuadros desde que lo escogiste. */ fue?: number;
}
/** La rebanada de una sala. `(x, y)` es el centro de su mueble o el punto del piso donde quedó. */
export interface Rebanada {
  x: number; y: number;
  /** `mueble`: sigue escondida. `espera`: la sala no tenía dónde y sale al ganar la pelea. `piso`: ya se puede levantar. */
  en: 'mueble' | 'espera' | 'piso';
  /** Cuadros que lleva en el piso. */ cae?: number;
}
export const nuevaRosca = (): Rosca => ({ van: 0, corona: null, calor: 0, ollas: 0 });

const cuantas = (piso: number) => esTren(piso) ? POR_TRAMO : POR_PISO[piso] ?? 0;
const sirve = (r: MapRoom) => r.type === RoomType.COMBAT && !r.preso && r.piso === undefined;
/** La sucursal es muy corta para juntar una rosca: ahí no se reparte. */
export const llevaRosca = (l: Lugar) => l !== 'sucursal';
/** Las salas de ese piso que esconden una rebanada. Mismo código, mismas salas, en cualquier pantalla. */
export function salasConRosca(m: GameMap, codigo: string): string[] {
  const dado = seededRandom(`${codigo}:rosca:${m.floorIndex}`), hay = [...m.rooms].filter(([, r]) => sirve(r)).map(([k]) => k).sort(), van: string[] = [];
  while (van.length < cuantas(m.floorIndex) && hay.length) van.push(hay.splice(Math.floor(dado() * hay.length), 1)[0]);
  return van;
}

const piso = (l: number[][], x: number, y: number) => x > 0 && y > 0 && x < W - 1 && y < H - 1 && l[y]?.[x] === 0;
/** Las casillas de piso a las que se llega caminando desde una puerta. */
export function seLlega(r: MapRoom): Set<number> {
  const va = new Set<number>(), cola = r.doors.slice(0, 1).map(d => [Math.max(1, Math.min(W - 2, DOOR_TILE[d].x)), Math.max(1, Math.min(H - 2, DOOR_TILE[d].y))]);
  while (cola.length) { const [x, y] = cola.pop()!, k = y * W + x; if (!piso(r.layout, x, y) || va.has(k)) continue; va.add(k); cola.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]); }
  return va;
}
const centro = (q: number) => q * T + T / 2;
/** El punto de piso libre más cercano, de los que se alcanzan. */
export function libreCerca(r: MapRoom, x: number, y: number) {
  const l = [...seLlega(r)].map(k => ({ x: centro(k % W), y: centro(Math.floor(k / W)) })).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
  return l[0] ?? { x, y };
}
const muebleEn = (r: MapRoom, q: { x: number; y: number }) => (r.layout[Math.floor(q.y / T)]?.[Math.floor(q.x / T)] ?? 0) >= BASE;
/** Las chimeneas del techo cubren del puente: no se le pide a nadie romperlas. */
const CHIMENEA = NIVEL_TECHO * POR + 5, DURO = 30;

/** Al armar una sala: si le toca rebanada, la esconde en un mueble que se rompa y al que se pueda llegar. */
export function escondeRebanada(e: GameEngine, k: string, r: MapRoom, c: RoomContent) {
  if (!e.run.rosca || !sirve(r) || !salasConRosca(e.map, e.run.seed).includes(k)) return;
  const dado = seededRandom(`${e.run.seed}:rosca:${e.map.floorIndex}:${k}`), llega = seLlega(r), hay: { x: number; y: number; vida: number }[] = [];
  r.layout.forEach((f, y) => f.forEach((t, x) => { if (t >= BASE && t - BASE !== CHIMENEA && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => llega.has((y + b) * W + x + a))) hay.push({ x: centro(x), y: centro(y), vida: obstacleMaxHp(t - BASE) }); }));
  const faciles = hay.filter(q => q.vida <= DURO), l = faciles.length ? faciles : hay, q = l[Math.floor(dado() * l.length)];
  c.rebanada = q ? { x: q.x, y: q.y, en: 'mueble' } : { x: centro(W >> 1), y: centro(H >> 1), en: 'espera' };
}
/** ¿Esa sala se quedó con su rebanada sin sacar? */
export const quedaRebanada = (e: GameEngine, k: string) => !!e.map.rooms.get(k)?.visited && !!e.contents.get(k)?.rebanada;

/** Lo que el motor le presta. `usa`: apretaron Usar y ya se gastó. */
export interface ManosRosca { usa: () => boolean; cura: (n: number) => void; suena: (que: 'sale' | 'come' | 'muneco' | 'lista' | 'abre' | 'no') => void; chispas: (x: number, y: number, color: string, n: number) => void; /** Deja escrito el avance, para que cerrar el juego no repita la rebanada. */ guarda: () => void }
/** Un cuadro de la rosca en la sala donde estás. */
export function pasoRosca(e: GameEngine, r: MapRoom, c: RoomContent, m: ManosRosca) {
  const s = e.run.rosca; if (!s) return; if (s.fiesta && !--s.fiesta && s.espera) diceCompleta(e); pasoOlla(e, r, c, m);
  const p = e.player, x = p.x + 7, y = p.y + 8, q = c.rebanada, z = s.suelto; if (z && p.hp > 0 && Math.hypot(x - z.x, y - z.y) < ALCANCE_PISO) e.juntos?.rosca('muneco'); if (!q) return;
  const toma = () => { if (e.juntos) e.juntos.rosca('come'); else seComio(e, c, m, 0, true, trae(e)); };
  if (q.en === 'mueble' && !muebleEn(r, q) || q.en === 'espera' && r.cleared) {
    // Rompieron su mueble, o se ganó la pelea en una sala sin muebles.
    Object.assign(q, seLlega(r).has(Math.floor(q.y / T) * W + Math.floor(q.x / T)) ? {} : libreCerca(r, q.x, q.y), { en: 'piso', cae: 0 }); m.suena('sale'); m.chispas(q.x, q.y, '#fff6e2', 10);
  }
  if (q.en === 'piso') { q.cae = Math.min(999, (q.cae ?? 0) + 1); if (p.hp > 0 && q.cae > CAE && Math.hypot(x - q.x, y - q.y) < ALCANCE_PISO) toma(); }
  else if (q.en === 'mueble' && r.cleared && p.hp > 0 && Math.hypot(x - q.x, y - q.y) < ALCANCE_MUEBLE && m.usa()) toma();
}
/** En cuál de las primeras cuatro rebanadas viene. Lo decide el código del atraco. */
export const cualTrae = (codigo: string) => 1 + Math.floor(seededRandom(`${codigo}:muneco`)() * 4);
/** ¿La que sigue trae al muñequito? */
export const trae = (e: GameEngine) => { const s = e.run.rosca!; return s.corona === null && !s.suelto && s.van + 1 >= cualTrae(e.run.seed); };
/** ¿Ya se puede tomar? En el piso, o con la sala limpia. */
export const seAlcanza = (r: MapRoom, q: Rebanada) => q.en === 'piso' || r.cleared || q.en === 'mueble' && !muebleEn(r, q);
/** Alguien se comió la de esta sala: `lugar` es quién, `tuya` si fuiste tú y `sale` si traía al muñequito. Un corazón, o migajas si ya estaba completo. */
export function seComio(e: GameEngine, c: RoomContent, m: ManosRosca, lugar: number, tuya: boolean, sale: boolean) {
  const s = e.run.rosca, q = c.rebanada; if (!s || !q) return; const p = e.player, lleno = p.hp >= p.maxHp; delete c.rebanada; s.van++; m.chispas(q.x, q.y - 6, '#ffd58a', 12);
  if (tuya) { if (lleno) { p.crumbs += MIGAJAS; e.stats.breadStolen += MIGAJAS; } else m.cura(1); m.suena('come'); }
  e.toast = `REBANADA ${s.van}${!tuya ? ` · DE ${e.juntos?.nombreDe(lugar) ?? ''}` : lleno ? ' · LLENO' : ''}`; e.toastTimer = 120;
  // La charola de la guarida es de todos los que estaban, coma quien coma.
  if (apuntaRebanada(e)) { s.completa = true; if (!e.unlockedSkins.includes(ROPA)) e.unlockedSkins.push(ROPA); if (sale) s.espera = true; else { diceCompleta(e); m.suena('muneco'); } }
  if (sale) corona(e, m, lugar, tuya); m.guarda();
}
const diceCompleta = (e: GameEngine) => { delete e.run.rosca!.espera; e.toast = 'ROSCA COMPLETA'; e.toastTimer = 260; };
/** Le salió el muñequito: corona, un corazón más, completo, y de aquí en adelante le tocan los tamales. */
export function corona(e: GameEngine, m: ManosRosca, lugar: number, tuya: boolean) {
  const s = e.run.rosca!, p = e.player; s.corona = lugar; s.suelto = null; s.fiesta = FIESTA; e.toastTimer = 0; if (tuya) { p.corona = true; p.maxHp++; p.hp = p.maxHp; } m.suena('muneco');
}
/** Entre tiro y tiro, cuánto esperan los guardias de lo de siempre. */
export const entreTiros = (e: GameEngine, cuantos = 1) => (e.run.rosca?.corona ?? null) === null ? 1 : TIRAN[e.difficulty] + POR_AMIGO * (cuantos - 1);
/** En este piso ya se abrió una: la que sigue se pone a calentar en el otro. */
export const yaHubo = (e: GameEngine) => e.run.rosca?.hecha === e.map.floorIndex;
/** Se ganó una pelea: la olla se calienta y al rojo se le acaba lo picante. */
export function ganaPelea(e: GameEngine) { const s = e.run.rosca; if (!s) return; e.player.picante = undefined; if (e.juntos?.espejo || s.corona === null || s.calor >= HIERVE || yaHubo(e)) return; s.calor++; e.juntos?.rosca('calor'); }

const PASA = new Set([RoomType.START, RoomType.COMBAT, RoomType.CHALLENGE, RoomType.MINIBOSS, RoomType.SUBBOSS]);
/** La olla sale en salas limpias de paso: ni en las especiales, ni con el jefe, ni en la celda, ni escapando. */
const cabeAqui = (e: GameEngine, r: MapRoom, c: RoomContent) => r.cleared && PASA.has(r.type) && !r.preso && r.piso === undefined && !e.fuga && !c.enemies.length && (c.clearAge ?? 99) > 50;
/** Cerca del centro, con lugar para tres tamales, sin tapar puertas, cofres, premios ni escaleras. */
export function lugarOlla(r: MapRoom, c: RoomContent): Olla {
  const no = apartadas(r, c), va = [...seLlega(r)].filter(k => !no.has(k)), libre = new Set(va), cx = (W - 1) / 2, cy = (H - 1) / 2; let mejor: Olla | null = null, pena = 1e9;
  for (const k of va) {
    const x = k % W, y = Math.floor(k / W), tres = [[-1, 1], [0, 1], [1, 1], [-1, 0], [1, 0], [0, -1], [-1, -1], [1, -1]].filter(([a, b]) => libre.has((y + b) * W + x + a)).slice(0, 3); if (tres.length < 3) continue;
    const n = Math.hypot(x - cx, y - cy) + tres.filter(([, b]) => b < 1).length * 1.5 + [-1, 1].filter(a => !libre.has(y * W + x + a)).length; if (n < pena) { pena = n; mejor = { x: centro(x), y: centro(y), tres: tres.map(([a, b]) => [a * T, b * T]) }; }
  }
  return mejor ?? { ...libreCerca(r, centro(W >> 1), centro(H >> 1)), tres: [[-20, 20], [0, 26], [20, 20]] };
}
function pasoOlla(e: GameEngine, r: MapRoom, c: RoomContent, m: ManosRosca) {
  const s = e.run.rosca!, p = e.player, x = p.x + 7, y = p.y + 8, o = c.olla;
  if (!o) {
    if (e.juntos?.espejo || s.corona === null && !s.suelto || s.calor < HIERVE || !cabeAqui(e, r, c)) return;
    poneOlla(e, c, m, lugarOlla(r, c)); e.juntos?.rosca('olla'); return;
  }
  if (o.abre === undefined) { if (p.corona && p.hp > 0 && Math.hypot(x - o.x, y - o.y) < ALCANCE_OLLA && m.usa()) { if (e.juntos) e.juntos.rosca('abre'); else abreOlla(e, c, m, true); } return; }
  o.abre = Math.min(999, o.abre + 1); if (o.tomado !== undefined) { o.fue = Math.min(99, (o.fue ?? 0) + 1); return; }
  const k = cercaTamal(e, o); if (k >= 0 && p.hp > 0 && m.usa()) comeTamal(e, o, k, m);
}
/** Ya hirvió. Si quedó cerrada en otra sala, es la misma: te la encuentras aquí. */
export function poneOlla(e: GameEngine, c: RoomContent, m: ManosRosca, l: Olla) {
  soloEsta(e, c); c.olla = l; e.toast = e.player.corona ? 'OLLA LISTA' : 'OLLA LISTA · DE OTRO'; e.toastTimer = 170; m.suena('lista'); m.chispas(l.x, l.y - 10, '#fff7ea', 12);
}
const soloEsta = (e: GameEngine, c: RoomContent) => { for (const q of e.contents.values()) if (q !== c && q.olla && q.olla.abre === undefined) delete q.olla; };
/** `sube`: abrirla hace ruido una sola vez, aunque la vean varios. */
export function abreOlla(e: GameEngine, c: RoomContent, m: ManosRosca, sube: boolean) {
  const s = e.run.rosca!, o = c.olla; if (!o || o.abre !== undefined) return; o.abre = 0; s.calor = 0; s.ollas++; s.hecha = e.map.floorIndex; m.suena('abre'); m.chispas(o.x, o.y - 18, '#fff7ea', 16); if (sube) subeAlerta(e, 'tamales');
}
/** El tamal que tienes a la mano, o -1. */
export function cercaTamal(e: GameEngine, o: Olla): number {
  if (o.abre === undefined || o.abre < SALEN || o.tomado !== undefined) return -1; const x = e.player.x + 7 - o.x, y = e.player.y + 8 - o.y;
  return o.tres.map(([a, b], k) => ({ k, d: Math.hypot(x - a, y - b) })).filter(q => q.d < ALCANCE_TAMAL).sort((a, b) => a.d - b.d)[0]?.k ?? -1;
}
/** Con la vida completa el verde no sirve: se dice y no se gasta. */
export const sirveTamal = (e: GameEngine, k: number) => k !== 0 || e.player.hp < e.player.maxHp;
function comeTamal(e: GameEngine, o: Olla, k: number, m: ManosRosca) {
  const p = e.player; if (!sirveTamal(e, k)) { e.toast = 'VIDA COMPLETA'; e.toastTimer = 60; m.suena('no'); return; }
  if (k === 0) m.cura(1); else if (k === 1) p.picante = true; else p.shield++;
  o.tomado = k; o.fue = 0; e.toast = `TAMAL ${k}`; e.toastTimer = 150; m.suena('come'); m.chispas(o.x + o.tres[k][0], o.y + o.tres[k][1], ['#a9e08a', '#ff8c97', '#ffd3e2'][k], 12);
}
/** Lo que multiplica tus tiros. */
export const fuerzaTuya = (p: GameEngine['player']) => p.damageMultiplier * (p.picante ? PICA : 1);

// ---- con amigos: lo que viaja
/** Rebanadas, quién trae la corona (-1, nadie), lo caliente de la olla, cuántas se han abierto, dónde está tirado el muñequito y en qué piso se abrió la última. */
export type FotoRosca = [number, number, number, number, ([number, number] | 0)?, number?];
/** Lo de la rosca en una sala, para quien va entrando. */
export interface RoscaDeSala { s: FotoRosca; q?: Rebanada; o?: Olla }
export const deRosca = (s: Rosca): FotoRosca => [s.van, s.corona ?? -1, s.calor, s.ollas, s.suelto ? [s.suelto.x, s.suelto.y] : 0, s.hecha ?? -1];
/** Queda como lo cuenta quien abrió. Si la corona ya no es tuya, o ya lo es, tu pollito se entera. */
export function ponRosca(e: GameEngine, f: FotoRosca, lugar: number) {
  const s = e.run.rosca, p = e.player; if (!s) return; [s.van, , s.calor, s.ollas] = f; s.corona = f[1] < 0 ? null : f[1]; s.suelto = f[4] ? { x: f[4][0], y: f[4][1] } : null; s.hecha = (f[5] ?? -1) < 0 ? undefined : f[5];
  const mia = s.corona === lugar; if (mia === !!p.corona) return; p.corona = mia || undefined; p.maxHp += mia ? 1 : -1; p.hp = Math.min(p.hp, p.maxHp);
}
export const deRoscaSala = (e: GameEngine, c: RoomContent): RoscaDeSala | undefined => e.run.rosca && { s: deRosca(e.run.rosca), q: c.rebanada, o: c.olla && { x: c.olla.x, y: c.olla.y, tres: c.olla.tres, abre: c.olla.abre === undefined ? undefined : 1 } };
export function ponRoscaSala(e: GameEngine, c: RoomContent, d: RoscaDeSala | undefined, lugar: number) {
  if (!d || !e.run.rosca) { delete c.rebanada; delete c.olla; return; } const mia = c.olla; c.rebanada = d.q && { ...d.q }; if (!c.rebanada) delete c.rebanada;
  // Los tamales son de cada quien: si aquí ya te comiste el tuyo, así se queda.
  if (d.o) { c.olla = { ...d.o, abre: d.o.abre === undefined ? undefined : mia?.abre ?? 99, tomado: mia?.tomado, fue: mia?.fue }; soloEsta(e, c); } else delete c.olla;
  ponRosca(e, d.s, lugar);
}
/** Se fue quien traía la corona: el muñequito queda en el piso, cerca de donde estaba. */
export function sueltaMuneco(e: GameEngine, r: MapRoom, x = centro(W >> 1), y = centro(H >> 1)) { const s = e.run.rosca!; s.corona = null; s.suelto = libreCerca(r, x, y); }
