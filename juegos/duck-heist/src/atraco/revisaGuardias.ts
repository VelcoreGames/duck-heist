// Los guardias de cada piso: quién sale dónde, cuánto pesa cada pelea y cómo se juegan los cuatro nuevos.
import { TODOS as DEL_TREN } from '../tren/gente';
import { CANVAS_HEIGHT, CANVAS_WIDTH, GameState, OBSTACLE_BASE, RoomType, TILE_SIZE } from '../game/constants';
import { CATALOG } from '../game/catalog';
import { ENEMIES } from '../game/data';
import { endlessComposition } from '../game/endless';
import { currentRoomOf, enterRoom, floorScale, getContentOf, updateEngine, type GameEngine } from '../game/engine';
import { generateMap } from '../game/mapgen';
import { gameRandom, setGameRandomSeed } from '../game/random';
import type { Enemy } from '../game/types';
import { armaPelea, cajaAbierta, DE_PISO, NUEVOS, PELEAS, rayos } from './guardias';
import { apunta, corre, guardia, mias, motorDe, type Prueba } from './pruebas';

const elige = <T,>(l: readonly T[]) => l[Math.floor(gameRandom() * l.length)];
export const cierra = (e: GameEngine) => { currentRoomOf(e).cleared = false; const c = getContentOf(e); c.clearAge = undefined; c.combatTimer = 0; return c; };
/** Un guardia con su ficha de verdad (tamaño, conducta, vuelo) y mucha vida, despierto. */
export const pon = (e: GameEngine, id: string, x: number, y: number, con: Partial<Enemy> = {}) => { const d = ENEMIES[id]; if (!d) throw new Error(`falta ${id}`); getContentOf(e).seDanCuenta = 0; return guardia(e, x, y, { type: id, behavior: d.behavior, size: d.size, speed: d.speed, flying: !!d.flying, damage: d.damage, fireRate: d.fireRate, fireCooldown: 60, projectileType: d.projectileType, stunned: 0, moveAngle: 0, recover: 0, ...con }); };
export const centro = (q: Enemy) => ({ x: q.x + q.size / 2, y: q.y + q.size / 2 });
/** Le tira un solo balazo desde un ángulo (0 = desde su derecha) y dice cuánto le quitó. */
export function balazo(e: GameEngine, q: Enemy, a: number, antes: () => void = () => {}): number {
  const { x, y } = centro(q), v = q.hp; e.projectiles.length = 0; e.player.iFrames = 1e6; e.player.x = x + Math.cos(a) * 70 - 7; e.player.y = y + Math.sin(a) * 70 - 8; e.player.fireCooldown = 0;
  for (let i = 0; i < 30 && !mias(e).length; i++) { antes(); apunta(e, x, y); updateEngine(e); } apunta(e, x, y, false);
  for (let i = 0; i < 40 && mias(e).length && q.hp === v; i++) { antes(); updateEngine(e); }
  return v - q.hp;
}
/** Un piloto con la Pistola Cuac: camina en círculo alrededor del más cercano y dispara. Devuelve los segundos que tardó. */
export function gana(e: GameEngine, segundos: number): number {
  const c = getContentOf(e), K = e.bindings;
  for (let f = 0; f < segundos * 60; f++) {
    const p = e.player, vivos = c.enemies.filter(q => q.hp > 0); if (!vivos.length) return f / 60; if (p.hp < 3) p.hp = p.maxHp;
    const q = vivos.sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0], m = centro(q), dx = m.x - p.x - 7, dy = m.y - p.y - 8, d = Math.hypot(dx, dy) || 1, s = f % 500 < 250 ? 1 : -1, r = (d - 80) / 60;
    apunta(e, m.x, m.y); const mx = dx / d * r - dy / d * s, my = dy / d * r + dx / d * s; e.keys[K.moveLeft] = mx < -.35; e.keys[K.moveRight] = mx > .35; e.keys[K.moveUp] = my < -.35; e.keys[K.moveDown] = my > .35;
    updateEngine(e); if (e.state !== GameState.PLAYING) e.state = GameState.PLAYING;
  }
  return Infinity;
}
/** Peso medio de una pelea con las listas publicadas, sin sirenas: es la vara de cada piso. */
export const VARA = [3.62, 5.16, 6.57, 7.69, 8.42, 9.35];

