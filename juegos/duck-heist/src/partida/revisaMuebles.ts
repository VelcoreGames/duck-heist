// Revisión de muebles y reacciones: cada mueble ocupa lo mismo que su zona de golpe, no se repite
// en fila, y la sala reacciona sin tocar nada del juego.
import { CANVAS_WIDTH, FLOOR_PROP_NAMES, GameState, OBSTACLE_BASE as BASE, PLAYER_ART_SCALE, PLAYER_HIT_RADIUS, RoomType, TILE_SIZE as T } from '../game/constants';
import { createEngine, currentRoomOf, getContentOf, startGame } from '../game/engine';
import { drawKawaiiObstacle } from '../game/kawaiiProps';
import { generateMap } from '../game/mapgen';
import { mueble, varianteEn, variantes } from '../game/sala/muebles';
import { enPelea, reacciona } from '../game/sala/reacciones';
import type { GameEngine, Projectile } from '../game/types';
import { obstacleProjectileHitbox } from '../game/worldProps';
import { ponTecho } from '../tren/techo';

type Prueba = (nombre: string, f: () => string | string[] | null | undefined | false) => void;
const lienzo = () => { const l = document.createElement('canvas'); l.width = CANVAS_WIDTH; l.height = 352; return l; };
const motor = () => { const l = lienzo(), e = createEngine(l, l.getContext('2d')!); e.testing = true; startGame(e); e.state = GameState.PLAYING; e.floorIntroTimer = 0; return e; };
const pixeles = (l: HTMLCanvasElement) => l.getContext('2d')!.getImageData(0, 0, 32, 32).data;
const nombre = (k: number) => k < 120 ? `${FLOOR_PROP_NAMES[Math.floor(k / 20)][k % 20]} (piso ${Math.floor(k / 20) + 1})` : `mueble ${'0123456789ABCDEFGHIJ'[k % 20]} (tramo ${Math.floor(k / 20) - 5})`;

