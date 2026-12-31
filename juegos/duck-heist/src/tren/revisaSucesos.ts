// Revisión de lo que pasa al viajar: túnel, curva y frenón, con el motor de verdad. Solo la usa la revisión (?auditoria=1&atraco=1&parte=sucesos).
import { GameState, OBSTACLE_BASE as BASE, ROOM_HEIGHT as H, ROOM_WIDTH as W, RoomType, TILE_SIZE as T } from '../game/constants';
import { enterRoom, getContentOf, updateEngine, type GameEngine } from '../game/engine';
import { renderWorld } from '../game/render';
import type { Enemy } from '../game/types';
import { corre, guardia, motorDe, type Prueba } from '../atraco/pruebas';
import { generateMap, key } from '../game/mapgen';
import { alTramo, enTren, juega } from './revisaTren';
import { tieneEscalera } from './mapa';
import { AVISO, CADA, corrido, DURA, LEJOS, sorteo, type Que } from './sucesos';
import { TREN } from './tren';

const muebles = (l: number[][]) => l.flatMap((f, y) => f.flatMap((t, x) => t >= BASE ? [{ x, y, t }] : []));
/** Un vagón de pelea del tramo que se pida, con un guardia que no estorba y el suceso a punto. */
function vagon(piso = TREN, que?: Que, con: { vacio?: boolean; lado?: 1 | -1 } = {}): GameEngine {
  const e = alTramo(enTren('VIAJE'), piso), k = [...e.map.rooms].find(([, r]) => r.type === RoomType.COMBAT)![0]; enterRoom(e, k, null); juega(e);
  const r = e.map.rooms.get(k)!, c = getContentOf(e); r.cleared = false; r.modifier = undefined; c.enemies.length = 0; c.dangerEventDone = true; c.dangerEventStarted = true; c.seDanCuenta = 0;
  // En días de rosca, la rebanada se quitaría de su mueble y estorbaría en el piso.
  if (con.vacio) { delete getContentOf(e).rebanada; for (const f of r.layout) for (let i = 0; i < f.length; i++) if (f[i] >= BASE) f[i] = 0; }
  guardia(e, 60, 60, { speed: 0 }); e.player.iFrames = 0; e.player.x = 300; e.player.y = 160;
  if (que) { updateEngine(e); Object.assign(c.suceso!, { falta: 0, que, avisa: 1, dura: DURA[que], lado: con.lado ?? 1, sueltos: undefined }); }
  return e;
}
const quieto = (e: GameEngine) => { e.player.vx = e.player.vy = 0; e.keys = {}; };
const dura = (e: GameEngine) => getContentOf(e).suceso?.dura ?? 0;
/** Casillas de piso a las que se llega desde la primera puerta. */
function alcanza(l: number[][]) {
  const libre = (x: number, y: number) => x > 0 && y > 0 && x < l[0].length - 1 && y < l.length - 1 && l[y][x] === 0, visto = new Set<number>(), cola: [number, number][] = [[1, (l.length - 1) / 2]];
  while (cola.length) { const [x, y] = cola.pop()!; if (!libre(x, y) || visto.has(y * 99 + x)) continue; visto.add(y * 99 + x); cola.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]); } return visto.size;
}

