// El taller: precios y niveles, los 48 cambios jugados con el motor de verdad, la mesa en su lugar, el guardado y lo que pasa al soltar un arma.
import { CANVAS_WIDTH, GameState, RoomType } from '../game/constants';
import { WEAPONS, type WeaponDef } from '../game/data';
import { cancelSwap, createEngine, currentRoomOf, descendStairs, enterRoom, getContentOf, mejoraEnTaller, resumeHeistGame, saveHeistCheckpoint, startDailyChallenge, startEndlessGame, startGame, updateEngine, type GameEngine } from '../game/engine';
import { apunta, conGuardado, corre, guardia, mias, motorDe, vida, type Prueba } from '../atraco/pruebas';
import { pegaDe, type Caso } from '../atraco/revisaEquilibrio';
import { boxBlocked } from '../game/engine';
import { armaDe, CAMBIOS, hallada, juntoALaMesa, MESA, nivelDe, nivelDeHallazgo, PEGA, PRECIO, precioTaller, puntoMesa } from './taller';

const CASOS: Caso[] = ['uno', 'tres', 'jefe', 'fila', 'lejos'], TODAS = Object.keys(WEAPONS);
/** Cambios que además (o en lugar) de pegar más, estorban, empujan o cuidan: se revisan aparte, uno por uno. */
const OFICIO = new Set(['quack_blaster:1', 'bread_boomerang:1', 'quack_katana:0', 'rolling_bat:0', 'rolling_bat:1', 'giant_fork:1', 'mixer_saw:1', 'popcorn_pot:1', 'zap_microwave:1', 'egg_cannon:0', 'toothpick_crossbow:1']);
/** Lo que pega en promedio. Las que tiran poco se miden con cuatro suertes: un golpe crítico de más les mueve mucho la cuenta. */
const mide = (id: string, c: Caso, w: WeaponDef) => { const l = WEAPONS[id].fireRate > 15 ? ['A1', 'B2', 'C3', 'D4'] : ['A1', 'B2']; return l.reduce((n, s) => n + pegaDe(id, c, w, s), 0) / l.length; };
/** Un atraco en la entrada del piso, junto a la mesa y con migajas. */
function enMesa(armas: (WeaponDef | null)[], migajas = 5000, semilla = 'TALLER1') {
  const e = motorDe('quack_blaster', [], semilla); enterRoom(e, e.map.startKey, null); e.state = GameState.PLAYING; e.floorIntroTimer = 0; e.player.weapons = armas as GameEngine['player']['weapons']; e.player.activeWeapon = 0; e.player.crumbs = migajas;
  const m = puntoMesa(MESA); e.player.x = m.x - 7; e.player.y = m.y + 10; return e;
}
const usa = (e: GameEngine) => { e.keys[e.bindings.interact] = true; updateEngine(e); e.keys = {}; };
const nuevo = () => { const l = document.createElement('canvas'), e = createEngine(l, l.getContext('2d')!); return e; };
/** Todo lo que pega cada arma, para ajustar: se lee desde la consola. */
export function tablaTaller(ids = TODAS) { return Object.fromEntries(ids.map(id => [id, Object.fromEntries([['base', armaDe(id, 3)], ['0', armaDe(id, 4, 0)], ['1', armaDe(id, 4, 1)]].map(([k, w]) => [k, Object.fromEntries(CASOS.map(c => [c, pegaDe(id, c, w as WeaponDef) / (k === 'base' ? PEGA[3] : PEGA[4])]))]))])); }