export function revisaMuebles(prueba: Prueba) {
  const mapas = Array.from({ length: 24 }, (_, s) => [0, 1, 2, 3, 4, 5, 10, 11, 12, 13].map(f => generateMap(f, String((s + 1) * 7919)))).flat();
  for (const m of mapas) for (const k of ['3,0', '6,0']) if (m.floorIndex >= 10 && k < '4' === m.floorIndex % 2 > 0) ponTecho(m, k, 'MUEBLES'); // y los techos del tren
  const salas = mapas.flatMap(m => [...m.rooms.values()].map(r => r.layout)), salen = new Set(salas.flatMap(l => l.flat()).filter(t => t >= BASE).map(t => t - BASE));

  prueba('muebles, los que salen en cada piso son nuevos y tienen variantes', () => [...salen].filter(k => variantes(Math.floor(k / 20), k % 20) < 2).map(nombre));
  prueba('muebles, ocupan lo mismo que su zona de golpe', () => {
    const mal: string[] = [];
    for (const k of salen) for (let v = 0; v < variantes(Math.floor(k / 20), k % 20); v++) {
      const l = mueble(Math.floor(k / 20), k % 20, v); if (!l || l.width !== 32 || l.height !== 32) { mal.push(`${nombre(k)} ${v}: sin dibujo de 32×32`); continue; }
      const d = pixeles(l), z = obstacleProjectileHitbox(k, 0, 0); let cubre = 0, fuera = 0, todo = 0;
      for (let y = 0; y < 32; y++) {
        const xs = []; for (let x = 0; x < 32; x++) if (d[(y * 32 + x) * 4 + 3] > 200) xs.push(x); if (!xs.length) continue;
        // Los huecos entre dos orillas (el cordón de una fila) cuentan como mueble: la bala también choca ahí.
        const a = xs[0], b = xs[xs.length - 1], dentroY = y >= z.y && y < z.y + z.h;
        if (dentroY) cubre += Math.max(0, Math.min(b, z.x + z.w - 1) - Math.max(a, z.x) + 1);
        todo += xs.length; fuera += xs.filter(x => !dentroY || x < z.x || x >= z.x + z.w).length;
      }
      if (cubre / (z.w * z.h) < .8) mal.push(`${nombre(k)} ${v}: cubre ${Math.round(100 * cubre / z.w / z.h)}%`);
      if (fuera / todo > .15) mal.push(`${nombre(k)} ${v}: ${Math.round(100 * fuera / todo)}% del dibujo no detiene balas`);
    }
    return mal;
  });
  prueba('muebles, en la partida se dibuja el de su piso', () => [...salen].filter(k => {
    const c = lienzo().getContext('2d')!; drawKawaiiObstacle(c, 0, 0, k, 7, 1, 1); const a = c.getImageData(0, 0, 32, 32).data, b = pixeles(mueble(Math.floor(k / 20), k % 20, 1)!); let q = 0, n = 0;
    for (let i = 0; i < a.length; i += 4) if (b[i + 3] > 200) { n++; if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 12) q++; } return q / n > .1;
  }).map(nombre));
  prueba('muebles, cada variante se nota', () => {
    const mal: string[] = [];
    for (const k of salen) { const n = variantes(Math.floor(k / 20), k % 20); for (let v = 1; v < n; v++) for (let o = 0; o < v; o++) { const a = pixeles(mueble(Math.floor(k / 20), k % 20, v)!), b = pixeles(mueble(Math.floor(k / 20), k % 20, o)!); let q = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) + Math.abs(a[i + 3] - b[i + 3]) > 40) q++; if (q < 70) mal.push(`${nombre(k)}: ${o} y ${v} cambian solo ${q} puntos`); } }
    return mal;
  });
  prueba('muebles, no se repite el mismo en fila', () => {
    let pares = 0, mal = 0;
    for (const l of salas) for (let y = 0; y < l.length; y++) { let antes = -1; for (let x = 0; x < l[0].length; x++) if (l[y][x] >= BASE) { if (antes >= 0 && l[y][antes] === l[y][x]) { pares++; if (varianteEn(l, antes, y) === varianteEn(l, x, y)) mal++; } antes = x; } }
    return pares < 200 ? `solo ${pares} pares` : mal > 0 && `${mal} de ${pares} pares iguales`;
  });
  prueba('muebles, romper uno no cambia a los demás', () => {
    const l = salas.find(s => s.flat().filter(t => t >= BASE).length > 8)!.map(f => [...f]), lee = () => l.map((f, y) => f.map((t, x) => t >= BASE ? varianteEn(l, x, y) : -1)), a = lee();
    const y = l.findIndex(f => f.some(t => t >= BASE)), x = l[y].findIndex(t => t >= BASE); l[y][x] = 0; const b = lee();
    return a.some((f, j) => f.some((v, i) => (i !== x || j !== y) && v !== b[j][i])) && 'cambiaron al romper uno';
  });

  prueba('pollito, se ve más grande y se golpea igual', () => PLAYER_ART_SCALE !== .74 ? `mide ${PLAYER_ART_SCALE}` : PLAYER_HIT_RADIUS !== 6 && 'cambió su zona de golpe');

  /** Avanza cuadros solo del lado del dibujo: el motor no corre. */
  const pasa = (e: GameEngine, n: number, cada?: (i: number) => void) => { let s = reacciona(e); for (let i = 0; i < n; i++) { e.frame++; cada?.(i); s = reacciona(e); } return s; };
  const pelea = (quieto = false) => { const e = motor(), r = currentRoomOf(e); e.settings = { ...e.settings, reduceMotion: quieto }; r.type = RoomType.COMBAT; r.cleared = false; getContentOf(e).enemies = []; return e; };
  const bala = (x: number, y: number, vx: number, vy: number) => ({ x, y, vx, vy, type: 'pistol', damage: 0, friendly: true, lifetime: 0, maxLifetime: 99, bounces: 0, piercing: false, boomerang: false, boomerangPhase: 0, hitEnemies: new Set(), burning: false, explode: 0, focusTarget: 0, focusTime: 0 }) as unknown as Projectile;

  prueba('sala, la luz baja en la pelea y vuelve poco a poco al limpiarla', () => {
    const e = pelea(), r = currentRoomOf(e); r.cleared = true; if (pasa(e, 60).pelea !== 0) return 'en calma ya está oscura';
    r.cleared = false; if (!enPelea(r, getContentOf(e))) return 'no reconoce la pelea'; const medio = pasa(e, 6).pelea, lleno = pasa(e, 60).pelea; if (!(medio > 0 && medio < 1) || lleno !== 1) return `baja mal: ${medio} y ${lleno}`;
    r.cleared = true; const vuelve = pasa(e, 6).pelea, fin = pasa(e, 60).pelea; return (!(vuelve > 0 && vuelve < 1) || fin !== 0) && `vuelve mal: ${vuelve} y ${fin}`;
  });
  prueba('sala, un tiro a la pared deja marca y uno a un enemigo no', () => {
    const e = pelea(); reacciona(e); e.projectiles = [bala(200, 40, 0, -7), bala(240, 180, 6, 0)]; pasa(e, 1); e.projectiles = []; const s = pasa(e, 1);
    if (s.marcas.length !== 1) return `${s.marcas.length} marcas`; const m = s.marcas[0]; if (Math.abs(m.x - 200) > 6 || m.y > T) return `marca en ${m.x}, ${m.y}`;
    for (let i = 0; i < 60; i++) { e.projectiles = [bala(60 + i * 5, 40, 0, -7)]; pasa(e, 1); e.projectiles = []; pasa(e, 1); }
    return reacciona(e).marcas.length > 24 && 'guarda demasiadas marcas';
  });
  prueba('sala, las marcas siguen ahí al regresar', () => {
    const e = pelea(); e.projectiles = [bala(200, 40, 0, -7)]; pasa(e, 1); e.projectiles = []; pasa(e, 1); const aqui = e.currentKey, otra = [...e.map.rooms.keys()].find(k => k !== aqui)!;
    e.currentKey = otra; if (pasa(e, 3).marcas.length) return 'la otra sala nace marcada'; e.currentKey = aqui; return pasa(e, 1).marcas.length !== 1 && 'se borraron';
  });
  prueba('sala, los papeles nacen en el suelo en cualquier sala', () => {
    const e = motor(); let mal = 0; for (const [k, r] of e.map.rooms) { e.currentKey = k; e.frame++; if (reacciona(e).papeles.some(p => p.x < T || p.y < T || p.x > (r.layout[0].length - 1) * T || p.y > (r.layout.length - 1) * T)) mal++; } return mal > 0 && `${mal} salas con papeles en la pared`;
  });
  prueba('sala, los papeles se mueven al pasar y no se salen', () => {
    const e = pelea(), s = reacciona(e), W = currentRoomOf(e).layout[0].length * T; if (s.papeles.length < 8 || s.papeles.length > 14) return `${s.papeles.length} papeles`;
    const fuera = () => s.papeles.some(p => p.x < T || p.y < T || p.x > W - T || p.y > 352 - T); if (fuera()) return 'uno nace en la pared';
    e.player.x = 0; e.player.y = 0; const quietos = s.papeles.map(p => [p.x, p.y]); pasa(e, 30); if (s.papeles.some((p, i) => p.x !== quietos[i][0] || p.y !== quietos[i][1])) return 'se mueven solos';
    for (const p of s.papeles) { const [x, y] = [p.x, p.y]; e.player.x = x - 24; e.player.y = y - 9; pasa(e, 24, () => { e.player.x += 2; }); if (p.x === x && p.y === y) return 'uno no se movió'; }
    return fuera() && 'uno se salió';
  });
  prueba('sala, con menos movimiento no hay papeles volando ni luces que bajen poco a poco', () => {
    const e = pelea(true), s = pasa(e, 1); if (s.pelea !== 1) return `la luz va en ${s.pelea}`; const p = s.papeles[0], x = p.x; e.player.x = x - 24; e.player.y = p.y - 9; pasa(e, 24, () => { e.player.x += 2; }); return p.x !== x && 'se movió';
  });
  prueba('sala, nada de esto cambia el juego', () => {
    const e = pelea(), foto = () => JSON.stringify([e.player, e.projectiles, getContentOf(e), currentRoomOf(e), e.run, e.particles]), real = Math.random; e.projectiles = [bala(200, 40, 0, -7)];
    const a = foto(); let tiros = 0; Math.random = () => { tiros++; return real(); }; try { pasa(e, 90); } finally { Math.random = real; } return foto() !== a ? 'cambió algo del motor' : tiros > 0 && 'usó el azar';
  });
}
