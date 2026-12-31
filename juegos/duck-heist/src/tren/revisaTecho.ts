// Revisión del techo: la escalera, la sala de arriba, el viento y el puente bajo, con el motor de verdad. Solo la usa la revisión (?auditoria=1&atraco=1&parte=techo).
import { DIR_VECTORS, OBSTACLE_BASE as BASE, OBSTACLES_PER_FLOOR as POR, RoomType, TILE_SIZE as T, type Dir } from '../game/constants';
import { enterRoom, getContentOf, handleDash, killEnemy, resumeHeistGame, saveHeistCheckpoint, type GameEngine } from '../game/engine';
import { generateMap, key, type MapRoom } from '../game/mapgen';
import { setGameRandomSeed } from '../game/random';
import type { Projectile } from '../game/types';
import { conGuardado, corre, guardia, type Prueba } from '../atraco/pruebas';
import { alcance } from './sucesos';
import { alTramo, cruza, enTren, juega } from './revisaTren';
import { CADA_PUENTE, ESCALERA, ponTecho, resguardos, SOMBRA } from './techo';
import { NIVEL_TECHO, TREN } from './tren';

const sala = (e: GameEngine, k = e.currentKey): MapRoom => e.map.rooms.get(k)!;
const quieto = (e: GameEngine) => { e.player.vx = e.player.vy = 0; e.keys = {}; };
const usar = (e: GameEngine) => { e.keys = { [e.bindings.interact]: true }; };
/** En un vagón con escalera, ya limpio. */
function alPie(semilla = 'TECHO', piso = TREN, gx = 2): GameEngine {
  const e = alTramo(enTren(semilla), piso); setGameRandomSeed(semilla + piso + gx); enterRoom(e, key(gx, 0), null); juega(e); const c = getContentOf(e); c.enemies.length = 0; sala(e).cleared = true; c.dangerEventDone = c.dangerEventStarted = true; quieto(e); return e;
}
const alaEscalera = (e: GameEngine) => { e.player.x = ESCALERA.x - 7; e.player.y = T + 4; };
/** Sube y espera a estar arriba. */
function sube(e: GameEngine) { alaEscalera(e); usar(e); const antes = e.currentKey; corre(e, 40, i => { if (i > 1) quieto(e); if (e.currentKey !== antes) e.player.iFrames = 9; }); juega(e); return e.currentKey !== antes; }
/** Arriba, sin nadie, con un guardia que no estorba y el primer puente todavía lejos. */
function arriba(semilla = 'TECHO', piso = TREN, con: { vacio?: boolean } = {}): GameEngine {
  const e = alPie(semilla, piso); sube(e); const c = getContentOf(e), r = sala(e); c.enemies.length = 0; r.cleared = false; c.seDanCuenta = 0;
  // En días de rosca, la rebanada se quitaría de su mueble y estorbaría en el piso.
  if (con.vacio) { delete getContentOf(e).rebanada; for (const f of r.layout) for (let i = 0; i < f.length; i++) if (f[i] >= BASE) f[i] = 0; }
  guardia(e, 60, 60, { speed: 0, behavior: 'turret' }); corre(e, 2, () => quieto(e)); c.viga!.falta = 9999; e.player.iFrames = 0; return e;
}
const tipos = (r: MapRoom) => r.layout.flatMap((f, y) => f.flatMap((t, x) => t >= BASE ? [{ x, y, n: Math.floor((t - BASE) / POR), f: (t - BASE) % POR }] : []));
const bala = (vx: number, vy: number, friendly: boolean): Projectile => ({ x: 300, y: 176, vx, vy, type: friendly ? 'bullet' : 'enemy_bullet', damage: 1, friendly, lifetime: 90, maxLifetime: 90, bounces: 0, explode: 0, size: 3, hitEnemies: new Set() } as unknown as Projectile);