const LISTAS: Record<string, () => string | string[] | false | null | undefined> = {
  'cada pelea es de su piso': () => { const mal: string[] = []; for (let p = 0; p < 6; p++) { if ((PELEAS[p]?.length ?? 0) < 6) { mal.push(`piso ${p + 1}: solo ${PELEAS[p]?.length ?? 0} peleas`); continue; } for (const l of PELEAS[p]) { const suyos = l.filter(t => DE_PISO[p].includes(t)).length; if (suyos * 2 < l.length) mal.push(`piso ${p + 1}: ${l} trae ${suyos} suyos`); for (const t of l) if (!ENEMIES[t]) mal.push(`${t} no existe`); } } return mal; },
  'nadie pelea en pareja, salvo en la bóveda': () => [0, 1, 2, 3, 5].flatMap(p => PELEAS[p].filter(l => l.length < 3).map(l => `piso ${p + 1}: ${l}`)),
  'los visitantes son de pisos que ya pasaste': () => PELEAS_LLANAS().filter(([p, t]) => !DE_PISO.slice(0, p + 1).some(d => d.includes(t))).map(([p, t]) => `${t} se adelanta al piso ${p + 1}`),
  'salen todos': () => { const vistos = new Set(PELEAS_LLANAS().map(x => x[1])); return Object.keys(ENEMIES).filter(t => t !== 'security_camera' && !DEL_TREN.includes(t) && !vistos.has(t)).map(t => `${t} nunca sale`); },
  'todos los de un piso salen en su piso': () => DE_PISO.flatMap((d, p) => d.filter(t => !PELEAS[p]?.some(l => l.includes(t))).map(t => `${t} no sale en el piso ${p + 1}`)),
  'con refuerzos sigue siendo de su piso': () => { setGameRandomSeed('MITAD'); const mal: string[] = []; for (let i = 0; i < 1200; i++) { const p = i % 6, l = armaPelea(p, i % 4, i % 5 === 0, elige), s = l.filter(t => DE_PISO[p].includes(t)).length; if (s * 2 < l.length) mal.push(`piso ${p + 1}: ${l}`); if (l.length > 10) mal.push(`${l.length} guardias`); } return mal; },
  'nunca dos médicos ni un gemelo suelto': () => { setGameRandomSeed('PAREJA'); const mal: string[] = []; for (let i = 0; i < 1200; i++) { const l = armaPelea(i % 6, i % 4, i % 3 === 0, elige), n = (t: string) => l.filter(x => x === t).length; if (n('policia_medico') > 1) mal.push(`dos médicos: ${l}`); if (n('gemelo_laser') % 2) mal.push(`gemelo suelto: ${l}`); } return mal; },
  // En los pisos 2 y 6 puede pesar más: antes, un antidisturbios de frente no se podía vencer y pegaba por dos.
  // Desde la 2.1 viene un poco más de gente abajo, porque con el taller y los objetos que combinan se pega más.
  'pesa lo mismo que antes': () => {
    setGameRandomSeed('VARA'); const mal: string[] = [];
    for (let p = 0; p < 6; p++) { let s = 0; for (let i = 0; i < 4000; i++) { const x = Math.floor((floorScale(p, i % 9).count - 1) * 2.2); s += armaPelea(p, x, false, elige).reduce((a, t) => a + ENEMIES[t].threat, 0); } const m = s / 4000 / VARA[p]; const tope = p === 1 || p === 5 ? 1.35 : p ? 1.22 : 1.1; if (!(m >= .9 && m <= tope)) mal.push(`piso ${p + 1}: ${Math.round(m * 100)} %`); }
    return mal;
  },
  'el juego usa estas listas': () => {
    const mal: string[] = []; for (const p of [1, 4, 5]) { const e = motorDe(); e.map = generateMap(p, e.run.seed); e.contents = new Map(); const k = [...e.map.rooms].find(([, r]) => r.type === RoomType.COMBAT)![0]; e.map.rooms.get(k)!.modifier = undefined; e.alert = 25; enterRoom(e, k, null); const l = getContentOf(e).enemies.map(q => q.type), s = l.filter(t => DE_PISO[p].includes(t)).length; if (!l.length || s * 2 < l.length) mal.push(`piso ${p + 1}: ${l}`); } return mal;
  },
  'el sin fin los trae desde la ronda 12': () => {
    const mal: string[] = [], junta = (r: number) => new Set(Array.from({ length: 120 }, () => endlessComposition(r, null).enemies).flat()); for (const r of [1, 5, 8, 11]) for (const t of NUEVOS) if (junta(r).has(t)) mal.push(`${t} en la ronda ${r}`);
    const luego = new Set([12, 13, 14, 16, 17, 18, 19, 23, 28].flatMap(r => [...junta(r)])); for (const t of NUEVOS) if (!luego.has(t)) mal.push(`${t} no llega nunca`);
    for (let r = 12; r < 60; r++) for (let i = 0; i < 20; i++) if (endlessComposition(r, null).enemies.filter(t => t === 'gemelo_laser').length % 2) mal.push(`gemelo suelto en la ronda ${r}`); return mal;
  },
  'están en la Colección': () => NUEVOS.filter(t => { const f = CATALOG.find(c => c.id === t && c.category === 'enemies'); return !f || !f.description || f.description === 'undefined'; }).map(t => `${t} sin ficha`),
};
const PELEAS_LLANAS = (): [number, string][] => Object.entries(PELEAS).flatMap(([p, ls]) => ls.flat().map(t => [+p, t] as [number, string]));