export function revisaSucesos(prueba: Prueba) {
  prueba('viaje, avisa segundo y medio, dura lo suyo y vuelve a los veinte segundos', () => {
    const e = vagon(TREN + 3, undefined, { vacio: true }), c = getContentOf(e), mal: string[] = [], t: { a: number; b: number; fin: number; que: string }[] = []; let va = '';
    for (let i = 0; i < 4200; i++) { quieto(e); e.player.iFrames = 9; e.player.x = 300; e.player.y = 160; updateEngine(e); const s = c.suceso!, x = s.que ? s.avisa > 0 ? 'avisa' : s.dura > 0 ? 'pasa' : '' : ''; if (x === va) continue; if (x === 'avisa') t.push({ a: i, b: 0, fin: 0, que: s.que! }); if (x === 'pasa') t[t.length - 1].b = i; if (!x) t[t.length - 1].fin = i; va = x; }
    if (t.length < 3) return `solo ${t.length} en setenta segundos`; if (t[0].a < 300 || t[0].a > 660) mal.push(`el primero avisa al segundo ${(t[0].a / 60).toFixed(1)}`);
    t.forEach((q, i) => { if (q.b && Math.abs(q.b - q.a - AVISO) > 1) mal.push(`${q.que} avisa ${q.b - q.a} cuadros`); if (q.fin && Math.abs(q.fin - q.b - DURA[q.que as Que]) > 1) mal.push(`${q.que} dura ${q.fin - q.b}`); if (i && Math.abs(q.a - t[i - 1].a - CADA) > 1) mal.push(`del ${i} al ${i + 1} pasan ${q.a - t[i - 1].a}`); }); return mal;
  });
  prueba('viaje, dura seis segundos el túnel y tres la curva', () => (DURA.tunel !== 360 || DURA.curva !== 180 || AVISO !== 90 || CADA !== 1200) && JSON.stringify({ ...DURA, AVISO, CADA }));
  prueba('viaje, no pasa en la entrada, los compartimentos, con el jefe, con la sala limpia ni en el banco', () => {
    const mal: string[] = [], e = alTramo(enTren('CALMA'), TREN + 1);
    for (const [k, r] of e.map.rooms) { if (r.type === RoomType.COMBAT || r.type === RoomType.MINIBOSS) continue; enterRoom(e, k, null); juega(e); const c = getContentOf(e); if (!c.enemies.length) guardia(e, 60, 60, { speed: 0 }); r.cleared = false; corre(e, 30, () => { e.player.iFrames = 9; }); if (getContentOf(e).suceso) mal.push(`pasa en ${r.type}`); }
    const l = vagon(TREN + 1); l.map.rooms.get(l.currentKey)!.cleared = true; getContentOf(l).enemies.length = 0; delete getContentOf(l).suceso; corre(l, 900); if (getContentOf(l).suceso) mal.push('pasa con la sala limpia');
    const b = motorDe(); b.map.rooms.get(b.currentKey)!.cleared = false; guardia(b, 60, 60, { speed: 0 }); corre(b, 900, () => { b.player.iFrames = 9; }); if (getContentOf(b).suceso) mal.push('pasa en el banco'); return mal;
  });
  prueba('viaje, al limpiar el vagón se acaba en ese momento', () => { const e = vagon(TREN + 2, 'tunel'); corre(e, 30); if (!dura(e)) return 'no empezó'; getContentOf(e).enemies.length = 0; corre(e, 4); return !!getContentOf(e).suceso?.que && 'sigue el túnel'; });
  prueba('viaje, cada tramo favorece lo suyo y el mismo código da lo mismo', () => {
    const mal: string[] = [], de = (t: number) => { const n = { tunel: 0, curva: 0, frenon: 0 }; for (let i = 0; i < 900; i++) n[sorteo(t, 'COD' + i, '3,0', i % 4, true).que]++; return n; }, toca: (Que | null)[] = ['frenon', 'curva', 'tunel', null];
    toca.forEach((q, t) => { const n = de(t); for (const k of Object.keys(n) as Que[]) if (q ? k === q ? n[k] < 450 : n[k] < 90 : n[k] < 225) mal.push(`tramo ${t + 1}: ${JSON.stringify(n)}`); });
    if (JSON.stringify(sorteo(1, 'A', '2,0', 1, true)) !== JSON.stringify(sorteo(1, 'A', '2,0', 1, true))) mal.push('cambia solo'); for (let i = 0; i < 200; i++) if (sorteo(0, 'B' + i, '2,0', 0, false).que === 'frenon') return 'hay frenón sin muebles sueltos'; return mal;
  });

  prueba('curva, carga a un tercio de tu paso a quien camina', () => {
    const mal: string[] = []; for (const lado of [1, -1] as const) {
      const e = vagon(TREN + 1, 'curva', { vacio: true, lado }); e.player.y = lado > 0 ? 60 : 260; const y0 = e.player.y, a = guardia(e, 200, lado > 0 ? 70 : 270, { speed: 1, stunned: 9999 }), v = guardia(e, 240, 168, { flying: true, stunned: 9999 }), j = guardia(e, 280, 168, { isBoss: true, stunned: 9999, bossType: 'x' } as Partial<Enemy>), t = guardia(e, 400, 168, { speed: 0, behavior: 'turret' }), ya = a.y, yv = v.y, yj = j.y, yt = t.y;
      corre(e, 61, () => { quieto(e); e.player.iFrames = 9; }); const d = (e.player.y - y0) * lado, tercio = e.player.speed * 1.1 / 3 * 60; if (d < tercio * .8 || d > tercio * 1.05) mal.push(`en un segundo te carga ${d.toFixed(0)} y debía ${tercio.toFixed(0)}`);
      if ((a.y - ya) * lado < tercio * .8) mal.push(`al guardia solo ${((a.y - ya) * lado).toFixed(0)}`); if (v.y !== yv) mal.push('empuja al que vuela'); if (j.y !== yj) mal.push('empuja al jefe'); if (t.y !== yt) mal.push('empuja a la torreta');
    }
    const e = vagon(TREN + 1, 'curva', { vacio: true, lado: 1 }); e.player.y = 200; corre(e, 61, () => { e.keys = { [e.bindings.moveUp]: true }; e.player.iFrames = 9; }); if (e.player.y > 130) mal.push('no se le puede ganar caminando'); return mal;
  });
  prueba('curva, no te mete en un mueble ni te saca del vagón', () => {
    const e = vagon(TREN + 1, 'curva', { vacio: true, lado: 1 }), l = e.map.rooms.get(e.currentKey)!.layout; l[7][9] = BASE + 140; e.player.x = 9 * T + 9; e.player.y = 5 * T; corre(e, 150, () => { quieto(e); e.player.iFrames = 9; }); if (e.player.y > 7 * T + 8) return `lo atravesó: ${e.player.y.toFixed(0)}`;
    l[7][9] = 0; const s = getContentOf(e).suceso!; s.dura = 170; corre(e, 160, () => { quieto(e); e.player.iFrames = 9; }); return e.player.y > (H - 1) * T - 10 && 'se salió';
  });

  prueba('túnel, a más de cuatro baldosas te tiran a donde te vieron', () => {
    const e = vagon(TREN + 2, 'tunel', { vacio: true }), g = guardia(e, 480, 168, { speed: 0, stunned: 0, behavior: 'shooter', fireRate: 40, fireCooldown: 30 }), mal: string[] = []; e.player.x = 420; e.player.y = 160; corre(e, 20, () => { quieto(e); e.player.iFrames = 9; });
    e.projectiles.length = 0; e.player.x = 120; e.player.y = 60; g.fireCooldown = 20; const tiros: number[] = []; corre(e, 200, () => { quieto(e); e.player.iFrames = 9; for (const p of e.projectiles) if (!p.friendly && p.lifetime > p.maxLifetime - 3) tiros.push(Math.atan2(p.vy, p.vx)); });
    if (LEJOS !== 4 * T) mal.push(`ve hasta ${LEJOS}`); if (!tiros.length) return 'no tiró'; const visto = Math.atan2(168 - g.y - 8, 427 - g.x - 8), real = Math.atan2(68 - g.y - 8, 127 - g.x - 8), cerca = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
    if (tiros.some(a => cerca(a, visto) > cerca(a, real))) mal.push('te tira a donde estás'); e.projectiles.length = 0; e.player.x = 390; e.player.y = 100; tiros.length = 0; g.fireCooldown = 5; corre(e, 60, () => { quieto(e); e.player.iFrames = 9; for (const p of e.projectiles) if (!p.friendly && p.lifetime > p.maxLifetime - 3) tiros.push(Math.atan2(p.vy, p.vx)); });
    const cierto = Math.atan2(108 - g.y - 8, 397 - g.x - 8); if (tiros.length && tiros.some(a => cerca(a, cierto) > .5)) mal.push('de cerca no te ve'); return mal;
  });
  prueba('túnel, solo se ve alrededor de ti y las balas brillan', () => {
    const e = vagon(TREN + 2, 'tunel', { vacio: true }), l = e.canvas, c = e.ctx; l.width = W * T; l.height = H * T; e.player.x = 100; e.player.y = 160; const luz = (x: number, y: number) => { const d = c.getImageData(x - 6, y - 6, 12, 12).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += Math.max(d[i], d[i + 1], d[i + 2]); return s / (d.length / 4); };
    const pinta = () => { c.setTransform(1, 0, 0, 1, 0, 0); renderWorld(e, { x: 0, y: 0, w: W * T, h: H * T }); }; pinta(); const antes = luz(450, 240); corre(e, 40, () => { quieto(e); e.player.iFrames = 9; }); e.projectiles.length = 0; pinta(); const lejos = luz(450, 240), cerca = luz(140, 190);
    e.projectiles.push({ ...e.projectiles[0], x: 450, y: 240, vx: 0, vy: 0, type: 'enemy_bullet', damage: 1, friendly: false, lifetime: 90, maxLifetime: 99, bounces: 0, hitEnemies: new Set() } as never); pinta(); const bala = luz(450, 240);
    return [lejos > antes * .35 && `lejos se ve: ${lejos.toFixed(0)} de ${antes.toFixed(0)}`, cerca < lejos * 2 && `cerca no se ve: ${cerca.toFixed(0)}`, bala < lejos + 40 && `la bala no brilla: ${bala.toFixed(0)}`].filter((x): x is string => !!x);
  });

  prueba('frenón, los muebles sueltos resbalan hasta tres baldosas hacia adelante', () => {
    const e = vagon(TREN, 'frenon', { vacio: true }), l = e.map.rooms.get(e.currentKey)!.layout; e.player.x = 500; e.player.y = 260; l[2][3] = BASE + 123; l[8][4] = BASE + 124; l[8][6] = BASE + 124; l[3][W - 4] = BASE + 129; l[7][3] = BASE + 128; const c = getContentOf(e); c.obstacleHp = { '3,2': 4 };
    corre(e, 60, () => { quieto(e); e.player.iFrames = 9; }); const q = JSON.stringify(muebles(l).map(m => [m.t - BASE, m.x, m.y]).sort((a, b) => a[2] - b[2] || a[1] - b[1]));
    return [q !== JSON.stringify([[123, 6, 2], [129, W - 2, 3], [128, 3, 7], [124, 7, 8], [124, 9, 8]]) && `quedan ${q}`, c.obstacleHp?.['6,2'] !== 4 && 'pierde sus golpes', c.obstacleHp?.['3,2'] !== undefined && 'deja sus golpes atrás'].filter((x): x is string => !!x);
  });
  prueba('frenón, al guardia le quita ocho y lo marea; a ti, medio corazón', () => {
    const e = vagon(TREN, 'frenon', { vacio: true }), l = e.map.rooms.get(e.currentKey)!.layout, mal: string[] = []; l[2][3] = BASE + 124; l[8][3] = BASE + 124; const g = guardia(e, 5 * T + 6, 2 * T + 22, { speed: 0, stunned: 0 }), v = guardia(e, 5 * T + 6, 8 * T + 22, { speed: 1, flying: true }); e.player.x = 6 * T; e.player.y = 8 * T + 14; e.player.hp = 5; e.player.items = [];
    let mareo = 0; corre(e, 60, () => { quieto(e); mareo = Math.max(mareo, g.stunned ?? 0); }); if (1e6 - g.hp !== 8) mal.push(`al guardia ${1e6 - g.hp}`); if (mareo < 55 || mareo > 60) mal.push(`lo marea ${mareo}`); if (v.hp !== 1e6) mal.push('le pega al que vuela'); if (e.player.hp !== 4.5) mal.push(`a ti ${5 - e.player.hp}`);
    if (l[2][5] >= BASE || l[8][6] >= BASE) mal.push('se queda encima de alguien'); return mal;
  });
  prueba('frenón, antes de soltarse tiemblan y el dibujo se mueve sin brincos', () => {
    const e = vagon(TREN, 'frenon', { vacio: true }), l = e.map.rooms.get(e.currentKey)!.layout, c = getContentOf(e); l[2][3] = BASE + 124; e.player.x = 500; const s = c.suceso!; s.avisa = 40; const xs: number[] = [];
    corre(e, 90, () => { quieto(e); const m = muebles(l)[0]; xs.push(m.x * T + corrido(c, m.x, m.y)); }); const tiembla = new Set(xs.slice(5, 35)).size, salto = Math.max(...xs.slice(1).map((x, i) => Math.abs(x - xs[i])));
    return [tiembla < 2 && 'no tiembla', salto > 6 && `brinca ${salto}`, xs[89] !== 6 * T && `acaba en ${xs[89] / T}`].filter((x): x is string => !!x);
  });
  prueba('frenón, en mil vagones no tapa puertas, cofres ni gente y no encierra a nadie', () => {
    const mal: string[] = []; let movidos = 0; const e = vagon(TREN), cx = (W - 1) / 2, cy = (H - 1) / 2;
    for (let n = 0; n < 1000 && mal.length < 6; n++) {
      const piso = TREN + n % 4, m = generateMap(piso, 'FRENA' + n), l0 = [...m.rooms].filter(([, r]) => r.type === RoomType.COMBAT), [k, r] = l0[n % l0.length], antes = muebles(r.layout).length, llega = alcanza(r.layout);
      e.map = m; e.contents.clear(); e.currentKey = k; enterRoom(e, k, null); juega(e); r.cleared = false; r.modifier = undefined; const c = getContentOf(e); c.enemies.length = 0; c.dangerEventDone = c.dangerEventStarted = true; guardia(e, 60, 60, { speed: 0, flying: true }); e.player.x = 60; e.player.y = 160;
      const libre0 = muebles(r.layout).map(q => `${q.x},${q.y}`).join(); for (let v = 0; v < 3; v++) { c.suceso = { falta: 0, van: v, que: 'frenon', avisa: 1, dura: DURA.frenon, lado: 1 }; corre(e, 34, () => { quieto(e); e.player.iFrames = 9; }); }
      const l = muebles(r.layout); if (l.map(q => `${q.x},${q.y}`).join() !== libre0) movidos++; if (l.length !== antes) mal.push(`${n}: había ${antes} y quedan ${l.length}`); if (alcanza(r.layout) < llega) mal.push(`${n} ${r.template}: encierra`);
      for (const d of r.doors) { const [dx, dy] = { N: [cx, 1], S: [cx, H - 2], W: [1, cy], E: [W - 2, cy] }[d]; for (const q of l) if (Math.abs(q.x - dx) <= 1 && Math.abs(q.y - dy) <= 1 && !libre0.includes(`${q.x},${q.y}`)) mal.push(`${n}: tapa la puerta ${d}`); } if (r.layout[cy][cx] >= BASE) mal.push(`${n}: tapa el centro`);
      if (tieneEscalera(r)) for (const q of l) if (q.y === 1 && Math.abs(q.x - cx) <= 1 && !libre0.includes(`${q.x},${q.y}`)) mal.push(`${n}: tapa la escalera`);
    }
    if (movidos < 500) mal.push(`solo se movió algo en ${movidos}`); return mal;
  });

  prueba('viaje, en pausa no avanza y un guardado a medias sigue igual', () => {
    const e = vagon(TREN + 2, 'tunel', { vacio: true }), c = getContentOf(e); corre(e, 60, () => { e.player.iFrames = 9; }); const antes = dura(e); e.state = GameState.PAUSED; corre(e, 120); if (dura(e) !== antes) return 'avanza en pausa'; juega(e);
    c.suceso = JSON.parse(JSON.stringify(c.suceso)); corre(e, 30, () => { e.player.iFrames = 9; }); return dura(e) !== antes - 30 && `de ${antes} a ${dura(e)}`;
  });
  prueba('viaje, el vecino y el código de cada vagón dan sorpresas distintas', () => new Set(Array.from({ length: 40 }, (_, i) => sorteo(3, 'MISMO', key(i % 8, 0), i >> 3, true).que)).size < 3 && 'siempre es lo mismo');
}