export function revisaTecho(prueba: Prueba) {
  prueba('techo, la escalera solo está en el tercero y el sexto y solo sirve con el vagón limpio', () => {
    const mal: string[] = []; for (const gx of [1, 2, 3, 5, 6]) { const e = alPie('ESC', TREN + 1, gx), hay = gx === 2 || gx === 5; if (sube(e) !== hay) mal.push(`vagón ${gx + 1}: ${hay ? 'no sube' : 'sube sin escalera'}`); }
    const e = alPie(); sala(e).cleared = false; guardia(e, 60, 60, { speed: 0 }); if (sube(e)) mal.push('sube peleando'); return mal;
  });
  prueba('techo, la escalera lleva al vagón que sigue, por arriba, y lo que escogiste se queda', () => {
    const e = alPie(), mal: string[] = []; if (!sube(e)) return 'no sube'; if (e.currentKey !== '3,0' || !sala(e).techo) return `llega a ${e.currentKey}`; if (e.player.x > 3 * T) mal.push('no llega por atrás');
    getContentOf(e).enemies.length = 0; sala(e).cleared = true; corre(e, 4, () => quieto(e)); if (cruza(e, 'W') !== '2,0') mal.push('no regresa'); juega(e); if (cruza(e, 'E') !== '3,0' || !sala(e).techo) mal.push('por la puerta cambia'); juega(e); if (cruza(e, 'E') !== '4,0' || sala(e).techo) mal.push('el de adelante también es techo');
    const d = alPie(); if (cruza(d, 'E') !== '3,0' || sala(d).techo) return 'por la puerta sube'; juega(d); getContentOf(d).enemies.length = 0; sala(d).cleared = true; corre(d, 4, () => quieto(d)); cruza(d, 'W'); juega(d); if (sube(d) || sala(d, '3,0').techo) mal.push('ya adentro, todavía deja subir'); return mal;
  });
  prueba('techo, arriba está la mitad de los guardias y adentro uno más', () => {
    const mal: string[] = []; for (let n = 0; n < 40; n++) for (const gx of [3, 6]) {
      // El mismo vagón, con la misma suerte, puesto donde no hay escalera antes: así se sabe cuántos le tocaban.
      const cuenta = (como: 'lejos' | 'dentro' | 'techo', arriba = false) => { const e = alPie('CUANTOS' + n, TREN + n % 4, gx - 1), k = como === 'lejos' ? '19,0' : key(gx, 0); if (como !== 'dentro' && arriba) ponTecho(e.map, key(gx, 0), e.run.seed); if (como === 'lejos') e.map.rooms.set(k, { ...structuredClone(sala(e, key(gx, 0))), gx: 19, techo: undefined }); setGameRandomSeed('G' + n); enterRoom(e, k, 'E'); return getContentOf(e).enemies.length; };
      const a = cuenta('lejos'), d = cuenta('dentro'), b = cuenta('lejos', true), t = cuenta('techo', true); if (d !== Math.min(10, a + 1)) mal.push(`${n}: de ${a}, adentro ${d}`); if (t !== Math.ceil(b / 2)) mal.push(`${n}: de ${b}, arriba ${t}`);
    } return mal;
  });
  prueba('techo, arriba un tercio de las monedas', () => {
    const suma = (techo: boolean) => { let s = 0; for (let n = 0; n < 90; n++) { const e = alPie('MONEDAS' + n, TREN + n % 4); if (techo) sube(e); else enterRoom(e, '3,0', 'E'); juega(e); const c = getContentOf(e); setGameRandomSeed('M' + n); for (const g of [...c.enemies]) killEnemy(e, g, c); s += c.pickups.filter(p => p.type === 'crumb').reduce((x, p) => x + p.value, 0); } return s; };
    const a = suma(true), d = suma(false), k = a / d; return (k < .24 || k > .4) && `arriba ${a.toFixed(0)} y adentro ${d.toFixed(0)}: ${(k * 100).toFixed(0)} de cada cien`;
  });
  prueba('techo, adentro hay un cofre seguro que se abre al limpiar y arriba no', () => {
    const mal: string[] = []; for (const gx of [3, 6]) for (let n = 0; n < 12; n++) {
      const e = alPie('COFRE' + n, TREN + n % 4, gx - 1); enterRoom(e, key(gx, 0), 'E'); juega(e); const c = getContentOf(e); if (!c.chest) return `sin cofre en el ${gx + 1}`; if (c.enemies.some(g => Math.hypot(g.x + g.size / 2 - c.chest!.x - 10, g.y + g.size / 2 - c.chest!.y - 8) < 26)) mal.push('un guardia encima del cofre');
      const abre = () => { e.player.x = c.chest!.x + 3; e.player.y = c.chest!.y + 20; e.player.iFrames = 99; usar(e); corre(e, 2); quieto(e); return c.chest!.opened; }; if (n) continue; if (abre()) mal.push('se abre peleando'); c.enemies.length = 0; c.suceso = undefined; corre(e, 6, () => { quieto(e); e.player.iFrames = 9; }); if (!sala(e).cleared) return 'no se limpia'; if (!abre()) mal.push('no se abre limpio');
    }
    const e = alPie(); sube(e); if (getContentOf(e).chest) mal.push('hay cofre arriba'); const o = alPie('COFRE', TREN, 5); enterRoom(o, '1,0', null); if (getContentOf(o).chest) mal.push('hay cofre en un vagón cualquiera'); return mal;
  });
  prueba('techo, solo chimeneas y respiraderos, con cuatro chimeneas o más y todo a la mano', () => {
    const mal: string[] = [], vistas = new Set<string>(); for (let n = 0; n < 160; n++) {
      const e = alPie('TEJADO' + n, TREN + n % 4, n % 2 ? 2 : 5); if (!sube(e)) return 'no sube'; const r = sala(e), l = tipos(r); vistas.add(r.template!.split('/')[0]); if (l.some(q => q.n !== NIVEL_TECHO || q.f !== 5 && q.f !== 9)) mal.push(`${r.template}: hay otro mueble`);
      const ch = l.filter(q => q.f === 5).length; if (ch < 4) mal.push(`${r.template}: ${ch} chimeneas`); if (l.length > 11) mal.push(`${r.template}: ${l.length} cosas`); const todo = r.layout.flat().filter(t => t === 0).length; if (alcance(r.layout, r) !== todo) mal.push(`${r.template}: hay rincones sin paso`);
      for (const g of getContentOf(e).enemies) if (r.layout[Math.floor((g.y + g.size / 2) / T)][Math.floor((g.x + g.size / 2) / T)] >= BASE) mal.push(`${r.template}: un guardia en la chimenea`);
    } if (vistas.size < 4) mal.push(`solo ${vistas.size} techos distintos`); return mal;
  });

  prueba('viento, empuja a la cola una quinta parte de tu paso, a ti y a los guardias', () => {
    const e = arriba('AIRE', TREN + 1, { vacio: true }), mal: string[] = [], g = guardia(e, 480, 200, { stunned: 9999 }), t = guardia(e, 400, 90, { behavior: 'turret' }), gx = g.x, tx = t.x; e.player.x = 420; e.player.y = 160; const x0 = e.player.x, y0 = e.player.y; corre(e, 60, () => quieto(e));
    const d = x0 - e.player.x, debe = e.player.speed * 1.1 / 5 * 60; if (Math.abs(d - debe) > debe * .08) mal.push(`en un segundo te lleva ${d.toFixed(1)} y debía ${debe.toFixed(1)}`); if (Math.abs(e.player.y - y0) > .5) mal.push('empuja de lado'); if (Math.abs(gx - g.x - debe) > debe * .1) mal.push(`al guardia ${(gx - g.x).toFixed(1)}`); if (t.x !== tx) mal.push('se lleva una torreta');
    const x1 = e.player.x; corre(e, 60, () => { e.keys = { [e.bindings.moveRight]: true }; }); const va = e.player.x - x1; e.player.x = 420; const x2 = e.player.x; corre(e, 60, () => { e.keys = { [e.bindings.moveLeft]: true }; }); const viene = x2 - e.player.x; if (va < 60 || viene < va * 1.3) mal.push(`hacia adelante ${va.toFixed(0)}, hacia atrás ${viene.toFixed(0)}`); return mal;
  });
  prueba('viento, no te saca del vagón ni te mete en una chimenea', () => {
    const e = arriba('AIRE', TREN, { vacio: true }), l = sala(e).layout; l[4][6] = BASE + NIVEL_TECHO * POR + 5; e.player.x = 9 * T; e.player.y = 4 * T + 14; corre(e, 400, () => { quieto(e); e.player.iFrames = 9; }); if (e.player.x < 6 * T + 20) return `atraviesa la chimenea: ${e.player.x.toFixed(0)}`;
    getContentOf(e).enemies.length = 0; sala(e).cleared = true; e.player.x = 100; e.player.y = 160; corre(e, 500, () => quieto(e)); return e.currentKey !== '3,0' && 'te regresa al otro vagón';
  });
  prueba('viento, las balas van más lento hacia adelante y más rápido hacia atrás, las tuyas y las de ellos', () => {
    const mal: string[] = []; for (const mia of [true, false]) {
      const vuela = (vx: number, vy: number) => { const e = arriba('BALAS', TREN, { vacio: true }); e.player.x = 60; e.player.y = 290; const b = bala(vx, vy, mia); e.projectiles = [b]; corre(e, 20, () => quieto(e)); return { x: b.x - 300, y: b.y - 176 }; }, de = mia ? 'la tuya' : 'la de ellos';
      const a = vuela(4, 0).x, d = -vuela(-4, 0).x, s = vuela(0, 4), k = vuela(3, 3); if (a >= 76 || a < 52) mal.push(`${de} hacia adelante ${a.toFixed(0)} de 80`); if (d <= 84 || d > 108) mal.push(`${de} hacia atrás ${d.toFixed(0)} de 80`); if (Math.abs(s.x) > .5 || Math.abs(s.y - 80) > 1) mal.push(`${de} de lado se tuerce`); if (Math.abs(k.x - k.y) > 1) mal.push(`${de} en diagonal se tuerce`);
    } return mal;
  });

  prueba('puente, cada nueve segundos, con segundo y medio de sombra', () => {
    const e = arriba('PUENTE', TREN, { vacio: true }), c = getContentOf(e), v = c.viga!, avisa: number[] = [], pasa: number[] = []; v.falta = 30; let antes = '';
    corre(e, 1700, i => { quieto(e); e.player.iFrames = 9; const q = v.avisa > 0 ? 'a' : v.pasa > 0 ? 'p' : ''; if (q !== antes) { if (q === 'a') avisa.push(i); if (q === 'p') pasa.push(i); antes = q; } });
    return [avisa.length < 3 && `solo ${avisa.length}`, avisa.slice(1).some((a, i) => Math.abs(a - avisa[i] - 540) > 1) && `avisa en ${avisa}`, pasa.some((p, i) => Math.abs(p - avisa[i] - 90) > 1) && `pasa en ${pasa}`, (CADA_PUENTE !== 540 || SOMBRA !== 90) && 'tiempos'].filter((x): x is string => !!x);
  });
  prueba('puente, quita medio corazón a quien agarre, guardias incluidos, una sola vez', () => {
    const e = arriba('PUENTE', TREN, { vacio: true }), v = getContentOf(e).viga!, a = guardia(e, 400, 90, { speed: 0 }), f = guardia(e, 200, 240, { flying: true, speed: 0 }); e.player.x = 300; e.player.y = 160; e.player.hp = 5; e.player.items = []; v.falta = 1; const antes = [a.hp, f.hp]; corre(e, 200, () => quieto(e));
    return [e.player.hp !== 4.5 && `a ti ${5 - e.player.hp}`, antes[0] - a.hp !== 8 && `al guardia ${antes[0] - a.hp}`, antes[1] - f.hp !== 8 && `al que vuela ${antes[1] - f.hp}`].filter((x): x is string => !!x);
  });
  prueba('puente, se libra esquivando o detrás de una chimenea', () => {
    const mal: string[] = [], K = BASE + NIVEL_TECHO * POR, pasa = (con: (e: GameEngine) => void, cada?: (e: GameEngine) => void) => { const e = arriba('LIBRA', TREN, { vacio: true }); e.player.hp = 5; e.player.items = []; e.player.x = 9 * T; e.player.y = 5 * T; con(e); getContentOf(e).viga!.falta = 1; const x = e.player.x, y = e.player.y; corre(e, 170, () => { quieto(e); if (cada) cada(e); else { e.player.x = x; e.player.y = y; } }); return 5 - e.player.hp; };
    if (pasa(() => {}) !== .5) mal.push('a descubierto no pega'); if (pasa(e => { sala(e).layout[5][10] = K + 5; }) !== 0) mal.push('la chimenea no cubre'); if (pasa(e => { sala(e).layout[5][8] = K + 5; }) !== .5) mal.push('cubre estando adelante de la chimenea'); if (pasa(e => { sala(e).layout[5][10] = K + 9; }) !== .5) mal.push('el respiradero cubre'); if (pasa(e => { sala(e).layout[2][10] = K + 5; }) !== .5) mal.push('cubre desde otra fila');
    let yaSalto = false; const s = pasa(() => { yaSalto = false; }, e => { const v = getContentOf(e).viga!; if (!yaSalto) { e.player.x = 9 * T; e.player.y = 5 * T; } if (v.pasa > 0 && !yaSalto && v.x! - e.player.x < 120) { yaSalto = true; e.keys = { [e.bindings.moveUp]: true }; handleDash(e); } }); if (!yaSalto) mal.push('no esquivó'); else if (s !== 0) mal.push(`esquivando quita ${s}`);
    const e = arriba('LIBRA', TREN + 2); if (resguardos(sala(e).layout).length !== tipos(sala(e)).filter(q => q.f === 5).length) mal.push('no marca todas las chimeneas'); return mal;
  });
  prueba('puente, arriba no hay túnel, curva ni frenón, y con el techo limpio no pasan puentes', () => {
    const e = arriba('CALMA', TREN + 3); corre(e, 900, () => { quieto(e); e.player.iFrames = 9; }); if (getContentOf(e).suceso) return 'hay sucesos de adentro'; const c = getContentOf(e); c.viga!.falta = 5; c.enemies.length = 0; let paso = 0; corre(e, 700, () => { quieto(e); if (c.viga!.avisa || c.viga!.pasa) paso++; }); return paso > 0 && `sigue pasando ${paso} cuadros`;
  });
  prueba('techo, el compartimento se alcanza por el tragaluz', () => {
    const mal: string[] = []; for (const gx of [2, 5]) { const e = alPie('LUZ', TREN + 1, gx); if (!sube(e)) return 'no sube'; const r = sala(e), d = r.doors.find((q): q is Dir => q === 'N' || q === 'S')!; if (!d) return `el ${gx + 2} no tiene compartimento`; const v = DIR_VECTORS[d], o = e.map.rooms.get(key(r.gx + v.x, r.gy + v.y))!; o.keyUnlocked = true; o.revealed = true; r.layout[d === 'N' ? 0 : r.layout.length - 1][(r.layout[0].length - 1) / 2] = 2; getContentOf(e).enemies.length = 0; r.cleared = true; corre(e, 3, () => quieto(e)); const k = cruza(e, d); if (k !== key(o.gx, o.gy)) mal.push(`${o.type}: se queda en ${k}`); juega(e); getContentOf(e).enemies.length = 0; sala(e).cleared = true; corre(e, 3, () => quieto(e)); if (cruza(e, d === 'N' ? 'S' : 'N') !== key(r.gx, r.gy) || !sala(e).techo) mal.push('no regresa al techo'); } return mal;
  });
  prueba('techo, un guardado arriba sigue arriba, con su viento y su puente a medias', () => conGuardado(() => {
    const e = arriba('GUARDA', TREN + 1), v = getContentOf(e).viga!; v.falta = 1; corre(e, 40, () => { quieto(e); e.player.iFrames = 9; }); e.testing = false; const antes = v.avisa, plano = JSON.stringify(sala(e).layout); const o = enTren('OTRO', { testing: false }); saveHeistCheckpoint(e, false); if (!resumeHeistGame(o)) return 'no se reanuda'; const c = getContentOf(o);
    return [!sala(o).techo && 'baja solo', JSON.stringify(sala(o).layout) !== plano && 'cambian las chimeneas', c.viga?.avisa !== antes && `el puente iba en ${antes} y va en ${c.viga?.avisa}`].filter((x): x is string => !!x);
  }));
  prueba('techo, el mismo código da el mismo techo y no cambia el resto del tren', () => {
    const uno = (n: number) => { const e = alPie('IGUAL' + n, TREN + n % 4); sube(e); return JSON.stringify([sala(e).template, sala(e).layout]); }, mal: string[] = [], van = new Set<string>(); for (let n = 0; n < 12; n++) { const a = uno(n); van.add(a); if (a !== uno(n)) mal.push(`${n} cambia`); } if (van.size < 6) mal.push(`solo ${van.size} de doce son distintos`);
    const e = alPie('IGUAL'), m = generateMap(TREN, 'IGUAL'); sube(e); for (const [k, r] of m.rooms) if (k !== '3,0' && k !== '2,0' && r.type !== RoomType.START && JSON.stringify(r.template) !== JSON.stringify(sala(e, k).template)) mal.push(`cambia ${k}`); return mal;
  });
}