const JUEGO: Record<string, () => string | string[] | false | null | undefined> = {
  'la caja cerrada rebota las balas': () => { const e = motorDe(), q = pon(e, 'caja_fuerte', 320, 176); let vuelve = false; const d = balazo(e, q, Math.PI, () => { q.turno = 20; vuelve ||= mias(e).some(p => p.vx < 0); }); return (d !== 0 || cajaAbierta(q) || !vuelve) && `le quitó ${d}, rebota ${vuelve}`; },
  'la bala que rebotó no se queda dando vueltas': () => { const e = motorDe(), q = pon(e, 'caja_fuerte', 320, 176); balazo(e, q, Math.PI, () => { q.turno = 20; }); corre(e, 45, () => { q.turno = 20; }); return mias(e).length > 0 && `quedan ${mias(e).length}`; },
  'abierta recibe el doble': () => { const e = motorDe(), n = pon(e, 'policia_pato', 320, 176, { stunned: 1e9 }); let normal = 0, doble = 0; for (let i = 0; i < 12; i++) normal += balazo(e, n, Math.PI); getContentOf(e).enemies.length = 0; const q = pon(e, 'caja_fuerte', 320, 176); for (let i = 0; i < 12; i++) doble += balazo(e, q, Math.PI, () => { q.turno = 190; }); return (doble < normal * 1.6 || doble > normal * 2.4) && `${normal} y abierta ${doble}`; },
  'la explosión la lastima aunque esté cerrada': () => { const e = motorDe('baguette_launcher'), q = pon(e, 'caja_fuerte', 320, 176), d = balazo(e, q, Math.PI, () => { q.turno = 20; }), f = motorDe('baguette_launcher'), n = pon(f, 'policia_pato', 320, 176, { stunned: 1e9 }), t = balazo(f, n, Math.PI); return (!(d > 0) || d >= t) && `cerrada ${d}, a otro ${t}`; },
  'cada tres segundos se abre y escupe monedas': () => { const e = motorDe(), q = pon(e, 'caja_fuerte', 420, 176); e.player.iFrames = 1e6; let abre = -1, monedas = 0, cierraEn = -1; for (let i = 0; i < 400; i++) { updateEngine(e); if (cajaAbierta(q) && abre < 0) abre = i; if (abre >= 0 && !cajaAbierta(q) && cierraEn < 0) cierraEn = i; if (cajaAbierta(q)) monedas = Math.max(monedas, e.projectiles.filter(p => !p.friendly).length); } return (abre < 165 || abre > 195 || monedas < 3 || cierraEn < abre + 60) && `abre ${abre}, ${monedas} monedas, cierra ${cierraEn}`; },
  'la caja camina cerrada y se planta abierta': () => { const e = motorDe(), q = pon(e, 'caja_fuerte', 420, 176); e.player.iFrames = 1e6; const x = q.x; corre(e, 120); const anda = x - q.x; q.turno = 185; const y = q.x; corre(e, 40); return (anda < 15 || Math.abs(q.x - y) > .5) && `anduvo ${anda.toFixed(1)} y abierta ${(q.x - y).toFixed(1)}`; },
  'los gemelos se buscan y se acomodan': () => { const e = motorDe(), a = pon(e, 'gemelo_laser', 200, 120), b = pon(e, 'gemelo_laser', 420, 240); e.player.iFrames = 1e6; corre(e, 240); return (a.par?.id !== b.id || b.par?.id !== a.id || Math.abs(centro(a).x - centro(b).x) > 8 || Math.abs(centro(a).y - centro(b).y) < CANVAS_HEIGHT * .6) && `${Math.round(centro(a).x)},${Math.round(centro(a).y)} y ${Math.round(centro(b).x)},${Math.round(centro(b).y)}`; },
  'el rayo avisa medio segundo antes': () => { const e = motorDe(), c = getContentOf(e); pon(e, 'gemelo_laser', 300, 60); pon(e, 'gemelo_laser', 300, 290); e.player.iFrames = 1e6; let avisa = 0, prende = -1; corre(e, 600, i => { const r = rayos(c)[0]; if (r && !r.prendido) avisa++; if (r?.prendido) { prende = i; return true; } }); return (prende < 0 || avisa < 28 || avisa > 40) && `avisa ${avisa}, prende ${prende}`; },
  'el rayo cruza despacio y lastima al que toca': () => {
    const e = motorDe(), c = getContentOf(e); pon(e, 'gemelo_laser', 300, 60); pon(e, 'gemelo_laser', 300, 290); e.player.iFrames = 1e6; corre(e, 600, () => !!rayos(c)[0]?.prendido); const r = rayos(c)[0]; if (!r?.prendido) return 'no prende'; const x0 = r.x1; e.player.iFrames = 1e6; corre(e, 60); const v = Math.abs((rayos(c)[0]?.x1 ?? x0) - x0) / 60, s = rayos(c)[0]; if (!s) return 'se apaga antes de un segundo';
    e.player.hp = e.player.maxHp; e.player.iFrames = 0; e.player.x = s.x1 - 7; e.player.y = 168; const h = e.player.hp; corre(e, 3); return (v < .3 || v > 1.4 || e.player.hp >= h) && `velocidad ${v.toFixed(2)}, vida ${h} → ${e.player.hp}`;
  },
  'esquivar atraviesa el rayo': () => { const e = motorDe(), c = getContentOf(e); pon(e, 'gemelo_laser', 300, 60); pon(e, 'gemelo_laser', 300, 290); e.player.iFrames = 1e6; corre(e, 600, () => !!rayos(c)[0]?.prendido); const s = rayos(c)[0]; if (!s) return 'no prende'; e.player.iFrames = 0; e.player.dashTimer = 6; e.player.x = s.x1 - 7; e.player.y = 168; const h = e.player.hp; corre(e, 2); return e.player.hp < h && 'lo lastima esquivando'; },
  'tumbar a uno apaga al otro': () => { const e = motorDe(), c = cierra(e), a = pon(e, 'gemelo_laser', 300, 60), b = pon(e, 'gemelo_laser', 300, 290); e.player.iFrames = 1e6; corre(e, 600, () => !!rayos(c)[0]?.prendido); a.hp = 1; balazo(e, a, 0); const x = b.x, y = b.y; let prende = false; corre(e, 500, () => { prende ||= !!rayos(c).length; }); return (a.hp > 0 || prende || Math.hypot(b.x - x, b.y - y) > 6) && `vivo ${a.hp > 0}, prende ${prende}, se movió ${Math.hypot(b.x - x, b.y - y).toFixed(1)}`; },
  'el guardia real no recibe por delante': () => { const e = motorDe(), q = pon(e, 'guardia_real', 320, 176); let d = 0; for (let i = 0; i < 4; i++) d += balazo(e, q, Math.PI, () => { Object.assign(q, { shieldAngle: Math.PI, recover: 0, windup: 0, chargeTimer: 0, moveTimer: 99 }); }); return d > 0 && `le quitó ${d}`; },
  'el guardia real recibe por los lados y por detrás': () => ([[0, 'por detrás'], [Math.PI / 2, 'por abajo'], [-Math.PI / 2, 'por arriba']] as const).flatMap(([a, n]) => { const e = motorDe(), q = pon(e, 'guardia_real', 320, 176), d = balazo(e, q, a, () => { Object.assign(q, { turno: 1, shieldAngle: Math.PI, recover: 0, windup: 0, chargeTimer: 0, moveTimer: 99 }); }); return d > 0 ? [] : [`${n} no le entra`]; }),
  'el guardia real gira despacio': () => { const e = motorDe(), q = pon(e, 'guardia_real', 320, 176); e.player.iFrames = 1e6; e.player.x = 220; e.player.y = 168; corre(e, 5); e.player.x = 420; corre(e, 20); const pronto = Math.cos(q.shieldAngle); corre(e, 260, () => { e.player.x = q.x + 100; e.player.y = q.y; }); return (pronto > -.5 || Math.cos(q.shieldAngle) < .8) && `a los 20 cuadros ${pronto.toFixed(2)}, al final ${Math.cos(q.shieldAngle).toFixed(2)}`; },
  'después de atacar baja la alabarda': () => { const e = motorDe(), q = pon(e, 'guardia_real', 200, 176); e.player.iFrames = 1e6; e.player.x = 150; e.player.y = 168; let avisa = 0, baja = 0; corre(e, 420, () => { if (q.telegraph > .3) avisa++; if (q.recover > 0) baja++; }); return (avisa < 12 || baja < 30) && `avisa ${avisa}, baja ${baja}`; },
  'el cisne no se queda quieto': () => { const e = motorDe(), q = pon(e, 'cisne_gala', 420, 176); e.player.iFrames = 1e6; let peor = 1e9, x = q.x, y = q.y, izq = false, der = false; corre(e, 1200, i => { if (i % 60 === 59) { peor = Math.min(peor, Math.hypot(q.x - x, q.y - y)); x = q.x; y = q.y; } izq ||= q.x < CANVAS_WIDTH * .3; der ||= q.x > CANVAS_WIDTH * .6; }); return (peor < 12 || !izq || !der) && `en un segundo se movió ${peor.toFixed(1)}, cruza ${izq && der}`; },
  'el cisne suelta cinco plumas al girar': () => { const e = motorDe(), q = pon(e, 'cisne_gala', 420, 176); e.player.iFrames = 1e6; let avisa = 0, plumas = 0; corre(e, 900, () => { if (q.telegraph > .3) avisa++; const n = e.projectiles.filter(p => !p.friendly).length; if (n >= 5) { plumas = n; return true; } }); return (plumas !== 5 || avisa < 8) && `${plumas} plumas, avisa ${avisa}`; },
  'las plumas pasan por encima de los muebles': () => { const e = motorDe(), q = pon(e, 'cisne_gala', 420, 176), r = currentRoomOf(e); e.player.iFrames = 1e6; for (let y = 2; y < 9; y++) for (let x = 2; x < r.layout[y].length - 2; x++) if (Math.abs(x * TILE_SIZE - e.player.x) > 50 || Math.abs(y * TILE_SIZE - e.player.y) > 50) r.layout[y][x] = OBSTACLE_BASE + 1; let desde = -1, peor = 9, tandas = 0; corre(e, 900, i => { const n = e.projectiles.filter(p => p.type === 'pluma_cisne').length; if (desde < 0 && q.recover > 0 && q.recover < 10) desde = i; if (desde >= 0 && i - desde === 6) { tandas++; peor = Math.min(peor, n); } if (desde >= 0 && i - desde > 60) { desde = -1; e.projectiles.length = 0; } }); return (tandas < 2 || peor < 5) && `${tandas} tandas; en la peor quedan ${peor} de 5`; },
  'la cámara móvil no llama guardias sin parar': () => { const e = motorDe(), c = getContentOf(e); pon(e, 'camara_movil', 420, 176); e.player.iFrames = 1e6; corre(e, 3600, () => { const q = c.enemies[0]; e.player.x = q.x + Math.cos(q.moveAngle) * 60; e.player.y = q.y + Math.sin(q.moveAngle) * 60; for (const o of c.enemies.slice(1)) o.stunned = 1e9; }); return (c.enemies.length < 2 || c.enemies.length > 3) && `hay ${c.enemies.length}`; },
  'la granada cae donde estaba la marca': () => { const e = motorDe(), q = pon(e, 'policia_granadero', 420, 176, { fireCooldown: 40 }); e.player.hp = e.player.maxHp = 9; e.player.x = 260; e.player.y = 168; corre(e, 7); if (!q.blanco) return 'no marca'; const h = e.player.hp; e.player.iFrames = 0; e.player.x = q.blanco.x + 90; corre(e, 36); return e.player.hp < h && 'lastima fuera de la marca'; },
};