export function revisaTaller(prueba: Prueba) {
  prueba('taller, cada arma trae dos cambios con nombre y explicación propios', () => {
    const mal: string[] = [], vistos = new Set<string>();
    for (const id of TODAS) { const c = CAMBIOS[id]; if (c?.length !== 2) { mal.push(`${id} no trae dos`); continue; }
      for (const k of c) { if (vistos.has(k.nombre)) mal.push(`${k.nombre} se repite`); vistos.add(k.nombre); if (k.nombre.length > 20 || k.dice.length > 78 || !k.dice.endsWith('.')) mal.push(`${k.nombre}: texto largo o sin punto`); if (!k.da && !k.hace) mal.push(`${k.nombre} no cambia nada`); } }
    if (Object.keys(CAMBIOS).length !== TODAS.length) mal.push('hay cambios de armas que no existen'); return mal;
  });
  prueba('taller, los niveles suben lo que pega y nada más', () => {
    const mal: string[] = [];
    for (const id of TODAS) for (const n of [1, 2, 3]) { const w = armaDe(id, n), b = WEAPONS[id]; if (Math.abs(w.damage / b.damage - PEGA[n]) > 1e-9 || nivelDe(w) !== n || w.fireRate !== b.fireRate || w.cambio !== undefined || w.hace) mal.push(`${id} nivel ${n}`); }
    for (const [n, k] of [[0, 1], [-3, 1], [9, 4], [NaN, 1], ['x', 1], [2.7, 2], [null, 1]] as [unknown, number][]) if (nivelDe(armaDe('quack_katana', n)) !== k) mal.push(`un nivel ${n} no se corrige a ${k}`);
    for (const k of [undefined, 7, 'a', null]) if (armaDe('quack_katana', 4, k).cambio !== 0) mal.push(`un cambio ${k} no se corrige`); if (WEAPONS.quack_katana.damage !== armaDe('quack_katana').damage) mal.push('tocó la ficha original'); return mal;
  });
  for (const id of TODAS) prueba(`taller, los dos cambios de ${id} se notan`, () => {
    const mal: string[] = [], base = Object.fromEntries(CASOS.map(c => [c, mide(id, c, armaDe(id, 3)) * PEGA[4] / PEGA[3]]));
    for (const k of [0, 1]) {
      const r = CASOS.map(c => mide(id, c, armaDe(id, 4, k)) / Math.max(.01, base[c])), dicho = CASOS.map((c, i) => `${c} ${r[i].toFixed(2)}`).join(', '), mejor = Math.max(...r), normal = (r[0] + r[1] + r[2]) / 3;
      if (!OFICIO.has(`${id}:${k}`) && mejor < 1.14) mal.push(`${CAMBIOS[id][k].nombre} no se nota (${dicho})`);
      if (Math.min(r[0], r[1], r[2]) < .84) mal.push(`${CAMBIOS[id][k].nombre} empeora algo (${dicho})`); if (normal > 1.75) mal.push(`${CAMBIOS[id][k].nombre} se pasa (${dicho})`);
    } return mal;
  });
  prueba('taller, la pistola sigue siendo la peor en cada nivel', () => {
    const mal: string[] = [], de = (id: string, n: number, k?: number) => { const w = armaDe(id, n, k); return (['uno', 'tres', 'jefe'] as const).map(c => pegaDe(id, c, w)); };
    const ella = Math.max(...[0, 1].map(k => de('quack_blaster', 4, k).reduce((a, b) => a + b))); for (const id of TODAS) if (id !== 'quack_blaster') for (const k of [0, 1]) if (de(id, 4, k).reduce((a, b) => a + b) <= ella) mal.push(`${CAMBIOS[id][k].nombre} de ${id} pega menos que la pistola`); return mal;
  });
  prueba('taller, se cobra lo justo y no se sube sin pagar, sin mesa ni sin escoger', () => {
    const mal: string[] = [], e = enMesa([armaDe('quack_katana'), null]); if (mejoraEnTaller(e, 0)) mal.push('mejora sin abrir la mesa'); usa(e); if (!e.taller) return 'la mesa no abre';
    const antes = e.player.crumbs, x = e.player.x; e.keys = { d: true }; corre(e, 20); e.keys = {}; if (e.player.x !== x) mal.push('el mundo no se detiene');
    if (mejoraEnTaller(e, 1)) mal.push('mejora un hueco vacío');
    for (const n of [2, 3]) { const m = e.player.crumbs; if (!mejoraEnTaller(e, 0) || nivelDe(e.player.weapons[0]) !== n || m - e.player.crumbs !== PRECIO[n]) mal.push(`el nivel ${n} no cuesta ${PRECIO[n]}`); }
    if (mejoraEnTaller(e, 0) || nivelDe(e.player.weapons[0]) !== 3) mal.push('llega al último nivel sin escoger'); if (mejoraEnTaller(e, 0, 5)) mal.push('acepta un cambio que no existe');
    if (!mejoraEnTaller(e, 0, 1) || e.player.weapons[0]!.cambio !== 1) mal.push('no pone el segundo cambio'); if (antes - e.player.crumbs !== PRECIO[2] + PRECIO[3] + PRECIO[4]) mal.push(`cobró ${antes - e.player.crumbs}`); if (mejoraEnTaller(e, 0, 0)) mal.push('sube de más');
    e.player.weapons[1] = armaDe('feather_gun'); e.player.crumbs = PRECIO[2] - 1; if (mejoraEnTaller(e, 1) || e.player.crumbs !== PRECIO[2] - 1) mal.push('deja pagar de menos'); e.player.crumbs = PRECIO[2]; if (!mejoraEnTaller(e, 1) || e.player.crumbs !== 0) mal.push('no deja pagar exacto');
    cancelSwap(e); if (e.taller) mal.push('la mesa no cierra'); e.keys = { d: true }; corre(e, 20); if (e.player.x === x) mal.push('el mundo no sigue'); return mal;
  });
  prueba('taller, con Precios de susto también cobra más', () => { const e = enMesa([armaDe('quack_katana'), null]), n = precioTaller(e, e.player.weapons[0]!); e.nivel = 10; return precioTaller(e, e.player.weapons[0]!) > n ? null : 'cobra igual'; });
  prueba('taller, hay una mesa en la entrada de cada piso y de cada tramo, se alcanza y no estorba', () => {
    const mal: string[] = [];
    for (const lugar of ['banco', 'tren'] as const) for (const semilla of ['MESA1', 'MESA2', 'MESA3', 'MESA4']) {
      const e = nuevo(); e.testing = true; e.seedInput = semilla; e.difficulty = 'normal'; if (lugar === 'tren') e.lugar = 'tren'; startGame(e);
      for (let n = 0; n < (lugar === 'tren' ? 4 : 6); n++) {
        if (n) descendStairs(e); const donde = `${lugar} ${n + 1}`; for (const [k, r] of e.map.rooms) { enterRoom(e, k, null); const c = getContentOf(e); if (!!c.taller !== (r.type === RoomType.START)) mal.push(`${donde}: ${r.type} ${c.taller ? 'tiene' : 'no tiene'} mesa`); }
        enterRoom(e, e.map.startKey, null); const r = currentRoomOf(e), p = e.player, m = puntoMesa(MESA); if (boxBlocked(r, p.x, p.y, 14, 16)) mal.push(`${donde}: el pollito queda encimado`);
        // Camina desde donde apareces hasta la mesa y a cada puerta, en casillas de ocho.
        const va = new Set<string>(), pila = [[Math.round(p.x / 8), Math.round(p.y / 8)]]; while (pila.length) { const [a, b] = pila.pop()!, c = `${a},${b}`; if (va.has(c) || a < 3 || b < 3 || a * 8 > CANVAS_WIDTH - 40 || b > 38 || boxBlocked(r, a * 8, b * 8, 14, 16)) continue; va.add(c); pila.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]); }
        if (![...va].some(c => { const [a, b] = c.split(',').map(Number); return Math.hypot(a * 8 + 7 - m.x, b * 8 + 8 - m.y) < 30; })) mal.push(`${donde}: no se llega a la mesa`);
        for (const [q, x, y] of [['N', CANVAS_WIDTH / 2, 48], ['S', CANVAS_WIDTH / 2, 300], ['W', 48, 176], ['E', CANVAS_WIDTH - 48, 176]] as [string, number, number][]) if (r.doors.includes(q as never) && ![...va].some(c => { const [a, b] = c.split(',').map(Number); return Math.hypot(a * 8 + 7 - x, b * 8 + 8 - y) < 30; })) mal.push(`${donde}: no se llega a la puerta ${q}`);
      }
    } return mal;
  });
  prueba('taller, en Sin fin no hay mesa ni niveles y en el Diario sí hay', () => {
    const mal: string[] = [], s = nuevo(); s.testing = true; s.difficulty = 'normal'; startEndlessGame(s); if (getContentOf(s).taller) mal.push('Sin fin tiene mesa'); if (hallada(s, 'quack_katana').damage !== WEAPONS.quack_katana.damage) mal.push('Sin fin da armas mejoradas');
    const d = nuevo(); d.testing = true; startDailyChallenge(d); if (!getContentOf(d).taller) mal.push('el Diario no tiene mesa'); return mal;
  });
  prueba('taller, lo que encuentras más adelante ya viene mejorado', () => {
    const mal: string[] = [], va = [0, 1, 2, 3, 4, 5].map(nivelDeHallazgo).join(); if (va !== '1,1,2,2,3,3') mal.push(`en el banco: ${va}`); const tren = [10, 11, 12, 13].map(nivelDeHallazgo); if (tren.some((n, i) => i && n < tren[i - 1]) || tren[3] !== 3) mal.push(`en el tren: ${tren}`);
    for (const de of ['floor', 'pedestal', 'choice'] as const) {
      const e = motorDe('quack_blaster'), c = getContentOf(e), p = e.player; e.map.floorIndex = 4; p.weapons = [armaDe('quack_blaster'), null];
      if (de === 'floor') c.items.push({ x: p.x, y: p.y, itemId: 'quack_katana', isWeapon: true, isActive: false } as never); else { const ped = { x: p.x - 5, y: p.y - 26, itemId: 'quack_katana', isWeapon: true, taken: false }; if (de === 'pedestal') c.pedestal = ped as never; else c.choices = [ped] as never; }
      for (let i = 0; i < 40 && !p.weapons[1]; i++) { usa(e); } if (nivelDe(p.weapons[1]) !== 3) mal.push(`${de}: llegó en ${p.weapons[1] ? nivelDe(p.weapons[1]) : 'nada'}`);
    } return mal;
  });
  prueba('taller, el arma que dejas se queda como estaba y así la recoges', () => {
    const mal: string[] = [], e = motorDe('quack_blaster'), p = e.player, c = getContentOf(e); p.weapons = [armaDe('quack_katana', 4, 1), armaDe('feather_gun', 2)];
    const cambia = (slot: number) => { p.activeWeapon = slot; const antes = p.weapons[slot]!.id; for (let i = 0; i < 60 && p.weapons[slot]!.id === antes; i++) usa(e); e.swapGuard = 0; return p.weapons[slot]!.id !== antes; };
    c.items.push({ x: p.x, y: p.y, itemId: 'egg_cannon', isWeapon: true, isActive: false } as never); if (!cambia(0)) return 'no cambia la de la mano'; if (p.weapons[0]?.id !== 'egg_cannon' || nivelDe(p.weapons[0]) !== 1) mal.push('la nueva no llegó como era');
    const suelo = c.items.find(q => q.itemId === 'quack_katana'); if (suelo?.nivel !== 4 || suelo.cambio !== 1) mal.push(`en el suelo quedó ${suelo?.nivel}:${suelo?.cambio}`); corre(e, 70); if (suelo) { suelo.x = p.x; suelo.y = p.y; } if (!cambia(0)) mal.push('no se puede recoger'); else if (nivelDe(p.weapons[0]) !== 4 || p.weapons[0]?.cambio !== 1) mal.push('al recogerla perdió lo suyo'); return mal;
  });
  prueba('taller, cerrar y abrir el juego conserva niveles y cambios, y lo viejo sigue abriendo', () => conGuardado(() => {
    const mal: string[] = [], e = enMesa([armaDe('quack_katana', 4, 1), armaDe('feather_gun', 3)], 77); e.testing = false; saveHeistCheckpoint(e, false); const raw = localStorage.getItem('duckheist_heist_checkpoint')!, o = nuevo(); if (!resumeHeistGame(o, raw)) return 'no retoma';
    const [a, b] = o.player.weapons; if (nivelDe(a) !== 4 || a?.cambio !== 1 || !a.hace?.repite || nivelDe(b) !== 3) mal.push('perdió lo mejorado'); if (Math.abs(a!.damage - e.player.weapons[0]!.damage) > 1e-9) mal.push('pega distinto');
    const g = JSON.parse(raw); for (const w of g.player.weapons) { delete w.nivel; delete w.cambio; delete w.hace; } for (const [, c] of g.contents) delete c.taller; const v = nuevo(); if (!resumeHeistGame(v, JSON.stringify(g))) return 'no retoma uno de antes';
    if (nivelDe(v.player.weapons[0]) !== 1 || v.player.weapons[0]!.damage !== WEAPONS.quack_katana.damage) mal.push('uno de antes no llega en nivel 1'); if (!v.contents.get(v.map.startKey)?.taller) mal.push('uno de antes no tiene mesa');
    g.player.weapons[0] = { id: 'quack_katana', nivel: 99, cambio: 'z', damage: 1e9 }; const h = nuevo(); resumeHeistGame(h, JSON.stringify(g)); if (nivelDe(h.player.weapons[0]) !== 4 || h.player.weapons[0]!.damage > 100) mal.push('acepta un arma inventada'); return mal;
  }));
  prueba('taller, al cambiar de sala, morir o salir la mesa se cierra', () => {
    const mal: string[] = [], e = enMesa([armaDe('quack_katana'), null]); usa(e); if (!e.taller) return 'no abre'; cancelSwap(e); if (e.taller) mal.push('Salir no la cierra'); usa(e); startGame(e); if (e.taller) mal.push('un atraco nuevo empieza con ella abierta');
    const lejos = enMesa([armaDe('quack_katana'), null]); lejos.player.y = 200; if (juntoALaMesa(lejos, getContentOf(lejos))) mal.push('se alcanza de lejos'); usa(lejos); if (lejos.taller) mal.push('abre de lejos'); return mal;
  });
  revisaOficios(prueba);
}

