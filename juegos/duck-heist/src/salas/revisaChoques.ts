// Revisión de los choques: todo lo que está en el piso detiene al pollito donde se ve, se alcanza por cualquier lado y nunca cierra el paso.
import { ALCANCE_SOBORNO } from '../atraco/alerta';
import { apunta, corre, mias, motorDe, type Prueba } from '../atraco/pruebas';
import { CANVAS_HEIGHT, CANVAS_WIDTH, DOOR_TILE, FLOOR_PROP_NAMES, GameState, OBSTACLE_BASE as BASE, RoomType, TILE_SIZE as T } from '../game/constants';
import { boxBlocked, currentRoomOf, enterRoom, getContentOf, type GameEngine } from '../game/engine';
import { generateMap, type MapRoom } from '../game/mapgen';
import { mueble, variantes } from '../game/sala/muebles';
import { ALCANCE_EVENTO, ALCANCE_PUESTO, PEDESTAL_INTERACT_RADIUS, pedestalInteractPoint, puntoEvento, puntoPuesto, specialSolidRects, type ObstacleRect } from '../game/worldProps';
import { ALCANCE_OLLA } from '../rosca/rosca';
import { ALCANCE_MESA, puntoMesa } from '../taller/taller';
import { ponTecho } from '../tren/techo';

const TODOS = Array.from({ length: 220 }, (_, k) => k).filter(k => variantes(Math.floor(k / 20), k % 20) > 0), LADOS: [string, number, number][] = [['arriba', 0, 1], ['abajo', 0, -1], ['la izquierda', 1, 0], ['la derecha', -1, 0]];
const nombre = (k: number) => k < 120 ? `${FLOOR_PROP_NAMES[Math.floor(k / 20)][k % 20]} (piso ${Math.floor(k / 20) + 1})` : `mueble ${'0123456789ABCDEFGHIJ'[k % 20]} (tramo ${Math.floor(k / 20) - 5})`;
/** Camina hacia algo hasta topar y dice dónde queda. */
function topa(r: MapRoom, q: ObstacleRect, dx: number, dy: number) {
  let x = q.x + q.w / 2 - 7 - dx * (q.w / 2 + 20), y = q.y + q.h / 2 - 8 - dy * (q.h / 2 + 20);
  for (let i = 0; i < 90 && !boxBlocked(r, x + dx * .5, y + dy * .5, 14, 16); i++) { x += dx * .5; y += dy * .5; } return { x, y };
}
/** Lo que se ve de un mueble, sin lo que sobresale delgadito. */
const visto = new Map<string, ObstacleRect>();
function dibujo(k: number, v: number): ObstacleRect {
  const clave = `${k}:${v}`, ya = visto.get(clave); if (ya) return ya; const d = mueble(Math.floor(k / 20), k % 20, v)!.getContext('2d')!.getImageData(0, 0, 32, 32).data, lleno = (x: number, y: number) => d[(y * 32 + x) * 4 + 3] > 200;
  const largo = (f: (i: number) => boolean) => { let a = -1, z = -1; for (let i = 0; i < 32; i++) if (f(i)) { if (a < 0) a = i; z = i; } return a < 0 ? 0 : z - a + 1; }, N = [...Array(32).keys()], filas = N.map(y => largo(x => lleno(x, y))), cols = N.map(x => largo(y => lleno(x, y)));
  const orilla = (l: number[]) => { const m = Math.max(...l) * .45, a = l.findIndex(n => n >= m); return [a, 32 - [...l].reverse().findIndex(n => n >= m) - a]; }, [x, w] = orilla(cols), [y, h] = orilla(filas), q = { x, y, w, h }; visto.set(clave, q); return q;
}
/** Las casillas de 8 píxeles a las que llega el pollito desde un punto. */
function camina(r: MapRoom, x0: number, y0: number) {
  const P = 8, W = Math.ceil(CANVAS_WIDTH / P), va = new Map<number, [number, number]>(), pila: [number, number][] = [[Math.round(x0 / P), Math.round(y0 / P)]];
  while (pila.length) { const [a, b] = pila.pop()!, c = b * W + a; if (va.has(c) || a < 0 || b < 0 || a >= W || b * P >= CANVAS_HEIGHT || boxBlocked(r, a * P, b * P, 14, 16)) continue; va.set(c, [a * P, b * P]); pila.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]); }
  return [...va.values()];
}
const entrada = (r: MapRoom) => { const t = DOOR_TILE[r.doors[0]]; return { x: Math.max(T * 1.5, Math.min(CANVAS_WIDTH - T * 2, t.x * T + 9)), y: Math.max(T * 1.5, Math.min(CANVAS_HEIGHT - T * 2, t.y * T + 8)) }; };
/** Entra a la primera sala que cumpla, en el piso que se pida. */
function sala(piso: number, cual: (r: MapRoom) => boolean): GameEngine | null {
  for (let i = 0; i < 30; i++) { const e = motorDe('quack_blaster', [], 'CHOQUE' + i); e.map = generateMap(piso, 'CHOQUE' + i); if (piso >= 10) e.run.lugar = 'tren'; e.contents = new Map(); const f = [...e.map.rooms].find(([, r]) => cual(r)); if (!f) continue; f[1].revealed = true; enterRoom(e, f[0], null); e.state = GameState.PLAYING; e.floorIntroTimer = 0; return e; }
  return null;
}

