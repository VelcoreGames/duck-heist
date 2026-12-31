// Revisión de la Rosca de Reyes, jugada con el motor de verdad: la fecha, el sorteo, las rebanadas, el guardado y que lo demás siga igual.
// Solo la usa la revisión (?auditoria=1&atraco=1&parte=rosca y &parte=roscamil).
import { conGuardado, corre, guardia, type Prueba } from '../atraco/pruebas';
import { GameState, OBSTACLE_BASE as BASE, ROOM_HEIGHT as H, ROOM_WIDTH as W, RoomType, TILE_SIZE as T } from '../game/constants';
import { createEngine, damageObstacleTile, descendStairs, enterRoom, floorScale, getContentOf, ponEquipo, resumeHeistGame, saveHeistCheckpoint, startDailyChallenge, startEndlessGame, startGame, updateEngine, type GameEngine } from '../game/engine';
import { generateMap, type GameMap } from '../game/mapgen';
import { obstacleMaxHp, rectsOverlap, specialSolidRects } from '../game/worldProps';
import { leer } from '../partida/lectura';
import { TREN } from '../tren/tren';
import { hasMeaningfulLocalProgress } from '../cloud/cloudClient';
import { SKINS } from '../game/data';
import { CAJON_ROSCA, COMPLETA, leeCharola, sanaCharola } from './charola';
import { hayRosca, quedanDias } from './fecha';
import { cercaTamal, cualTrae, FIESTA, fuerzaTuya, HIERVE, lugarOlla, PAUSA, quedaRebanada, REBANADAS, SALEN, POR_AMIGO, salasConRosca, seLlega, TIRAN } from './rosca';

export type Lugar = 'banco' | 'tren';
const PISOS = { banco: [0, 1, 2, 3, 4, 5], tren: [0, 1, 2, 3].map(t => TREN + t) };
const motor = (semilla: string, lugar: Lugar, con: Partial<GameEngine> = {}) => { const l = document.createElement('canvas'), e = createEngine(l, l.getContext('2d')!); e.testing = true; e.metaLevels = {}; e.seedInput = semilla; e.difficulty = 'normal'; if (lugar === 'tren') e.lugar = 'tren'; Object.assign(e, con); return e; };
export const juega = (e: GameEngine) => { e.state = GameState.PLAYING; e.floorIntroTimer = 0; e.transition = { active: false, timer: 0, total: 22, dir: null, targetKey: null }; };
/** Pone la fecha del aparato en ese día. Regresa cómo quitarla. */
export function ponFecha(mes: number, dia: number, anio = 2027): () => void {
  const D = Date, fijo = new D(anio, mes - 1, dia, 12).getTime(); class F extends D { constructor(...a: unknown[]) { super(...(a.length ? a : [fijo]) as [number]); } static now() { return fijo; } }
  (globalThis as { Date: unknown }).Date = F; return () => { (globalThis as { Date: unknown }).Date = D; };
}
/** Con la fecha del aparato en ese día. `f` no puede esperar. */
export function enFecha<X>(mes: number, dia: number, f: () => X, anio = 2027): X { const quita = ponFecha(mes, dia, anio); try { return f(); } finally { quita(); } }
/** Un atraco con rosca, sea el día que sea, en el piso que se pida y ya en juego. */
export function conRosca(semilla = 'ROSCA1', lugar: Lugar = 'banco', piso = PISOS[lugar][0], con: Partial<GameEngine> = {}): GameEngine {
  const e = enFecha(1, 5, () => { const m = motor(semilla, lugar, con); startGame(m); return m; }); if (piso !== e.map.floorIndex) { e.map = generateMap(piso, e.run.seed); e.contents = new Map(); e.seenRoomKeys = []; enterRoom(e, e.map.startKey, null); } juega(e); return e;
}
/** Entra a la primera sala con rebanada. `vacia`: sin guardias y ya ganada. */
export function aLaRosca(e: GameEngine, vacia = true, cual = 0) {
  const k = salasConRosca(e.map, e.run.seed)[cual]; enterRoom(e, k, null); juega(e); const r = e.map.rooms.get(k)!, c = getContentOf(e); r.modifier = undefined; e.player.items = []; e.player.iFrames = 9e9;
  if (vacia) { c.enemies.length = 0; c.pickups.length = 0; r.cleared = true; c.clearCounted = true; c.clearAge = 0; c.dangerEventDone = c.dangerEventStarted = true; c.dangerEventActive = false; } return { k, r, c };
}
const en = (q: { x: number; y: number }) => [Math.floor(q.x / T), Math.floor(q.y / T)];
const rompe = (e: GameEngine, x: number, y: number) => damageObstacleTile(e, e.map.rooms.get(e.currentKey)!, getContentOf(e), x, y, 999);
const usa = (e: GameEngine) => { e.keys[e.bindings.interact] = true; updateEngine(e); e.keys[e.bindings.interact] = false; };
const pon = (e: GameEngine, x: number, y: number) => { e.player.x = x - 7; e.player.y = y - 8; };
/** Junto al mueble, del lado por donde se llega. */
const alLado = (e: GameEngine, q: { x: number; y: number }) => { const va = seLlega(e.map.rooms.get(e.currentKey)!), [x, y] = en(q), [a, b] = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([i, j]) => va.has((y + j) * W + x + i))!; pon(e, (x + a) * T + 16, (y + b) * T + 16); };
/** Lo que hay en una sala, sin la rebanada. */
const adentro = (e: GameEngine) => { const c = getContentOf(e); return JSON.stringify([c.enemies.map(q => [q.type, q.bossType, q.x, q.y, q.hp, q.elite ?? 0]), c.pickups, c.items, c.chest ?? 0, c.shopItems ?? 0, c.pedestal ?? 0, c.choices ?? 0, c.event ?? 0]); };
const plano = (m: GameMap) => JSON.stringify([...m.rooms].map(([k, r]) => [k, r.type, r.doors, r.template ?? '', r.layout]));