/** Lo que cada cambio promete, visto en la sala. */
function revisaOficios(prueba: Prueba) {
  const con = (id: string, k: number, lejos = 90, n = 1, extra = {}) => { const e = motorDe(id), y = 176, g = Array.from({ length: n }, (_, i) => guardia(e, 120 + lejos + i * 30, y, { stunned: 0, ...extra })); e.player.weapons[0] = armaDe(id, 4, k); e.player.x = 113; e.player.y = y - 8; apunta(e, 400, y); return { e, g, c: getContentOf(e) }; };
  const tira = (e: GameEngine, n: number, cada?: (i: number) => void | boolean) => corre(e, n, i => { e.player.iFrames = 60; return cada?.(i); });
  const ve = (nombre: string, f: () => string | string[] | null | undefined | false) => prueba(`taller, ${nombre}`, f);
  ve('la katana lanza su corte, que llega lejos y parte las balas', () => {
    const { e, g } = con('quack_katana', 0, 190); let vio = false; e.projectiles.push({ x: 250, y: 176, vx: -1, vy: 0, type: 'enemy_bullet', damage: 1, friendly: false, lifetime: 200, maxLifetime: 200, bounces: 0, piercing: false, boomerang: false, boomerangPhase: 0, hitEnemies: new Set(), burning: false, explode: 0, focusTarget: -1, focusTime: 0 }); tira(e, 60, () => { vio ||= mias(e).some(q => q.type === 'corte'); });
    return [!vio && 'no sale el corte', vida(g[0]) <= 0 && 'no llega', e.projectiles.some(q => !q.friendly) && 'no parte la bala'].filter(Boolean) as string[];
  });
  ve('la escopeta rebota', () => { const { e } = con('breadcrumb_shotgun', 0, 90, 0); e.player.x = CANVAS_WIDTH - 130; apunta(e, CANVAS_WIDTH, 176); let vuelve = 0; tira(e, 70, () => { vuelve = Math.max(vuelve, mias(e).filter(q => q.vx < 0).length); }); return vuelve < 3 && `solo regresan ${vuelve}`; });
  ve('el pan de racimo avienta cinco bolillos y no te lastima', () => { const { e } = con('baguette_launcher', 0, 70); let n = 0; const v = e.player.hp; corre(e, 120, () => { n = Math.max(n, mias(e).filter(q => q.type === 'bolillo').length); e.mouseDown = false; if (e.frame < 40) e.mouseDown = true; }); return [n < 5 && `salen ${n}`, e.player.hp < v && 'te lastima a 70 de distancia'].filter(Boolean) as string[]; });
  ve('los patitos con rumbo voltean al rebotar', () => { const e = motorDe('rubber_duck_cannon'), g = guardia(e, CANVAS_WIDTH - 180, 290); e.player.weapons[0] = armaDe('rubber_duck_cannon', 4, 0); e.player.x = CANVAS_WIDTH - 180; e.player.y = 80; apunta(e, CANVAS_WIDTH, 88); const f = tira(e, 260, () => vida(g) > 0); return f >= 260 && 'no le pega a uno que está fuera de su camino'; });
  ve('la doble yema busca a otros dos', () => { const { e } = con('golden_egg_revolver', 1, 80); const a = guardia(e, 220, 110), b = guardia(e, 220, 245); tira(e, 110); return (!vida(a) || !vida(b)) && 'no llegan a los otros'; });
  ve('el tenedor que enreda jala y marea', () => { const { e, g } = con('giant_fork', 1, 58); const x = g[0].x; let tieso = 0; tira(e, 40, () => { tieso = Math.max(tieso, g[0].stunned ?? 0); }); return [g[0].x > x - 8 && `se movió ${(g[0].x - x).toFixed(0)}`, tieso < 20 && 'no lo marea'].filter(Boolean) as string[]; });
  ve('nadie se queda tieso para siempre', () => { const mal: string[] = []; for (const [id, k, d] of [['giant_fork', 1, 50], ['zap_microwave', 1, 80]] as const) { const { e, g } = con(id, k, d); let tieso = 0; tira(e, 600, () => { if ((g[0].stunned ?? 0) > 0) tieso++; g[0].x = 120 + d - 8; }); if (tieso > 330) mal.push(`${id}: ${tieso} de 600 cuadros`); if (!tieso) mal.push(`${id} no marea`); } return mal; });
  ve('a los jefes no los marea', () => { const { e, g } = con('zap_microwave', 1, 80, 1, { isBoss: true, size: 40 }); let t = 0; tira(e, 200, () => { t = Math.max(t, g[0].stunned ?? 0); }); return t > 0 && 'sí lo marea'; });
  ve('los bolos tumban al de atrás', () => { const e = motorDe('rolling_bat'), a = guardia(e, 148, 176, { stunned: 0 }), b = guardia(e, 195, 176, { stunned: 0 }); e.player.weapons[0] = armaDe('rolling_bat', 4, 0); e.player.y = 168; apunta(e, 400, 176); const x = b.x; tira(e, 30); return [vida(b) <= 0 && 'no le duele', b.x - x < 6 && 'no lo mueve', vida(a) <= 0 && 'no le pega al primero'].filter(Boolean) as string[]; });
  ve('el bat de home run regresa las balas', () => { const { e, g } = con('rolling_bat', 1, 200); const t = { x: 145, y: 176, vx: -2, vy: 0, type: 'enemy_bullet', damage: 1, friendly: false, lifetime: 200, maxLifetime: 200, bounces: 0, piercing: false, boomerang: false, boomerangPhase: 0, hitEnemies: new Set<number>(), burning: false, explode: 0, focusTarget: -1, focusTime: 0 }; e.projectiles.push(t); tira(e, 60); return vida(g[0]) <= 0 && 'la bala no le llega al guardia'; });
  ve('la masa y el caramelo dejan lentos', () => { const mal: string[] = []; for (const [id, k, d] of [['mixer_saw', 1, 28], ['popcorn_pot', 1, 90]] as const) { const { e, g } = con(id, k, d, 2); let lento = 0; tira(e, 160, () => { lento = Math.max(lento, g[1].slowTimer, g[0].slowTimer); }); if (!lento) mal.push(id); } return mal; });
  ve('la batidora fría nunca se calienta', () => { const { e } = con('mixer_saw', 0); let h = 0; tira(e, 400, () => { h = Math.max(h, e.player.heat); }); return h > 0 && `llega a ${h}`; });
  ve('la lumbre se queda por donde pasa y no se llena la sala', () => { const mal: string[] = []; for (const [id, k] of [['plasma_baker', 0], ['brulee_torch', 1]] as const) { const { e, c } = con(id, k); let n = 0; tira(e, 400, () => { n = Math.max(n, c.puddles.filter(q => q.kind === 'fire').length); }); if (!n) mal.push(`${id} no deja`); if (n > 20) mal.push(`${id} deja ${n}`); } return mal; });
  ve('el primer piquete pega el triple solo al que está entero', () => { const { e, g, c } = con('toothpick_crossbow', 1, 80); c.seDanCuenta = 0; g[0].speed = 0; tira(e, 30, () => vida(g[0]) > 0); const uno = vida(g[0]); tira(e, 40, () => vida(g[0]) > uno); const dos = vida(g[0]) - uno; return uno < dos * 2 && `${uno.toFixed(0)} y luego ${dos.toFixed(0)}`; });
  ve('los disparos dobles no siguen si cambias de arma', () => { const { e } = con('breadcrumb_shotgun', 1, 90, 0); e.player.weapons[1] = armaDe('feather_gun'); corre(e, 30, () => !!e.player.repite); if (!e.player.repite) return 'no prepara el segundo'; e.mouseDown = false; e.player.activeWeapon = 1; const n = e.player.shotCounter; corre(e, 20); return e.player.shotCounter > n && 'dispara con la otra'; });
  ve('con cualquiera de los 48, la sala no se llena de balas', () => { const mal: string[] = []; for (const id of TODAS) for (const k of [0, 1]) { const { e } = con(id, k, 90, 3); e.player.items = ['scatter_feathers']; let n = 0; tira(e, 240, () => { n = Math.max(n, mias(e).length); }); if (n > 120) mal.push(`${CAMBIOS[id][k].nombre}: ${n}`); } return mal; });
}
