// Lo que se siente al viajar en un vagón de pelea: el túnel, la curva y el frenón. Cada vagón lleva su propio reloj dentro de su
// contenido, así que la pausa y el guardado lo respetan. Lo que toca sale del código del atraco: con el mismo código pasa lo mismo.
import { DOOR_TILE, OBSTACLE_BASE as BASE, OBSTACLES_PER_FLOOR, ROOM_HEIGHT as H, ROOM_WIDTH as W, RoomType, TILE_SIZE as T } from '../game/constants';
import type { MapRoom } from '../game/mapgen';
import { seededRandom } from '../game/random';
import { mueveVariante } from '../game/sala/muebles';
import type { Enemy, GameEngine, RoomContent, Suceso } from '../game/types';
import { obstacleHitbox, rectsOverlap, specialSolidRects } from '../game/worldProps';
import { tieneEscalera } from './mapa';
import { esTren, tramo } from './tren';

export type Que = NonNullable<Suceso['que']>;
/** Cuadros de aviso, de aviso a aviso y lo que dura cada cosa. */
export const AVISO = 90, CADA = 1200;
export const DURA: Record<Que, number> = { tunel: 360, curva: 180, frenon: 28 };
/** En el túnel, más allá de cuatro baldosas ya no te ven. */
export const LEJOS = 4 * T;
export const GOLPE = 8, MAREO = 60;
const RESBALA = 3, ENTRA = 18;

/** Lo que cada tramo tiene suelto. Lo atornillado (asientos, barras, fogones) no se mueve. */
const SUELTOS = [[0, 3, 4, 9, 11, 15, 18, 19], [3, 10, 11, 16, 17], [2, 10, 11, 15, 16], [9, 11, 15]];
const esSuelto = (t: number) => { const k = t - BASE, n = Math.floor(k / OBSTACLES_PER_FLOOR) - 6; return k >= 0 && !!SUELTOS[n]?.includes(k % OBSTACLES_PER_FLOOR); };

const FAVORITO: (Que | null)[] = ['frenon', 'curva', 'tunel', null], TODOS: Que[] = ['tunel', 'curva', 'frenon'];
/** Qué toca en ese vagón la vez que va. Sin muebles sueltos no hay frenón. */
export function sorteo(t: number, semilla: string, sala: string, van: number, hay: boolean): { que: Que; lado: 1 | -1 } {
  const dado = seededRandom(`${semilla}:viaje:${t}:${sala}:${van}`), a = dado(), b = dado(), lado = dado() < .5 ? 1 : -1, suyo = FAVORITO[t];
  let que = suyo ? a < .6 ? suyo : TODOS.filter(q => q !== suyo)[b < .5 ? 0 : 1] : TODOS[Math.floor(a * 3)];
  if (que === 'frenon' && !hay) que = b < .5 ? 'tunel' : 'curva'; return { que, lado };
}

/** Lo que el motor le presta: saber si algo cabe, lastimar, romper y sonar. */
export interface Manos { libre: (x: number, y: number, w: number, h: number) => boolean; golpea: () => void; marea: (q: Enemy) => void; rompe: (x: number, y: number) => void; suena: (que: Que, aviso: boolean) => void; /** Los demás pollitos: también detienen un mueble, aunque el golpe lo cuente su aparato. */ otros?: { x: number; y: number; hp: number }[] }

/** ¿En este vagón pueden pasar cosas? Solo peleando: ni en la entrada, ni en los compartimentos, ni con los jefes. */
const aplica = (e: GameEngine, r: MapRoom, c: RoomContent) => esTren(e.map.floorIndex) && (r.type === RoomType.COMBAT || r.type === RoomType.MINIBOSS) && !r.techo && !r.cleared && c.enemies.some(q => q.hp > 0);
const camina = (q: Enemy) => q.hp > 0 && !q.flying && !q.isBoss && q.spawnAnim <= 0 && q.behavior !== 'turret' && q.behavior !== 'camera' && q.behavior !== 'mobileCam';

/** Un cuadro del viaje. `ajenos`: qué toca y a los guardias los lleva otro aparato; aquí solo se ve y le pasa a tu pollito. */
export function pasoSucesos(e: GameEngine, r: MapRoom, c: RoomContent, m: Manos, ajenos = false) {
  const hay = aplica(e, r, c); let s = c.suceso;
  if (!hay && !(s?.que === 'frenon' && s.dura > 0 && !s.avisa)) { if (s?.que) { s.que = undefined; s.avisa = s.dura = 0; s.sueltos = undefined; } return; }
  if (ajenos && !s?.que) return;
  s ??= c.suceso = { falta: 360 + Math.floor(seededRandom(`${e.run.seed}:reloj:${e.map.floorIndex}:${e.currentKey}`)() * 240), van: 0, avisa: 0, dura: 0, lado: 1 };
  s.falta--;
  if (!s.que) {
    if (s.falta > 0) return;
    const sueltos = planea(r, c), q = sorteo(tramo(e.map.floorIndex), e.run.seed, e.currentKey, s.van++, sueltos.length > 0);
    Object.assign(s, { falta: CADA, avisa: AVISO, dura: DURA[q.que], ...q, sueltos: q.que === 'frenon' ? sueltos : undefined }); m.suena(q.que, true); return;
  }
  if (s.avisa > 0) {
    if (s.que === 'frenon') s.sueltos ??= planea(r, c);
    if (--s.avisa) return;
    if (s.que === 'frenon') { if (!ajenos) s.sueltos = planea(r, c); s.cabe = alcance(r.layout, r); s.dados = []; }
    m.suena(s.que, false); return;
  }
  if (s.que === 'curva') carga(e, c, s, m, ajenos); else if (s.que === 'frenon') resbala(e, r, c, s, m, ajenos);
  if (--s.dura > 0) return;
  if (s.que === 'frenon' && !ajenos) acomoda(r, s, m);
  s.que = undefined; s.sueltos = undefined; s.dados = undefined;
}