const CADA = [['banco', 'el banco'], ['tren', 'el tren']] as const;
/** Lo que tarda: muchos códigos. Las salas que tocan no dependen del ancho, así que en el celular bastan menos. */
export async function revisaRoscaMil(prueba: Prueba) {
  for (const [lugar, n] of CADA) prueba(`rosca, mil códigos de ${n}: siempre ocho, en salas de pelea y nunca dos juntas`, () => {
    const mal: string[] = [], toca = [2, 2, 1, 1, 1, 1];
    for (let i = 0; i < (W === 19 ? 1000 : 250) && mal.length < 6; i++) { let van = 0; PISOS[lugar].forEach((p, j) => { const m = generateMap(p, 'MIL' + i, i % 3 ? null : 'radio'), s = salasConRosca(m, 'MIL' + i); van += s.length;
      if (s.length !== (lugar === 'tren' ? 2 : toca[j]) || new Set(s).size !== s.length) mal.push(`MIL${i} piso ${p}: ${s.length}`); for (const k of s) { const r = m.rooms.get(k)!; if (r.type !== RoomType.COMBAT || r.preso) mal.push(`MIL${i}: en ${r.type}`); } });
      if (van !== REBANADAS) mal.push(`MIL${i}: ${van} en total`); } return mal;
  });
  for (const [lugar, n] of CADA) prueba(`rosca, en ${n} va dentro de un mueble que se rompe y siempre se alcanza`, () => {
    const mal: string[] = []; let hay = 0, espera = 0;
    for (let i = 0; i < 40; i++) for (const p of PISOS[lugar]) { const e = conRosca('ALC' + i, lugar, p); salasConRosca(e.map, e.run.seed).forEach((_, j) => {
      const { k, r, c } = aLaRosca(e, true, j), q = c.rebanada, d = `ALC${i} piso ${p} ${k}`; if (!q) { mal.push(`${d} sin rebanada`); return; } hay++; if (q.en === 'espera') { espera++; return; }
      const [x, y] = en(q), t = r.layout[y][x]; if (q.en !== 'mueble' || t < BASE) mal.push(`${d}: en ${q.en}`); if (obstacleMaxHp(t - BASE) > 30 && r.layout.some((f, b) => f.some((o, a) => o >= BASE && obstacleMaxHp(o - BASE) <= 30 && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => seLlega(r).has((b + j) * W + a + i))))) mal.push(`${d}: en el más duro habiendo otros`);
      rompe(e, x, y); pon(e, T * 1.5, T * 1.5); updateEngine(e); if (c.rebanada?.en !== 'piso' || !seLlega(r).has(en(c.rebanada)[1] * W + en(c.rebanada)[0])) mal.push(`${d}: no se alcanza`); }); }
    if (hay !== 40 * REBANADAS) mal.push(`${hay} rebanadas`); if (espera > hay * .1) mal.push(`${espera} salas sin mueble`); return mal;
  });
}