/** Cuarenta salas de pelea de los seis pisos, sesenta segundos cada una, con el jugador quieto y a salvo. */
function salas(prueba: Prueba, desde: number) {
  prueba(`diez salas sin atorarse (${desde / 10 + 1} de 4)`, () => {
    const mal: string[] = [];
    for (let i = desde; i < desde + 10; i++) {
      const p = i % 6, e = motorDe('quack_blaster', [], `SALA${i}`); e.map = generateMap(p, e.run.seed); e.contents = new Map(); const ks = [...e.map.rooms].filter(([, r]) => r.type === RoomType.COMBAT), k = ks[i % ks.length][0]; enterRoom(e, k, null); e.state = GameState.PLAYING; e.floorIntroTimer = 0; e.transition.active = false; const c = getContentOf(e);
      const donde = new Map<number, { x: number; y: number; m: number }>();
      for (let f = 0; f < 3600; f++) { e.player.iFrames = 9; e.player.hp = e.player.maxHp; updateEngine(e); if (e.state !== GameState.PLAYING) e.state = GameState.PLAYING; for (const q of c.enemies) { if (!Number.isFinite(q.x + q.y)) { mal.push(`${q.type} se pierde`); break; } if (f % 30 === 0) { const d = donde.get(q.id) ?? { x: q.x, y: q.y, m: 0 }; d.m += Math.hypot(q.x - d.x, q.y - d.y); d.x = q.x; d.y = q.y; donde.set(q.id, d); } if (q.x < 0 || q.y < 0 || q.x + q.size > CANVAS_WIDTH || q.y + q.size > CANVAS_HEIGHT) mal.push(`${q.type} se sale`); } }
      for (const q of c.enemies) if (NUEVOS.includes(q.type) && (donde.get(q.id)?.m ?? 0) < TILE_SIZE) mal.push(`${q.type} se atora en el piso ${p + 1}`);
      if (e.projectiles.length > 160 || c.enemies.length > 14) mal.push(`${e.projectiles.length} balas y ${c.enemies.length} guardias`);
    }
    return mal;
  });
}

export function revisaGuardias(prueba: Prueba) {
  for (const [n, f] of Object.entries(LISTAS)) prueba(n, f);
  for (const [n, f] of Object.entries(JUEGO)) prueba(n, f);
  for (const t of ['caja_fuerte', 'guardia_real', 'cisne_gala', 'gemelo_laser']) prueba(`se le gana con la Pistola Cuac: ${t}`, () => {
    const e = motorDe(), vida = Math.round(ENEMIES[t].hp * floorScale(5, 3).hp); for (let i = 0; i < (t === 'gemelo_laser' ? 2 : 1); i++) pon(e, t, 360, 120 + i * 100, { hp: vida, maxHp: vida }); cierra(e); const s = gana(e, 60); return s > 45 && `tarda ${s} s`;
  });
  for (let i = 0; i < 40; i += 10) salas(prueba, i);
}
