// La celda y el rescate, con los mapas y el motor de verdad. Solo los usa la revisión (?auditoria=1&atraco=1).
import { conGuardado, corre, guardia } from '../atraco/pruebas';
import { CANVAS_HEIGHT, CANVAS_WIDTH, DIR_VECTORS, DIRS, GameState, OBSTACLE_BASE, OPPOSITE, ROOM_WIDTH, RoomType, TILE_SIZE as T, type Dir } from '../game/constants';
import { boxBlocked, currentRoomOf, damagePlayer, enterRoom, getContentOf, resumeHeistGame, saveHeistCheckpoint, startDailyChallenge, startEndlessGame, type GameEngine } from '../game/engine';
import { roomStatus, visibleRoomKeys } from '../game/floorMap';
import { specialRoomLocked } from '../game/keyAccess';
import { generateMap, key, validateMap, type GameMap, type MapRoom } from '../game/mapgen';
import { aviso, leer } from '../partida/lectura';
import { ALCANCE_JAULA, cuerpoJaula, lejosDeJaula, sitioJaula } from './celda';
import { BANDA, BANDA_DESDE, compa, libera, type Quien } from './banda';
import { baja } from './revisaHabilidades';
import { con, enFecha, motor, type Casos } from './revisaBanda';

const PRESOS = BANDA.filter(c => c.piso !== null).map(c => [c.piso!, c.id] as const);
const mapas = (n: number) => PRESOS.flatMap(([piso, quien]) => Array.from({ length: n }, (_, i) => ({ piso, quien, s: 'CELDA' + i, m: generateMap(piso, 'CELDA' + i, quien) })));
const celdas = (m: GameMap) => [...m.rooms].filter(([, r]) => r.preso);
/** Hasta dónde se llega desde la entrada sin gastar llaves ni encontrar la sala secreta. */
function sinLlaves(m: GameMap) {
  const visto = new Map([[m.startKey, 0]]), cola = [m.startKey];
  for (const k of cola) { const s = m.rooms.get(k)!; for (const d of s.doors) { const o = key(s.gx + DIR_VECTORS[d].x, s.gy + DIR_VECTORS[d].y), r = m.rooms.get(o); if (r && !visto.has(o) && !specialRoomLocked(r) && r.type !== RoomType.SECRET) { visto.set(o, visto.get(k)! + 1); cola.push(o); } } }
  return visto;
}
/** Un atraco parado en la puerta de la celda de ese piso. `limpia`: ya sin guardias. */
function enCelda(quien: Quien, { limpia = true, s = 'CELDA1', cambios = {} as Partial<GameEngine>, juega = 'pollito' as Quien } = {}) {
  const e = con(juega, cambios), piso = compa(quien).piso!; e.map = generateMap(piso, s, quien); e.contents = new Map(); e.run.floorReached = piso + 1;
  const [k, r] = celdas(e.map)[0]; enterRoom(e, k, OPPOSITE[r.doors[0]]); e.state = GameState.PLAYING; e.floorIntroTimer = 0; e.transition.active = false; const c = getContentOf(e);
  if (limpia) { c.enemies.length = 0; c.dangerEventDone = true; r.cleared = true; c.clearCounted = true; } return { e, r, c, k };
}
const TECLA: Record<Dir, string> = { N: 'w', S: 's', W: 'a', E: 'd' };
/** Camina derecho desde la puerta hasta poder abrir. Devuelve si llegó. */
function llega(e: GameEngine, r: MapRoom) { const j = getContentOf(e).jaula!, t = TECLA[OPPOSITE[r.doors[0]]]; for (let i = 0; i < 400; i++) { if (lejosDeJaula(e.player, j) < ALCANCE_JAULA) { e.keys = {}; return true; } e.keys[t] = true; corre(e, 1); } e.keys = {}; return false; }
const aprieta = (e: GameEngine) => { e.keys[e.bindings.interact] = true; corre(e, 1); e.keys[e.bindings.interact] = false; };
const regalos = (e: GameEngine) => getContentOf(e).pickups.map(p => p.type).filter(t => ['baguette', 'torta', 'bank_key'].includes(t)).join();
const liberadosEn = () => JSON.parse(localStorage.getItem('duckheist_banda') ?? '{}').liberados?.join() ?? '';