export async function revisaRosca(prueba: Prueba) {
  // ---- la fecha
  prueba('rosca, solo del 2 al 10 de enero, cualquier año', () => {
    const mal: string[] = []; for (const a of [2027, 2028, 2031]) for (let m = 1; m <= 12; m++) for (let d = 1; d <= 28; d++) if (hayRosca(new Date(a, m - 1, d, 0, 1)) !== (m === 1 && d >= 2 && d <= 10) || hayRosca(new Date(a, m - 1, d, 23, 59)) !== (m === 1 && d >= 2 && d <= 10)) mal.push(`${d}/${m}/${a}`);
    if (quedanDias(new Date(2027, 0, 6)) !== 4 || quedanDias(new Date(2027, 0, 10)) !== 0 || quedanDias(new Date(2027, 0, 11)) !== 0) mal.push('mal contados los días que quedan'); return mal;
  });
  prueba('rosca, el atraco la trae según el día en que empieza', () => {
    const hay = (d: number, lugar: Lugar) => enFecha(1, d, () => { const e = motor('DIA', lugar); startGame(e); return !!e.run.rosca; }), mal: string[] = [];
    for (const [l, n] of CADA) for (const [d, si] of [[1, false], [2, true], [6, true], [10, true], [11, false]] as const) if (hay(d, l) !== si) mal.push(`${d} de enero en ${n}: ${!si}`); return mal;
  });
  prueba('rosca, el Diario y Sin fin no se enteran', () => enFecha(1, 6, () => {
    const d = motor('X', 'banco'), s = motor('X', 'banco'); startDailyChallenge(d); startEndlessGame(s); juega(d); juega(s); if (d.run.rosca || s.run.rosca) return 'traen rosca';
    for (const e of [d, s]) for (const k of [...e.map.rooms.keys()]) { enterRoom(e, k, null); if (getContentOf(e).rebanada) return `rebanada en ${e.gameMode}`; } return null;
  }));
  for (const [lugar, n] of CADA) prueba(`rosca, ${n} trae las mismas salas, guardias y premios con ella y sin ella`, () => {
    // Cada una de corrido: el azar del motor es uno solo.
    const ve = (i: number, mes: number) => enFecha(mes, 5, () => { const e = motor('IGUAL' + i, lugar); startGame(e); const m = plano(e.map); return { hay: !!e.run.rosca, m, c: [...e.map.rooms.keys()].map(k => { enterRoom(e, k, null); return adentro(e); }).join('|') }; });
    for (let i = 0; i < 12; i++) { const con = ve(i, 1), sin = ve(i, 3); if (!con.hay || sin.hay) return 'mal la fecha'; if (con.m !== sin.m) return `otro mapa en IGUAL${i}`; if (con.c !== sin.c) return `otro contenido en IGUAL${i}`; } return null;
  });
  // ---- sacarla y comérsela
  prueba('rosca, romper el mueble la suelta y al pasar encima te la comes: un corazón', () => {
    const e = conRosca(), { c } = aLaRosca(e), [x, y] = en(c.rebanada!), p = e.player; p.hp = 2; pon(e, T * 1.5, T * 1.5); rompe(e, x, y); updateEngine(e); if (c.rebanada?.en !== 'piso') return 'no salió';
    corre(e, 30); if (!c.rebanada) return 'se la comió de lejos'; pon(e, c.rebanada.x, c.rebanada.y); corre(e, 2); if (c.rebanada || p.hp !== 3 || e.run.rosca!.van !== 1) return `vida ${p.hp}, van ${e.run.rosca!.van}`; if (!/^Rebanada 1 de 8\./.test(leer(e).aviso ?? '')) return `avisa: ${leer(e).aviso}`;
    corre(e, 60); return e.run.rosca!.van !== 1 || p.hp !== 3 ? 'se la comió dos veces' : null;
  });
  prueba('rosca, completo da diez migajas y las cuenta en el ticket', () => { const e = conRosca(), { c } = aLaRosca(e), p = e.player, [x, y] = en(c.rebanada!); p.hp = p.maxHp; const m = p.crumbs, s = e.stats.breadStolen; rompe(e, x, y); updateEngine(e); pon(e, c.rebanada!.x, c.rebanada!.y); corre(e, 30); return p.crumbs - m !== 10 || e.stats.breadStolen - s !== 10 || p.hp !== p.maxHp ? `${p.crumbs - m} migajas` : null; });
  prueba('rosca, con la sala limpia sale con Usar sin romper nada; peleando no', () => {
    const e = conRosca(), { r, c } = aLaRosca(e), [x, y] = en(c.rebanada!), p = e.player; p.hp = 1; alLado(e, c.rebanada!); updateEngine(e); const f = leer(e); if (f.cerca?.nombre !== 'Rebanada de rosca') return `cerca dice ${f.cerca?.nombre}`;
    r.cleared = false; usa(e); if (!c.rebanada) return 'salió a media pelea'; r.cleared = true; e.player.interactFlash = 0; usa(e); return c.rebanada || p.hp !== 2 || r.layout[y][x] < BASE ? 'no salió con Usar' : null;
  });
  prueba('rosca, sin mueble donde esconderla sale al piso al ganar la pelea', () => {
    const e = conRosca(), k = salasConRosca(e.map, e.run.seed)[0], r = e.map.rooms.get(k)!; for (const f of r.layout) f.forEach((t, i) => { if (t >= BASE) f[i] = 0; }); const { c } = aLaRosca(e, false); if (c.rebanada?.en !== 'espera') return `quedó en ${c.rebanada?.en}`;
    updateEngine(e); if (c.rebanada.en !== 'espera') return 'salió antes'; c.enemies.length = 0; c.dangerEventDone = c.dangerEventStarted = true; c.dangerEventActive = false; pon(e, T * 1.5, T * 1.5); return corre(e, 200, () => c.rebanada?.en !== 'espera') >= 200 ? 'no salió' : null;
  });
  prueba('rosca, un guardia caído no se la lleva: te espera', () => { const e = conRosca(), { c } = aLaRosca(e), [x, y] = en(c.rebanada!); rompe(e, x, y); e.player.hp = 0; updateEngine(e); if (c.rebanada) pon(e, c.rebanada.x, c.rebanada.y); return c.rebanada ? null : 'se fue sola'; });
  prueba('rosca, con un frenón se resbala junto con su mueble', () => {
    let van = 0; for (let i = 0; i < 80; i++) for (const p of PISOS.tren) { const e = conRosca('FRE' + i, 'tren', p), { r, c } = aLaRosca(e, false), q = c.rebanada!; if (r.techo || q.en !== 'mueble') continue; for (const g of c.enemies) { g.speed = 0; g.fireCooldown = 9e9; g.x = T * 2; g.y = T * 2; g.flying = true; } pon(e, T * 1.5, T * 9.5);
      const [x, y] = en(q), t = r.layout[y][x]; c.suceso = { que: 'frenon', falta: 999, van: 1, avisa: 2, dura: 28, lado: 1 }; const va = () => { for (const g of c.enemies) g.fireCooldown = 9e9; }; corre(e, 2, va); const s = c.suceso.sueltos?.find(o => o.x === x && o.y === y); if (!s) continue; corre(e, 40, va);
      const [a, b] = en(q); if (q.en !== 'mueble' || r.layout[b][a] !== t || a !== x + s.va) return `FRE${i}: su mueble fue de ${x} a ${x + s.va} y ella a ${a}`; if (s.va && ++van === 6) return null; } return `solo ${van} frenones movieron su mueble`;
  });
  // ---- el muñequito
  /** Come rebanadas hasta que salga el muñequito y deja pasar el anuncio. */
  const conCorona = (e: GameEngine) => { const s = e.run.rosca!; for (let i = 0; i < 9 && s.corona === null; i++) come(e); if (s.corona === null) throw new Error('no salió el muñequito'); corre(e, FIESTA + 5); return e; };
  /** Baja de verdad: por una escalera abierta y con todo lo que tarda. */
  const baja = (e: GameEngine) => { const n = e.map.floorIndex + 1; getContentOf(e).stairs = { x: 300, y: 100, unlocked: true, glow: 1 }; descendStairs(e); corre(e, 400, () => e.map.floorIndex === n); if (e.map.floorIndex !== n) throw new Error('no bajó'); juega(e); };
  /** Se come una más, puesta en el piso de la sala donde está. */
  const come = (e: GameEngine) => { const c = getContentOf(e); c.rebanada = { x: e.player.x + 7, y: e.player.y + 8, en: 'piso', cae: 99 }; updateEngine(e); };
  /** La sala donde está, como recién ganada. */
  const gana = (e: GameEngine) => { const r = e.map.rooms.get(e.currentKey)!, c = getContentOf(e); r.cleared = false; c.clearCounted = false; c.clearAge = undefined; c.enemies.length = 0; c.challenge = undefined; c.alarmTimer = undefined; c.pickups.length = 0; corre(e, 3); if (!r.cleared) throw new Error('no se ganó la pelea'); c.items.length = 0; c.pickups.length = 0; };
  const conOlla = (semilla = 'OLLA1', lugar: Lugar = 'banco', con: Partial<GameEngine> = {}) => { const e = conRosca(semilla, lugar, PISOS[lugar][0], con); aLaRosca(e); delete getContentOf(e).rebanada; conCorona(e); for (let i = 0; i < HIERVE; i++) gana(e); corre(e, 60); return e; };
  prueba('muñequito, sale una sola vez, en las primeras cuatro, y siempre en la misma con el mismo código', () => {
    const veces = [0, 0, 0, 0], mal: string[] = []; for (let i = 0; i < 400; i++) { const n = cualTrae('M' + i); if (n < 1 || n > 4 || n !== cualTrae('M' + i)) return `M${i}: ${n}`; veces[n - 1]++; } if (veces.some(v => v < 60)) mal.push(`mal repartido: ${veces}`);
    for (let i = 0; i < 12; i++) { const e = conRosca('SALE' + i); aLaRosca(e); delete getContentOf(e).rebanada; let en1 = 0; for (let j = 1; j <= 8; j++) { const antes = e.run.rosca!.corona; come(e); if (antes === null && e.run.rosca!.corona !== null) { if (en1) mal.push('dos muñequitos'); en1 = j; } corre(e, FIESTA + 2); } if (en1 !== cualTrae(e.run.seed)) mal.push(`SALE${i}: en la ${en1}`); if (e.player.maxHp !== 6) mal.push(`SALE${i}: ${e.player.maxHp} corazones`); } return mal;
  });
  prueba('muñequito, corona, un corazón más y todo espera un segundo', () => {
    const e = conRosca('PAUSA'), { c } = aLaRosca(e), p = e.player; delete c.rebanada; p.hp = 1; while (e.run.rosca!.corona === null) { p.hp = 1; come(e); } if (!p.corona || p.maxHp !== 6 || p.hp !== 6) return `corona ${p.corona}, ${p.hp} de ${p.maxHp}`;
    const f = leer(e); if (!f.muneco?.tuyo) return 'no se anuncia'; guardia(e, 300, 150); const t = e.run.time, n = corre(e, 400, () => e.run.time > t); if (Math.abs(n - PAUSA) > 2) return `esperó ${n} cuadros`; corre(e, FIESTA); return leer(e).muneco ? 'el anuncio se queda' : null;
  });
  prueba('muñequito, la corona sigue al bajar de piso y al guardar', () => conGuardado(() => { const e = conCorona((() => { const m = conRosca('BAJA', 'banco', 0, { testing: false }); aLaRosca(m); delete getContentOf(m).rebanada; return m; })()); baja(e); saveHeistCheckpoint(e, false); const o = motor('', 'banco', { testing: false }); if (!resumeHeistGame(o)) return 'no se reanuda'; return !o.player.corona || o.run.rosca?.corona !== 0 || o.player.maxHp !== 6 ? 'la perdió' : null; }));
  // ---- la olla
  prueba('olla, hierve a la cuarta pelea ganada con la corona puesta, ni antes ni sin ella', () => {
    const s = conRosca('SINCORONA'); aLaRosca(s); delete getContentOf(s).rebanada; for (let i = 0; i < 6; i++) gana(s); corre(s, 60); if (s.run.rosca!.calor || getContentOf(s).olla) return 'se calienta sin muñequito';
    const e = conRosca('CALOR'); aLaRosca(e); delete getContentOf(e).rebanada; conCorona(e); for (let i = 1; i <= HIERVE; i++) { gana(e); if (e.run.rosca!.calor !== i || leer(e).rosca?.olla !== i) return `tras ${i} peleas va en ${e.run.rosca!.calor}`; corre(e, 60); if (!!getContentOf(e).olla !== (i === HIERVE)) return `con ${i} peleas ${getContentOf(e).olla ? 'ya salió' : 'no sale'}`; }
    for (let i = 0; i < 3; i++) gana(e); return e.run.rosca!.calor !== HIERVE ? 'calienta otra sin abrir la primera' : null;
  });
  prueba('olla, se abre con Usar, sube media sirena y salen tres tamales a la mano', () => {
    const e = conOlla(), c = getContentOf(e), o = c.olla!, a = e.alert; pon(e, T * 1.5, T * 1.5); usa(e); if (o.abre !== undefined) return 'se abrió de lejos'; pon(e, o.x, o.y + 10); updateEngine(e); if (leer(e).cerca?.nombre !== 'Olla de tamales') return `cerca dice ${leer(e).cerca?.nombre}`; usa(e); if (o.abre === undefined) return 'no se abrió'; if (e.alert - a !== 10) return `la alerta subió ${e.alert - a}`; if (e.run.rosca!.calor || e.run.rosca!.ollas !== 1) return 'la olla no se vació';
    corre(e, SALEN + 2); const mal: string[] = []; for (let k = 0; k < 3; k++) { pon(e, o.x + o.tres[k][0], o.y + o.tres[k][1]); if (cercaTamal(e, o) !== k) mal.push(`el ${k} no se alcanza`); if (leer(e).cerca?.id !== 'tamal' + k) mal.push(`la tarjeta del ${k} dice ${leer(e).cerca?.id}`); } return mal;
  });
  const conTamal = (k: number, antes?: (e: GameEngine) => void) => { const e = conOlla(), o = getContentOf(e).olla!; pon(e, o.x, o.y + 10); usa(e); corre(e, SALEN + 2); antes?.(e); pon(e, o.x + o.tres[k][0], o.y + o.tres[k][1]); e.player.vx = e.player.vy = 0; usa(e); return { e, o, p: e.player }; };
  prueba('tamal verde, un corazón; con la vida completa no se gasta', () => { const { p, o } = conTamal(0, e => { e.player.hp = 2; }); if (p.hp !== 3 || o.tomado !== 0) return `quedó en ${p.hp}`; const l = conTamal(0); return l.o.tomado !== undefined || !/completa/.test(leer(l.e).aviso ?? '') ? 'se gastó de más' : null; });
  prueba('tamal rojo, 25 % más hasta ganar la siguiente pelea', () => {
    const { e, p, o } = conTamal(1); if (o.tomado !== 1 || fuerzaTuya(p) !== p.damageMultiplier * 1.25) return 'no pega más'; const c = getContentOf(e);
    // El menor de quince tiros: así un golpe crítico no engaña.
    const mide = (con: boolean) => Math.min(...Array.from({ length: 15 }, () => { p.picante = con || undefined; p.weapons = [{ ...p.weapons[0]! }, null]; p.items = []; p.fireCooldown = 0; e.projectiles = []; c.enemies.length = 0; e.map.rooms.get(e.currentKey)!.cleared = false; const g = guardia(e, p.x + 90, p.y); e.mouseX = g.x + 8; e.mouseY = g.y + 8; e.mouseDown = true; updateEngine(e); e.mouseDown = false; const d = e.projectiles.find(q => q.friendly)?.damage ?? 0; corre(e, 25); return d; }));
    const a = mide(false), b = mide(true); if (!a || Math.abs(b / a - 1.25) > .001) return `pega ${a} y con chile ${b}`; p.picante = true; gana(e); return p.picante ? 'no se le acaba' : null;
  });
  prueba('tamal de dulce, un escudo que aguanta', () => { const { p, o } = conTamal(2); return o.tomado !== 2 || p.shield !== 1 ? `escudo ${p.shield}` : null; });
  prueba('olla, uno por persona: los otros dos se guardan', () => { const { e, o, p } = conTamal(2); corre(e, 30); pon(e, o.x + o.tres[1][0], o.y + o.tres[1][1]); usa(e); return p.picante || o.tomado !== 2 ? 'se comió dos' : leer(e).cerca?.clase === 'tamal' ? 'la tarjeta sigue' : null; });
  prueba('olla, si te vas sin abrirla te la encuentras en la que sigue; abierta se queda', () => {
    const e = conOlla(), a = e.currentKey, b = salasConRosca(e.map, e.run.seed)[1], limpia = (k: string) => { enterRoom(e, k, null); juega(e); const c = getContentOf(e), r = e.map.rooms.get(k)!; delete c.rebanada; c.enemies.length = 0; c.items.length = 0; r.modifier = undefined; r.cleared = true; c.clearCounted = true; c.clearAge = 99; c.dangerEventDone = c.dangerEventStarted = true; corre(e, 60); return c; };
    const d = limpia(b); if (!d.olla || e.contents.get(a)!.olla) return 'no te siguió o quedaron dos'; const t = [...e.map.rooms].find(([, r]) => r.type === RoomType.SHOP)![0]; if (limpia(t).olla) return 'salió en la tienda'; enterRoom(e, b, null); juega(e); pon(e, d.olla.x, d.olla.y + 10); usa(e); limpia(a); return !e.contents.get(b)!.olla || e.contents.get(a)!.olla ? 'la abierta no se quedó en su lugar' : null;
  });
  for (const [lugar, n] of CADA) prueba(`olla, en ${n} siempre cabe sin tapar puertas, cofres ni escaleras`, () => {
    const mal: string[] = []; let hay = 0; for (let i = 0; i < 10; i++) for (const p of PISOS[lugar]) { const e = conRosca('CABE' + i, lugar, p); for (const [k, r] of e.map.rooms) { if (![RoomType.START, RoomType.COMBAT, RoomType.CHALLENGE, RoomType.MINIBOSS, RoomType.SUBBOSS].includes(r.type) || r.preso) continue; enterRoom(e, k, null); const c = getContentOf(e), o = lugarOlla(r, c), va = seLlega(r), d = `CABE${i} piso ${p} ${r.type} ${k}`; hay++;
      for (const [x, y] of [[0, 0], ...o.tres].map(([a, b]) => [o.x + a, o.y + b])) if (!va.has(Math.floor(y / T) * W + Math.floor(x / T))) mal.push(`${d}: no se llega`); const caja = { x: o.x - 16, y: o.y - 14, w: 32, h: 28 }; if (specialSolidRects(r.type, c).some(q => rectsOverlap(caja.x, caja.y, caja.w, caja.h, q))) mal.push(`${d}: encima de algo`); } } return mal.length ? mal : hay < 40 ? `solo ${hay} salas` : null;
  });
  prueba('olla, una por piso: la que sigue se calienta al bajar, y la que no abriste cuenta para donde la abras', () => {
    const e = conOlla('UNAPORPISO'), abre = () => { const c = getContentOf(e); if (!c.olla) return false; pon(e, c.olla.x, c.olla.y + 10); usa(e); return c.olla.abre !== undefined; }, sigue = () => { baja(e); aLaRosca(e); delete getContentOf(e).rebanada; };
    if (!abre()) return 'no se abrió la primera'; for (let i = 0; i < HIERVE + 2; i++) gana(e); corre(e, 60); if (e.run.rosca!.calor || leer(e).rosca?.olla !== -1) return `en el mismo piso se vuelve a calentar: ${e.run.rosca!.calor}`;
    sigue(); if (leer(e).rosca?.olla !== 0) return `al bajar dice ${leer(e).rosca?.olla}`; for (let i = 0; i < HIERVE; i++) gana(e); corre(e, 60); if (!getContentOf(e).olla) return 'en el segundo piso no hierve';
    sigue(); corre(e, 60); gana(e); corre(e, 60); if (!abre()) return 'la que no abriste no bajó contigo'; for (let i = 0; i < HIERVE; i++) gana(e); return e.run.rosca!.calor || e.run.rosca!.ollas !== 2 ? 'dos en el mismo piso' : null;
  });
  prueba('corona, los guardias y los jefes tiran más seguido mientras alguien la trae', () => {
    const mal: string[] = []; for (const dif of ['easy', 'normal', 'hard', 'mad'] as const) for (const [lugar, p] of [['banco', 0], ['banco', 4], ['tren', PISOS.tren[1]]] as [Lugar, number][]) {
      const e = conRosca('SEGUIDO', lugar, p, { difficulty: dif }), s = e.run.rosca!, mide = (con: boolean) => { s.corona = con ? 0 : null; updateEngine(e); return [floorScale(p, 2).fire, floorScale(p, 2).hp]; }, [a, vida] = mide(false), [b, vida2] = mide(true);
      if (Math.abs(b / a - TIRAN[dif]) > .001) mal.push(`${dif} ${lugar} ${p}: ${(b / a).toFixed(3)}`); ponEquipo(4); const entre4 = mide(true)[0] / a; ponEquipo(1); if (Math.abs(entre4 - TIRAN[dif] - 3 * POR_AMIGO) > .001) mal.push(`${dif} entre cuatro: ${entre4.toFixed(3)}`); if (vida !== vida2) mal.push('aguantan distinto'); s.corona = 0; const k = [...e.map.rooms].filter(([k, r]) => r.type === RoomType.COMBAT && k !== e.currentKey)[1][0]; enterRoom(e, k, null); mide(false); if (floorScale(p, 2).fire !== a) mal.push('se queda sin corona');
    } const l = conRosca('LIBRE'); l.run.rosca = undefined; updateEngine(l); return floorScale(0, 2).fire !== (() => { const e = conRosca('LIBRE'); updateEngine(e); return floorScale(0, 2).fire; })() ? 'cambia sin corona' : mal;
  });
  prueba('olla, ni con el jefe ni en la fuga', () => { const e = conRosca('JEFE'); aLaRosca(e); delete getContentOf(e).rebanada; conCorona(e); e.run.rosca!.calor = HIERVE; const k = e.map.bossKey, r = e.map.rooms.get(k)!; enterRoom(e, k, null); juega(e); getContentOf(e).enemies.length = 0; r.cleared = true; getContentOf(e).clearAge = 99; corre(e, 60); return getContentOf(e).olla ? 'salió con el jefe' : null; });
  // ---- lo que se ve
  prueba('rosca, huele al entrar y se cuenta al empezar', () => {
    const e = enFecha(1, 5, () => { const m = motor('ROSCA1', 'banco'); startGame(m); return m; }); for (let i = 0; i < 400 && e.state !== GameState.PLAYING; i++) updateEngine(e); updateEngine(e); if (leer(e).aviso !== 'Hoy hay rosca: ocho rebanadas escondidas.') return `al empezar: ${leer(e).aviso}`;
    const { k, r, c } = aLaRosca(e, false); if (leer(e).letrero !== 'Huele a rosca') return `letrero: ${leer(e).letrero}`; if (!quedaRebanada(e, k)) return 'el mapa no la marca'; r.cleared = true; c.enemies.length = 0; if (leer(e).rosca?.van !== 0) return 'no sale la cuenta'; delete c.rebanada; return quedaRebanada(e, k) ? 'la marca se queda' : null;
  });
  prueba('rosca, la cuenta no estorba peleando y sin rosca no sale', () => { const e = conRosca(); aLaRosca(e, false); updateEngine(e); if (leer(e).rosca) return 'sale peleando'; const o = enFecha(3, 5, () => { const m = motor('ROSCA1', 'banco'); startGame(m); return m; }); juega(o); return leer(o).rosca ? 'sale sin rosca' : null; });
  // ---- el guardado
  prueba('rosca, guardar y seguir la conserva, aunque ya sea día 11', () => conGuardado(() => {
    const e = conRosca('GUARDA', 'banco', 0, { testing: false }), { k, c } = aLaRosca(e), antes = JSON.stringify(c.rebanada); e.run.rosca!.van = 1; saveHeistCheckpoint(e, false);
    return enFecha(1, 11, () => { const o = motor('', 'banco', { testing: false }); if (!resumeHeistGame(o)) return 'no se reanuda'; if (o.run.rosca?.van !== 1 || JSON.stringify(o.contents.get(k)?.rebanada) !== antes) return 'perdió su rebanada'; juega(o); descendStairs(o); for (let i = 0; i < 400 && o.map.floorIndex === 0; i++) updateEngine(o); const s = salasConRosca(o.map, o.run.seed)[0]; enterRoom(o, s, null); return getContentOf(o).rebanada ? null : 'el piso que sigue ya no trae'; });
  }));
  prueba('rosca, un atraco de antes sigue igual aunque ya sea día 2', () => conGuardado(() => {
    enFecha(1, 1, () => { const e = motor('ANTES', 'banco', { testing: false }); startGame(e); juega(e); saveHeistCheckpoint(e, false); }); return enFecha(1, 2, () => { const o = motor('', 'banco', { testing: false }); if (!resumeHeistGame(o)) return 'no se reanuda'; juega(o); for (const k of [...o.map.rooms.keys()]) { enterRoom(o, k, null); if (getContentOf(o).rebanada) return 'le salió rosca'; } return o.run.rosca ? 'trae rosca' : null; });
  }));
  prueba('rosca, seguir en una pantalla de otra medida: se queda en su mueble o donde se alcance', () => conGuardado(() => {
    const mal: string[] = []; let en1 = 0; for (let i = 0; i < 24; i++) for (const ancho of [19, 23].filter(a => a !== W)) {
      const e = conRosca('ANCHO' + i, 'banco', 0, { testing: false }), { k, r, c } = aLaRosca(e); saveHeistCheckpoint(e, false); const g = JSON.parse(localStorage.getItem('duckheist_heist_checkpoint')!), dx = Math.round((ancho - W) / 2);
      // Lo guardado, como si viniera de una pantalla de ese ancho: las orillas se recortan o se rellenan de piso.
      for (const [, o] of g.map.rooms) o.layout = o.layout.map((f: number[], y: number) => Array.from({ length: ancho }, (_, x) => x === 0 || x === ancho - 1 || y === 0 || y === H - 1 ? 1 : f[x - dx] > 2 ? f[x - dx] : 0)); for (const [, q] of g.contents) if (q.rebanada) q.rebanada.x = Math.max(T * 1.5, Math.min((ancho - 1.5) * T, q.rebanada.x + dx * T));
      localStorage.setItem('duckheist_heist_checkpoint', JSON.stringify(g)); const o = motor('', 'banco', { testing: false }); if (!resumeHeistGame(o)) return 'no se reanuda'; juega(o); const q = o.contents.get(k)?.rebanada; if (!q) { mal.push(`ANCHO${i}: se perdió`); continue; } o.player.iFrames = 9e9; pon(o, T * 1.5, T * 1.5); updateEngine(o); const s = o.map.rooms.get(k)!, [x, y] = en(q); if (q.en === 'mueble') { en1++; if (s.layout[y][x] < BASE) mal.push(`ANCHO${i}: fuera de su mueble`); } else if (!seLlega(s).has(y * W + x)) mal.push(`ANCHO${i}: no se alcanza`); void r; void c;
    } if (en1 < 12) mal.push(`solo ${en1} siguieron en su mueble`); return mal;
  }));
  // ---- la charola de la guarida
  const cajon = (van: number, anio = 2027, ganada = false) => localStorage.setItem(CAJON_ROSCA, JSON.stringify({ anio, van, ganada })), hay = () => JSON.parse(localStorage.getItem(CAJON_ROSCA) ?? 'null');
  const DE_VERDAD = { testing: false }, prueboUna = (e: GameEngine) => { aLaRosca(e); come(e); };
  prueba('charola, cada rebanada se queda aunque pierdas', () => conGuardado(() => enFecha(1, 5, () => {
    const e = conRosca('CHAROLA', 'banco', 0, DE_VERDAD); if (hay()) return 'hay cajón sin comer nada'; prueboUna(e); if (hay()?.van !== 1 || hay().anio !== 2027 || hay().ganada) return JSON.stringify(hay());
    e.player.iFrames = 0; e.player.hp = 0; corre(e, 5); return leeCharola().van === 1 ? null : 'se perdió con el atraco';
  })));
  prueba('charola, cerrar el juego después de comer no la repite', () => conGuardado(() => enFecha(1, 5, () => {
    const e = conRosca('CHAROLA', 'banco', 0, DE_VERDAD); prueboUna(e); const o = motor('', 'banco', DE_VERDAD); if (!resumeHeistGame(o)) return 'no se reanuda'; if (o.run.rosca?.van !== 1) return `sigue con ${o.run.rosca?.van}`; return getContentOf(o).rebanada ? 'la rebanada volvió' : null;
  })));
  prueba('charola, con doce se completa una sola vez y deja su ropa', () => conGuardado(() => enFecha(1, 5, () => {
    cajon(COMPLETA - 1); const e = conRosca('COMPLETA', 'banco', 0, DE_VERDAD); if (e.unlockedSkins.includes('rosca')) return 'ya tenía la ropa'; e.run.rosca!.van = 5; e.run.rosca!.corona = 0; prueboUna(e); const s = e.run.rosca!;
    if (hay().van !== COMPLETA || !hay().ganada || !s.completa || !e.unlockedSkins.includes('rosca')) return `${JSON.stringify(hay())} ${s.completa}`; if (!/Completaste la rosca/.test(leer(e).aviso ?? '')) return `dice «${leer(e).aviso}»`;
    delete s.completa; e.toastTimer = 0; const c = getContentOf(e); c.rebanada = { x: 200, y: 200, en: 'piso' } as typeof c.rebanada; pon(e, 200, 200); updateEngine(e); return s.completa || hay().van !== COMPLETA ? 'se completó dos veces' : createEngineDe().unlockedSkins.includes('rosca') ? null : 'la ropa se perdió al abrir otra vez';
  })));
  prueba('charola, si la doce trae el muñequito se dicen las dos cosas, una tras otra', () => conGuardado(() => enFecha(1, 5, () => {
    cajon(COMPLETA - 1); const e = conRosca('COMPLETA', 'banco', 0, DE_VERDAD); e.run.rosca!.van = cualTrae(e.run.seed) - 1; prueboUna(e); const s = e.run.rosca!; if (s.corona !== 0 || !s.completa) return `corona ${s.corona}, completa ${s.completa}`;
    if (/Completaste/.test(leer(e).aviso ?? '') || !leer(e).muneco) return 'se encima con el muñequito'; corre(e, FIESTA + 5); return /Completaste la rosca/.test(leer(e).aviso ?? '') ? null : `después dice «${leer(e).aviso}»`;
  })));
  prueba('charola, cada año empieza vacía y la ropa se queda', () => conGuardado(() => {
    cajon(7); if (enFecha(1, 5, () => leeCharola().van) !== 7) return 'no lee la de este año'; const o = enFecha(1, 3, () => leeCharola(), 2028); if (o.van || o.ganada) return `en 2028: ${JSON.stringify(o)}`;
    cajon(COMPLETA, 2027, true); return enFecha(1, 3, () => { const v = leeCharola(), e = conRosca('OTRO', 'banco', 0, DE_VERDAD); return v.van || !v.ganada ? JSON.stringify(v) : e.unlockedSkins.includes('rosca') ? null : 'perdió la ropa'; }, 2028);
  }));
  prueba('charola, un cajón dañado no rompe nada', () => conGuardado(() => {
    const mal: string[] = []; for (const [raro, van] of [['{', 0], ['null', 0], ['[]', 0], ['"x"', 0], ['{"anio":2027,"van":-3}', 0], ['{"anio":2027,"van":"9"}', 0], ['{"anio":2027,"van":4.7}', 4], ['{"anio":2027,"van":99}', COMPLETA]] as const) { localStorage.setItem(CAJON_ROSCA, raro); const v = enFecha(1, 5, () => leeCharola()); if (v.van !== van) mal.push(`${raro}: ${v.van}`); }
    if (sanaCharola({ van: 3, ganada: 'sí' }).ganada) mal.push('gana la ropa con un dato raro'); return mal;
  }));
  prueba('charola, cuenta como avance que hay que cuidar al entrar a la cuenta', () => conGuardado(() => { if (hasMeaningfulLocalProgress()) return 'vacío ya cuenta'; cajon(0); if (hasMeaningfulLocalProgress()) return 'sin rebanadas cuenta'; cajon(1); return hasMeaningfulLocalProgress() ? null : 'una rebanada no cuenta'; }));
  prueba('charola, las pruebas del juego no le ponen nada', () => conGuardado(() => { const e = conRosca('CHAROLA'); prueboUna(e); return hay() ? JSON.stringify(hay()) : e.run.rosca!.van === 1 ? null : 'no se la comió'; }));
  prueba('charola, la ropa no se vende', () => { const s = SKINS.filter(q => q.temporada); return s.length !== 1 || s[0].id !== 'rosca' || !s[0].gana || s[0].cost ? JSON.stringify(s.map(q => q.id)) : null; });
}
const createEngineDe = () => motor('', 'banco', { testing: false });