/** La curva: a quien va de pie se lo lleva a un lado, a un tercio de tu paso. Los muebles y las paredes lo detienen. */
function carga(e: GameEngine, c: RoomContent, s: Suceso, m: Manos, ajenos: boolean) {
  const p = e.player, d = s.lado * p.speed * 1.1 / 3 * Math.min(1, (DURA.curva - s.dura + 1) / 10, s.dura / 10);
  if (p.hp > 0 && m.libre(p.x, p.y + d, 14, 16)) p.y += d;
  if (!ajenos) for (const q of c.enemies) if (camina(q) && m.libre(q.x, q.y + d, q.size, q.size)) q.y += d;
}

// ---- el frenón
/** Casillas de piso a las que se llega caminando desde una puerta. */
export function alcance(l: number[][], r: MapRoom) {
  const visto = new Set<number>(), cola = r.doors.slice(0, 1).map(d => dentro(DOOR_TILE[d]));
  while (cola.length) { const { x, y } = cola.pop()!, k = y * W + x; if (x < 1 || y < 1 || x > W - 2 || y > H - 2 || l[y][x] !== 0 || visto.has(k)) continue; visto.add(k); cola.push({ x: x + 1, y }, { x: x - 1, y }, { x, y: y + 1 }, { x, y: y - 1 }); }
  return visto.size;
}
/** La baldosa de adentro de una puerta. */
const dentro = (t: { x: number; y: number }) => ({ x: Math.max(1, Math.min(W - 2, t.x)), y: Math.max(1, Math.min(H - 2, t.y)) });
/** Baldosas donde nada puede acabar: junto a las puertas, al pie de la escalera, el centro (ahí va el cofre) y donde ya hay algo que tomar. */
export function apartadas(r: MapRoom, c: RoomContent) {
  const no = new Set<number>([(H - 1) / 2 * W + (W - 1) / 2]), caja = (x: number, y: number, w: number, h: number) => { for (let b = Math.floor(y / T); b * T < y + h; b++) for (let a = Math.floor(x / T); a * T < x + w; a++) no.add(b * W + a); };
  for (const d of r.doors) { const q = dentro(DOOR_TILE[d]); for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) no.add((q.y + y) * W + q.x + x); }
  if (tieneEscalera(r)) for (let x = -1; x < 2; x++) no.add(W + (W - 1) / 2 + x);
  for (const q of specialSolidRects(r.type, c)) caja(q.x, q.y, q.w, q.h); for (const q of c.items) caja(q.x, q.y, 16, 16); if (c.rebanada && c.rebanada.en !== 'mueble') caja(c.rebanada.x - 8, c.rebanada.y - 8, 16, 16); return no;
}
/** Hasta dónde va a resbalar cada mueble suelto, del primero al último, sin tapar ni encerrar nada. */
function planea(r: MapRoom, c: RoomContent): NonNullable<Suceso['sueltos']> {
  const l = r.layout.map(f => [...f]), no = apartadas(r, c), cabe = alcance(l, r), van: NonNullable<Suceso['sueltos']> = [];
  for (let x = W - 2; x > 0; x--) for (let y = 1; y < H - 1; y++) {
    const t = l[y][x]; if (!esSuelto(t)) continue; let n = 0;
    while (n < RESBALA && x + n + 1 < W - 1 && l[y][x + n + 1] === 0 && !no.has(y * W + x + n + 1)) n++;
    for (l[y][x] = 0; n > 0; n--) { l[y][x + n] = t; if (alcance(l, r) >= cabe) break; l[y][x + n] = 0; }
    if (n > 0) van.push({ x, y, meta: n, va: 0, px: 0 }); else l[y][x] = t;
  }
  return van;
}
function resbala(e: GameEngine, r: MapRoom, c: RoomContent, s: Suceso, m: Manos, ajenos: boolean) {
  const t = Math.min(1, (DURA.frenon - s.dura + 1) / (DURA.frenon - 2)), llega = RESBALA * T * (1 - Math.cos(Math.PI * t)) / 2, l = r.layout, dados = s.dados ??= [];
  for (const q of s.sueltos ?? []) {
    const mueble = l[q.y][q.x]; if (mueble < BASE) { q.parado = true; q.px = 0; continue; } // lo rompieron a medio camino
    if (q.parado) { q.px = Math.max(0, q.px - 4); continue; }
    const antes = q.px, va = Math.min(q.meta * T, llega) - q.va * T, caja = obstacleHitbox(mueble - BASE, q.x * T, q.y * T), pega = (x: number, y: number, w: number, h: number) => rectsOverlap(x + 2, y + 2, w - 4, h - 4, { ...caja, x: caja.x + antes, w: caja.w + va - antes });
    if (va > 0 && l[q.y][q.x + 1] !== 0) { q.parado = true; continue; }
    const p = e.player; let topo = false;
    if (p.hp > 0 && pega(p.x, p.y, 14, 16)) { topo = true; if (!dados.includes(-1)) { dados.push(-1); m.golpea(); } }
    for (const g of [...c.enemies]) if (g.hp > 0 && !g.flying && g.spawnAnim <= 0 && pega(g.x, g.y, g.size, g.size)) { topo = true; if (!ajenos && !dados.includes(g.id)) { dados.push(g.id); m.marea(g); } }
    for (const o of m.otros ?? []) if (o.hp > 0 && pega(o.x, o.y, 14, 16)) topo = true;
    if (topo) { q.parado = true; q.px = Math.max(0, antes - 4); continue; }
    q.px = va; if (va < T) continue;
    // Ya llegó a la siguiente baldosa: se lleva su dibujo y los golpes que traía.
    const de = `${q.x},${q.y}`, a = `${q.x + 1},${q.y}`, vida = c.obstacleHp?.[de]; l[q.y][q.x] = 0; l[q.y][q.x + 1] = mueble; mueveVariante(l, q.x, q.y, q.x + 1);
    if (vida !== undefined) { delete c.obstacleHp![de]; c.obstacleHp![a] = vida; } const h = c.rebanada; if (h?.en === 'mueble' && Math.floor(h.x / T) === q.x && Math.floor(h.y / T) === q.y) h.x += T; q.x++; q.va++; q.px = Math.max(0, va - T);
  }
}
/** Al parar: si alguien detuvo un mueble donde estorba el paso, ese mueble se rompe. Nadie se queda encerrado. */
function acomoda(r: MapRoom, s: Suceso, m: Manos) {
  for (const q of s.sueltos ?? []) { if (alcance(r.layout, r) >= (s.cabe ?? 0)) return; if (q.parado && q.va < q.meta && r.layout[q.y][q.x] >= BASE) m.rompe(q.x, q.y); }
}