export const CELDA: Casos = {
  'cada piso con preso tiene una sola celda, en un callejón y sin llave': () => mapas(60).flatMap(({ piso, quien, s, m }) => {
    const l = celdas(m), donde = `piso ${piso + 1} ${s}`; if (l.length !== 1) return [`${donde}: ${l.length} celdas`]; const [k, r] = l[0], libre = generateMap(piso, s);
    const vecinas = DIRS.filter(d => m.rooms.has(key(r.gx + DIR_VECTORS[d].x, r.gy + DIR_VECTORS[d].y))).length, paso = sinLlaves(m), malo = validateMap(m), w = DIR_VECTORS[r.doors[0]], mama = m.rooms.get(key(r.gx + w.x, r.gy + w.y))!;
    return [r.preso !== quien && `${donde}: preso ${r.preso}`, r.type !== RoomType.COMBAT && `${donde}: ${r.type}`, (r.doors.length !== 1 || vecinas !== 1) && `${donde}: ${r.doors.length} puertas y ${vecinas} vecinas`, Math.abs(r.gx) + Math.abs(r.gy) <= 1 && `${donde}: pegada a la entrada`,
      !paso.has(k) && `${donde}: hace falta una llave`, r.distance !== mama.distance + 1 && `${donde}: dice estar a ${r.distance} y su vecina a ${mama.distance}`, !!r.modifier && `${donde}: con ${r.modifier}`, malo.length > 0 && `${donde}: ${malo[0]}`, m.rooms.get(m.bossKey)?.distance !== libre.rooms.get(libre.bossKey)?.distance && `${donde}: el jefe se movió`];
  }),
  'el resto del piso queda idéntico': () => mapas(60).map(({ piso, s, m }) => {
    const debe = JSON.stringify([...generateMap(piso, s).rooms]), nulo = JSON.stringify([...generateMap(piso, s, null).rooms]), [k, r] = celdas(m)[0] ?? []; if (!r) return `${s}: sin celda`; const d = r.doors[0], v = DIR_VECTORS[d], mama = m.rooms.get(key(r.gx + v.x, r.gy + v.y))!;
    const quedo = JSON.stringify([...m.rooms].filter(([q]) => q !== k).map(([q, o]) => [q, o === mama ? { ...o, doors: o.doors.filter(x => x !== OPPOSITE[d]) } : o])); return (quedo !== debe || nulo !== debe) && `piso ${piso + 1} ${s}: cambió algo más`;
  }),
  'la misma semilla da la misma celda': () => mapas(8).filter(({ piso, quien, s, m }) => JSON.stringify([...generateMap(piso, s, quien).rooms]) !== JSON.stringify([...m.rooms])).map(({ s }) => s),
  'ningún mueble estorba la jaula ni sale otra vez la sala de junto': () => mapas(40).flatMap(({ piso, s, m }) => {
    const [, r] = celdas(m)[0], q = cuerpoJaula(sitioJaula(r)), d = r.doors[0], v = DIR_VECTORS[d], mama = m.rooms.get(key(r.gx + v.x, r.gy + v.y))!, choca: string[] = [];
    r.layout.forEach((f, y) => f.forEach((t, x) => { if (t >= OBSTACLE_BASE && x * T < q.x + q.w - 5 && x * T + T > q.x + 5 && y * T < q.y + q.h && y * T + T > q.y - 6) choca.push(`${x},${y}`); }));
    return [choca.length > 0 && `piso ${piso + 1} ${s}: mueble en ${choca}`, r.template?.split('/')[0] === mama.template?.split('/')[0] && `piso ${piso + 1} ${s}: ${r.template} junto a sí misma`, r.layout.flat().filter(t => t >= OBSTACLE_BASE).length < 6 && `piso ${piso + 1} ${s}: casi sin muebles`];
  }),
  'a la jaula se llega caminando desde la puerta': () => conGuardado(() => { const lados = new Set<string>(), mal: string[] = []; for (const [, quien] of PRESOS) for (let i = 0; i < 9; i++) { const { e, r } = enCelda(quien, { s: 'PASO' + i }); lados.add(r.doors[0]); if (!llega(e, r)) mal.push(`${quien} PASO${i}: puerta ${r.doors[0]}, se quedó en ${Math.round(e.player.x)},${Math.round(e.player.y)}`); } return [...mal, lados.size < 4 && `solo se probaron puertas ${[...lados]}`]; }),
  'la jaula es sólida y nadie nace adentro': () => conGuardado(() => PRESOS.flatMap(([, quien]) => Array.from({ length: 9 }, (_, i) => {
    const { e, r, c } = enCelda(quien, { limpia: false, s: 'PASO' + i }), q = cuerpoJaula(c.jaula!), dentro = c.enemies.find(g => !g.flying && g.x < q.x + q.w && g.x + g.size > q.x && g.y < q.y + q.h && g.y + g.size > q.y); if (c.enemies.length < 3) return `${quien} PASO${i}: ${c.enemies.length} guardias`;
    return dentro ? `${quien} PASO${i}: ${dentro.type} nació en la jaula` : !boxBlocked(r, q.x + q.w / 2 - 7, q.y + q.h / 2 - 8, 14, 16) && `${quien} PASO${i}: se atraviesa` || e.player.hp <= 0 && 'cayó';
  }))),
};