export function revisaChoques(prueba: Prueba) {
  prueba('choques, cada mueble detiene al pollito donde se ve, por los cuatro lados', () => {
    const mal: string[] = [], e = motorDe(), r = currentRoomOf(e), tx = 9, ty = 5;
    for (const k of TODOS) { r.layout[ty][tx] = BASE + k; for (let v = 0; v < variantes(Math.floor(k / 20), k % 20); v++) {
      const d = dibujo(k, v), q = { x: tx * T + d.x, y: ty * T + d.y, w: d.w, h: d.h };
      // Del pollito se ven 16 de ancho y de la cabeza a los pies 19. Cuánto se mete en el mueble: los pies hasta 7 al pasar detrás; por lo demás, casi nada.
      for (const [lado, dx, dy] of LADOS) { const p = topa(r, q, dx, dy), mete = dy > 0 ? p.y + 18.3 - q.y : dy < 0 ? q.y + q.h - p.y + 1 : dx > 0 ? p.x + 15 - q.x : q.x + q.w - p.x + 1; if (mete > (dy > 0 ? 7.5 : 5.5) || mete < -2.5) mal.push(`${nombre(k)} por ${lado}: ${mete.toFixed(1)}`); }
    } } r.layout[ty][tx] = 0; return mal;
  });
  prueba('choques, pegado a un mueble los tiros salen hacia donde está libre', () => {
    const mal: string[] = [], e = motorDe(), r = currentRoomOf(e), tx = 9, ty = 5;
    for (const k of TODOS) for (const [lado, dx, dy] of LADOS) {
      r.layout[ty][tx] = BASE + k; const d = dibujo(k, 0), p = topa(r, { x: tx * T + d.x, y: ty * T + d.y, w: d.w, h: d.h }, dx, dy); if (dx) p.y = ty * T + 10;
      for (const [ax, ay] of [[dy, dx], [-dy, -dx], [-dx, -dy]]) { e.projectiles.length = 0; Object.assign(e.player, { x: p.x, y: p.y, vx: 0, vy: 0, fireCooldown: 0 }); apunta(e, p.x + 7 + ax * 90, p.y + 8 + ay * 90); corre(e, 1); apunta(e, 0, 0, false); const q = mias(e)[0]; corre(e, 5); if (!q || !mias(e).includes(q)) mal.push(`${nombre(k)} desde ${lado}`); }
    } return mal;
  });
  prueba('choques, desde cualquier puerta se llega a las demás y a cada rincón con premio', () => {
    const mal: string[] = [], vistas = new Set<string>();
    for (let s = 1; s <= 16; s++) for (const f of [0, 1, 2, 3, 4, 5, 10, 11, 12, 13]) {
      const m = generateMap(f, String(s * 7919)); if (f >= 10) for (const k of ['3,0', '6,0']) ponTecho(m, k, 'CHOQUES');
      for (const r of m.rooms.values()) {
        const clave = r.layout.flat().join(); if (vistas.has(clave) || !r.doors.length) continue; vistas.add(clave); const abierta = { ...r, cleared: true } as MapRoom, va = camina(abierta, entrada(r).x, entrada(r).y);
        for (const d of r.doors) { const t = DOOR_TILE[d], x = t.x * T + 9, y = t.y * T + 8; if (!va.some(([a, b]) => Math.hypot(a - x, b - y) < 46)) mal.push(`${r.template ?? r.type} piso ${f}: no llega a la puerta ${d}`); }
        let libres = 0, sin = 0; for (let y = 1; y < r.layout.length - 1; y++) for (let x = 1; x < r.layout[0].length - 1; x++) if (!r.layout[y][x]) { libres++; if (!va.some(([a, b]) => Math.hypot(a - x * T - 9, b - y * T - 8) < 15)) sin++; }
        if (sin > libres * .03) mal.push(`${r.template ?? r.type} piso ${f}: ${sin} de ${libres} casillas encerradas`);
      }
    } return vistas.size < 150 ? [`solo ${vistas.size} salas`] : mal;
  });
  prueba('choques, lo que se compra, se abre o se escoge se alcanza por los cuatro lados y nada queda encima', () => {
    const mal: string[] = [];
    for (const piso of [0, 2, 5, 11]) for (const [n, cual] of [['entrada', r => r.type === RoomType.START], ['camioneta', r => r.type === RoomType.GUN_VAN], ['tienda', r => r.type === RoomType.SHOP], ['café', r => r.template === 'cafe'], ['suceso', r => r.type === RoomType.EVENT && r.template !== 'cafe'], ['objeto', r => r.type === RoomType.ITEM], ['elección', r => r.type === RoomType.CHOICE], ['tesoro', r => r.type === RoomType.TREASURE], ['secreta', r => r.type === RoomType.SECRET]] as [string, (r: MapRoom) => boolean][]) {
      const e = sala(piso, cual); if (!e) { if (piso < 6) mal.push(`no hubo ${n} en el piso ${piso + 1}`); continue; } const r = currentRoomOf(e), c = getContentOf(e), fijos = specialSolidRects(r.type, c);
      if (!c.olla && n === 'suceso') { c.olla = { x: 5 * T, y: 7 * T, tres: [] }; fijos.push(...specialSolidRects(r.type, c).filter(q => q.kind === 'olla')); }
      for (const q of fijos) { r.layout.forEach((l, y) => l.forEach((t, x) => { if (t >= BASE && x * T < q.x + q.w && x * T + T > q.x && y * T < q.y + q.h && y * T + T > q.y) mal.push(`${n}: un mueble encima de ${q.kind}`); })); }
      const puntos: [string, { x: number; y: number }, number, ObstacleRect | undefined][] = [
        ...(c.shopItems ?? []).map(s => ['la mesita', puntoPuesto(s), ALCANCE_PUESTO, fijos.find(q => q.kind === 'shop_stand' && Math.abs(q.x + q.w / 2 - s.x) < 1)] as [string, { x: number; y: number }, number, ObstacleRect | undefined]),
        ...[c.pedestal, ...(c.choices ?? [])].filter(x => !!x).map(s => ['el pedestal', pedestalInteractPoint(s!), PEDESTAL_INTERACT_RADIUS, fijos.find(q => (q.kind === 'pedestal' || q.kind === 'choice') && Math.abs(q.x - s!.x - 1) < 1 && Math.abs(q.y - s!.y - 15) < 1)] as [string, { x: number; y: number }, number, ObstacleRect | undefined]),
        ...(c.event ? [['la mesa', puntoEvento(c.event), ALCANCE_EVENTO, fijos.find(q => q.kind === 'event')] as [string, { x: number; y: number }, number, ObstacleRect | undefined]] : []),
        ...(c.chest ? [['el cofre', { x: c.chest.x + 10, y: c.chest.y + 8 }, 28, fijos.find(q => q.kind === 'chest')] as [string, { x: number; y: number }, number, ObstacleRect | undefined]] : []),
        ...(c.soborno ? [['el sobre', c.soborno, ALCANCE_SOBORNO, fijos.find(q => q.kind === 'soborno')] as [string, { x: number; y: number }, number, ObstacleRect | undefined]] : []),
        ...(c.taller ? [['la mesa del taller', puntoMesa(c.taller), ALCANCE_MESA, fijos.find(q => q.kind === 'taller')] as [string, { x: number; y: number }, number, ObstacleRect | undefined]] : []),
        ...(c.olla ? [['la olla', c.olla, ALCANCE_OLLA, fijos.find(q => q.kind === 'olla')] as [string, { x: number; y: number }, number, ObstacleRect | undefined]] : []),
      ];
      const va = camina(r, entrada(r).x, entrada(r).y);
      for (const [que, u, alcance, q] of puntos) {
        if (!q) { mal.push(`${n}: ${que} no choca`); continue; }
        for (const [lado, dx, dy] of que === 'la mesa del taller' ? LADOS.slice(1) : LADOS) { // La del taller está pegada a la pared: por atrás no se llega.
          const p = topa(r, q, dx, dy), d = Math.hypot(p.x + 7 - u.x, p.y + 8 - u.y); if (d >= alcance) mal.push(`${n}: ${que} no se alcanza por ${lado} (${d.toFixed(0)} de ${alcance})`); }
        if (!va.some(([a, b]) => Math.hypot(a + 7 - u.x, b + 8 - u.y) < alcance)) mal.push(`${n}: desde la puerta no se llega a ${que}`);
      }
    } return mal;
  });
}