/** Entre varios, así quedaron los muebles con quien abrió la sala: lo que aquí se haya parado en otro lado se acomoda. */
export function quedaron(r: MapRoom, c: RoomContent, l: number[][]) {
  for (let y = 0; y < l.length; y++) for (let x = 0; x < l[y].length; x++) if (r.layout[y][x] !== l[y][x]) r.layout[y][x] = l[y][x];
  if (c.suceso?.que === 'frenon') { c.suceso.que = undefined; c.suceso.sueltos = c.suceso.dados = undefined; c.suceso.avisa = c.suceso.dura = 0; }
}

// ---- lo que preguntan los demás
/** Cuánto se corre el dibujo de un mueble: tiembla antes de soltarse y luego resbala. */
export function corrido(c: RoomContent, x: number, y: number): number {
  const s = c.suceso; if (s?.que !== 'frenon') return 0; const q = s.sueltos?.find(o => o.x === x && o.y === y); if (!q) return 0;
  return s.avisa > 0 ? Math.floor(s.avisa / 3) % 2 ? 1 : -1 : Math.round(q.px);
}
/** Qué tan oscuro está, de 0 a 1: entra y sale en un tercio de segundo. */
export function oscuridad(c: RoomContent) { const s = c.suceso; return s?.que === 'tunel' && !s.avisa ? Math.max(0, Math.min(1, (DURA.tunel - s.dura) / ENTRA, s.dura / ENTRA)) : 0; }
/** En el túnel, a dónde te busca un guardia que ya no te ve: el último lugar donde te vio. Sin túnel, nulo. */
export function dondeTeVio(c: RoomContent, q: Enemy, x: number, y: number) {
  const s = c.suceso; if (s?.que !== 'tunel' || s.avisa) { if (q.visto) q.visto = undefined; return null; }
  if (q.visto && Math.hypot(x - q.x - q.size / 2, y - q.y - q.size / 2) > LEJOS) return q.visto; q.visto = { x, y }; return null;
}
/** Lo que se avisa en grande arriba: durante el aviso y mientras hace falta saberlo. */
export const seAvisa = (c?: RoomContent) => { const s = c?.suceso; return s?.que && (s.avisa > 0 || s.que === 'curva' || s.dura > DURA[s.que] - 45) ? { que: s.que, lado: s.lado, ya: !s.avisa } : null; };