export const RESCATE: Casos = {
  'al entrar por primera vez dice a quién tienen': () => conGuardado(() => PRESOS.flatMap(([, quien]) => { const { e, k } = enCelda(quien, { limpia: false }), dice = aviso(e.toast); getContentOf(e).enemies.length = 0; e.toast = ''; e.toastTimer = 0; enterRoom(e, e.map.startKey, null); enterRoom(e, k, null); return [dice !== `Aquí tienen a ${compa(quien).nombre}. Acaba con los guardias.` && `${quien}: dice «${dice}»`, /tienen a/.test(aviso(e.toast)) && `${quien}: lo repite al volver`]; })),
  'no se abre mientras haya guardias': () => conGuardado(() => {
    const { e, r, c } = enCelda('radio', { limpia: false, cambios: { testing: false } }), j = c.jaula!; c.enemies.length = 0; guardia(e, CANVAS_WIDTH / 2 + 60, 60); const v = DIR_VECTORS[r.doors[0]]; e.player.x = j.x + v.x * 36 - 7; e.player.y = j.y - 13 + v.y * 36 - 8;
    const f = leer(e).cerca; e.toast = ''; aprieta(e); const dijo = aviso(e.toast), cerrada = j.abierta, sigue = liberadosEn(); c.enemies.length = 0; corre(e, 30); r.cleared = true; const g = leer(e).cerca; aprieta(e);
    return [!!f && `peleando sale la tarjeta «${f.nombre}»`, dijo !== 'Primero acaba con los guardias.' && `al intentarlo dice «${dijo}»`, cerrada !== 0 && 'se abrió', sigue !== '' && 'lo liberó', g?.accion !== 'Abrir' && `ya limpia ofrece ${g?.accion}`, g?.nombre !== 'Jaula de Radio' && `dice ${g?.nombre}`, !j.abierta && 'limpia no abre'];
  }),
  'al abrir cuenta en ese momento y morir después no lo quita': () => conGuardado(() => {
    const { e, r } = enCelda('bolillo', { cambios: { testing: false } }), antes = liberadosEn(); llega(e, r); aprieta(e); const ya = liberadosEn(); e.player.hp = .5; e.player.iFrames = 0; damagePlayer(e, 3, 'projectile'); corre(e, 400);
    return [antes !== '' && 'ya estaba libre', ya !== 'bolillo' && `quedó guardado ${ya || 'nada'}`, e.state !== GameState.GAME_OVER && `no terminó: ${e.state}`, motor().banda.liberados.join() !== 'bolillo' && 'se perdió al morir', e.run.liberados?.join() !== 'bolillo' && `el ticket dice ${e.run.liberados}`];
  }),
  'cada quien deja su regalo y lo dice': () => conGuardado(() => PRESOS.flatMap(([, quien]) => {
    const { e, r } = enCelda(quien); llega(e, r); const llaves = e.player.bankKeys, vistas = visibleRoomKeys(e).size; e.player.hp = 1; aprieta(e); const dijo = aviso(e.toast), deja = regalos(e), g = getContentOf(e).pickups.find(p => ['baguette', 'torta', 'bank_key'].includes(p.type));
    const debe = { radio: '', bolillo: 'baguette', tupper: 'torta', ganzua: 'bank_key', pollito: '' }[quien], todas = [...e.map.rooms.values()].filter(q => q.type !== RoomType.SECRET).length;
    const mal = [deja !== debe && `${quien}: dejó ${deja || 'nada'}`, !dijo.startsWith(`Liberaste a ${compa(quien).nombre}.`) && `${quien}: dice «${dijo}»`, quien === 'radio' && (vistas >= todas || visibleRoomKeys(e).size < todas) && `radio: de ${vistas} salas pasó a ${visibleRoomKeys(e).size} de ${todas}`, [...e.map.rooms.values()].some(q => q.type === RoomType.SECRET && q.revealed) && `${quien}: enseñó la sala secreta`];
    if (g) { if (boxBlocked(r, g.x - 7, g.y - 8, 14, 16)) mal.push(`${quien}: el regalo quedó encerrado`); corre(e, 100); e.player.x = g.x - 7; e.player.y = g.y - 8; corre(e, 30); if (quien === 'ganzua' ? e.player.bankKeys !== llaves + 1 : e.player.hp < 2) mal.push(`${quien}: no se pudo tomar`); }
    return mal;
  })),
  'mientras sale, ninguna tarjeta lo tapa y el regalo se llama igual que en su tarjeta': () => conGuardado(() => (['bolillo', 'tupper'] as Quien[]).flatMap(quien => {
    const { e, r } = enCelda(quien); llega(e, r); aprieta(e); const dijo = aviso(e.toast), tapa: string[] = []; corre(e, 100, () => { const q = leer(e).cerca; if (q) tapa.push(q.nombre); }); corre(e, 60); const luego = leer(e).cerca;
    return [tapa.length > 0 && `${quien}: lo tapó «${tapa[0]}»`, luego?.clase !== 'comida' && `${quien}: luego no se explica el regalo`, !!luego && !dijo.toLowerCase().includes(luego.nombre.toLowerCase()) && `${quien}: el aviso dice «${dijo}» y la tarjeta «${luego.nombre}»`];
  })),
  'tomar el regalo en cuanto cae no tapa el aviso de a quién liberaste': () => conGuardado(() => PRESOS.flatMap(([, quien]) => {
    const { e, r } = enCelda(quien); llega(e, r); e.player.hp = 1; aprieta(e); const debe = aviso(e.toast), g = getContentOf(e).pickups.find(q => ['baguette', 'torta', 'bank_key'].includes(q.type)); let cuadros = 0;
    corre(e, 200, () => { if (g) { e.player.x = g.x - 7; e.player.y = g.y - 8; } if (aviso(e.toast) !== debe || e.toastTimer <= 0) return true; cuadros++; });
    return [cuadros < 80 && `${quien}: solo se lee ${cuadros} cuadros y luego dice «${aviso(e.toast)}»`].filter(Boolean) as string[];
  })),
  'un segundo toque no da nada': () => conGuardado(() => { const { e, r, c } = enCelda('ganzua'); llega(e, r); aprieta(e); const n = regalos(e); for (let i = 0; i < 12; i++) { aprieta(e); corre(e, 25); } return [(regalos(e) || 'bank_key') !== n && `hay ${regalos(e)}`, e.player.bankKeys > 1 && `${e.player.bankKeys} llaves`, leer(e).cerca?.clase === 'jaula' && 'sigue ofreciendo abrir', !c.jaula!.abierta && 'se volvió a cerrar', e.run.liberados?.length !== 1 && `la cuenta dice ${e.run.liberados}`]; }),
  'no hay celda en el diario, en el sin fin ni con todos libres': () => conGuardado(() => {
    const hay = (e: GameEngine) => celdas(e.map).map(([, r]) => r.preso).join(), mal: string[] = [];
    const n = con('pollito'); if (hay(n)) mal.push(`en el piso 1: ${hay(n)}`); if (!baja(n) || hay(n) !== 'radio') mal.push(`en el piso 2: ${hay(n) || 'nadie'}`); if (!baja(n) || hay(n) !== 'bolillo') mal.push(`en el piso 3: ${hay(n) || 'nadie'}`);
    const l = con('radio'); baja(l); if (hay(l)) mal.push('Radio ya está libre y sigue su celda');
    enFecha(BANDA_DESDE, () => { const d = motor(); d.testing = true; d.pendingMode = 'daily'; startDailyChallenge(d); d.state = GameState.PLAYING; d.floorIntroTimer = 0; if (!baja(d) || hay(d)) mal.push(`en el diario: ${hay(d) || 'no bajó'}`); });
    const s = motor(); s.testing = true; startEndlessGame(s); if (hay(s)) mal.push('en el sin fin'); return mal;
  }),
  'a quien liberaste ahí no lo vuelven a encerrar al empezar otro': () => conGuardado(() => { const { e, r } = enCelda('radio'); llega(e, r); aprieta(e); const n = con('pollito'); libera(n, 'radio'); baja(n); return celdas(n.map).length > 0 && 'salió otra vez'; }),
  'guardado a medias en otra pantalla: se llega a la jaula y el regalo sale una vez': () => conGuardado(() => {
    const mal: string[] = [], otro = ROOM_WIDTH === 19 ? 23 : 19;
    for (const como of ['sin visitar', 'a medias', 'abierta'] as const) for (const quien of ['bolillo', 'ganzua'] as Quien[]) for (let i = 0; i < 5; i++) {
      const donde = `${como} ${quien} ${i}`, { e, r, k } = enCelda(quien, { s: 'OTRO' + i, limpia: como !== 'a medias', cambios: { testing: false } });
      if (como === 'sin visitar') { e.contents.delete(k); Object.assign(r, { visited: false, cleared: false, generated: false }); enterRoom(e, e.map.startKey, null); } if (como === 'abierta') { llega(e, r); aprieta(e); }
      saveHeistCheckpoint(e); const cp = JSON.parse(localStorage.getItem('duckheist_heist_checkpoint')!); deOtroAncho(cp, otro); localStorage.setItem('duckheist_heist_checkpoint', JSON.stringify(cp));
      const m = motor(); if (!resumeHeistGame(m)) { mal.push(`${donde}: no siguió`); continue; } const s = m.map.rooms.get(k)!; if (s.preso !== quien) { mal.push(`${donde}: sin preso`); continue; }
      const antes = regalos(m), llaves = m.player.bankKeys; m.state = GameState.PLAYING; enterRoom(m, k, OPPOSITE[s.doors[0]]); m.state = GameState.PLAYING; m.transition.active = false; const c = getContentOf(m), j = c.jaula; if (!j) { mal.push(`${donde}: sin jaula`); continue; }
      const q = cuerpoJaula(j), bien = sitioJaula(s); if (j.x !== bien.x || j.y !== bien.y || q.x < T || q.x + q.w > CANVAS_WIDTH - T || q.y + q.h > CANVAS_HEIGHT - T) mal.push(`${donde}: la jaula quedó en ${j.x},${j.y}`);
      c.enemies.length = 0; c.dangerEventDone = true; s.cleared = true; c.clearCounted = true; if (!llega(m, s)) { mal.push(`${donde}: no se llega`); continue; } aprieta(m); const n = regalos(m).split(',').filter(Boolean).length;
      const hay = n + m.player.bankKeys - llaves; // la llave se recoge sola al pasar
      if (hay !== 1 || como === 'abierta' && !antes) mal.push(`${donde}: antes ${antes || 'nada'}, ahora ${hay}`);
    }
    return mal.slice(0, 8);
  }),
  'liberado en otro aparato mientras tanto: no rompe nada': () => conGuardado(() => { const { e, r } = enCelda('tupper', { cambios: { testing: false } }); libera(motor(), 'tupper'); llega(e, r); aprieta(e); return [liberadosEn() !== 'tupper' && `quedó ${liberadosEn()}`, regalos(e) !== 'torta' && `regalo: ${regalos(e) || 'nada'}`]; }),
  'una jaula dañada en el guardado se repone': () => conGuardado(() => [null, 7, {}, { x: 'a', y: null, quien: 'nadie', abierta: 'sí' }].map((raw, i) => {
    const { e, r, k } = enCelda('radio', { cambios: { testing: false } }); saveHeistCheckpoint(e); const cp = JSON.parse(localStorage.getItem('duckheist_heist_checkpoint')!); cp.contents.find((q: [string]) => q[0] === k)[1].jaula = raw; localStorage.setItem('duckheist_heist_checkpoint', JSON.stringify(cp));
    const m = motor(); if (!resumeHeistGame(m)) return `caso ${i}: no siguió`; const j = getContentOf(m).jaula, b = sitioJaula(r); return (!j || j.x !== b.x || j.y !== b.y || j.quien !== 'radio' || j.abierta !== 0) && `caso ${i}: ${JSON.stringify(j)}`;
  })),
  'el mapa la marca solo cuando la descubres': () => conGuardado(() => {
    const { e, r, k } = enCelda('radio'), d = r.doors[0], v = DIR_VECTORS[d], mama = key(r.gx + v.x, r.gy + v.y); const dentro = roomStatus(e, k); llega(e, r); aprieta(e); const ya = roomStatus(e, k);
    const n = con('pollito'); n.map = generateMap(1, 'CELDA1', 'radio'); n.contents = new Map(); enterRoom(n, n.map.startKey, null); const oculta = visibleRoomKeys(n).has(k); enterRoom(n, mama, 'E'); const vista = visibleRoomKeys(n).has(k);
    return [oculta && 'se ve desde el principio', !vista && 'desde la sala de junto no se ve', dentro !== 'Jaula cerrada' && `adentro dice ${dentro}`, ya !== 'Jaula abierta' && `luego dice ${ya}`];
  }),
  'quien sale corre a la puerta y la sala queda libre': () => conGuardado(() => { const { e, r, c } = enCelda('tupper'); llega(e, r); aprieta(e); const a = c.jaula!.abierta; corre(e, 200); const b = c.jaula!.abierta; e.keys[TECLA[r.doors[0]]] = true; corre(e, 400); return [!(a > 0 && b > a + 150) && `la cuenta va de ${a} a ${b}`, e.currentKey === key(r.gx, r.gy) && 'no se pudo salir', currentRoomOf(e) === r && 'sigue adentro']; }),
};

/** Deja un guardado como si viniera de una pantalla con salas de ese ancho. */
function deOtroAncho(cp: { map: { rooms: [string, MapRoom][] }; contents: [string, Record<string, unknown>][]; player: { x: number } }, ancho: number) {
  const dx = Math.round((ancho - ROOM_WIDTH) / 2), mueve = (o: unknown) => { const q = o as { x?: number; y?: number } | null; if (q && typeof q === 'object' && typeof q.x === 'number' && typeof q.y === 'number') q.x += dx * T; };
  for (const [, r] of cp.map.rooms) r.layout = r.layout.map((f, y) => Array.from({ length: ancho }, (_, x) => { const borde = x === 0 || x === ancho - 1 || y === 0 || y === r.layout.length - 1, de = f[x - dx]; return borde ? 1 : x - dx > 0 && x - dx < ROOM_WIDTH - 1 && de !== undefined ? de : 0; }));
  for (const [, c] of cp.contents) for (const v of Object.values(c)) if (Array.isArray(v)) v.forEach(mueve); else mueve(v);
  cp.player.x += dx * T;
}
