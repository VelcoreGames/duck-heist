// Las cuatro habilidades de la banda, jugadas con el motor de verdad. Solo las usa la revisión (?auditoria=1&atraco=1).
import { motorDe, guardia, conGuardado, corre, vida } from '../atraco/pruebas';
import { ACTIVE_ITEMS } from '../game/data';
import { ACTIVE_RULES } from '../game/itemRules';
import { bossPartsFor, confirmActiveSwap, damagePlayer, enterRoom, getContentOf, handleActiveItem, handleDash, makeEndlessRewards, restartCurrentMode, resumeEndlessGame, resumeHeistGame, rollItem, saveHeistCheckpoint, startEndlessGame, type GameEngine } from '../game/engine';
import { DIR_VECTORS, DOOR_TILE, GameState, OBSTACLE_BASE, RoomType } from '../game/constants';
import type { Enemy, PickupType } from '../game/types';
import { leer, recargaEsquive } from '../partida/lectura';
import { getIconPixels, ITEM_ART } from '../game/itemArt';
import { CABEN, DESCANSO, EMBESTIDA, embiste, esquivePide, gratis, interferencia, MAQUINAS, sinCorriente } from './habilidades';
import type { Quien } from './banda';
import { con, motor, type Casos } from './revisaBanda';

/** En una sala vacía, con ese compañero y sin nada que estorbe. */
export function enSala(quien: Quien): GameEngine {
  const e = con(quien), base = motorDe();
  e.map = base.map; e.contents = base.contents; e.currentKey = base.currentKey; e.floorIntroTimer = 0; e.state = GameState.PLAYING;
  Object.assign(e.player, { x: 113, y: 168, iFrames: 0 }); return e;
}
/** Una máquina o un guardia con su cabeza de verdad, a la derecha y listo para disparar. */
const vivo = (e: GameEngine, type: string, behavior: string, x = 260, y = 176, mas: Partial<Enemy> = {}) => guardia(e, x, y, { type, behavior, fireRate: 40, fireCooldown: 12, speed: 1, projectileType: 'pistol', stunned: 0, recover: 0, attackTimer: 40, attackCooldown: 60, ...mas } as Partial<Enemy>);
const CLASES: [string, string][] = [['security_camera', 'camera'], ['camara_movil', 'mobileCam'], ['dron_policial', 'drone'], ['toaster_turret', 'turret'], ['torreta_banco', 'turret'], ['robot_cajero', 'atm']];
const malas = (e: GameEngine) => e.projectiles.filter(p => !p.friendly).length;

export const INTERFERENCIA: Casos = {
  'apaga las cinco clases de máquina y a nadie más': () => conGuardado(() => [
    CLASES.map(([t]) => t).join() !== [...MAQUINAS].join() && `la lista de máquinas es ${[...MAQUINAS]}`,
    ...CLASES.flatMap(([type, b]) => {
      const e = enSala('radio'), q = vivo(e, type, b), x = q.x, y = q.y; handleActiveItem(e); e.drone = null; let tiros = 0;
      corre(e, 290, () => { tiros += malas(e); e.player.hp = 5; }); const alerta = e.alert;
      return [!sinCorriente(e, q) && `${type}: a los 290 cuadros ya prendió`, (q.x !== x || q.y !== y) && `${type}: caminó`, tiros > 0 && `${type}: disparó`, alerta > 0 && `${type}: subió la alerta`];
    }),
    (() => { const e = enSala('radio'), q = vivo(e, 'policia_pato', 'shooter'); handleActiveItem(e); e.drone = null; let tiros = 0; corre(e, 120, () => { tiros += malas(e); }); return !tiros && !sinCorriente(e, q) ? 'un guardia también se apagó' : sinCorriente(e, q) && 'cuenta a un guardia como máquina'; })(),
  ]),
  'a los cinco segundos todo vuelve a prender': () => conGuardado(() => CLASES.slice(1).flatMap(([type, b]) => { // la cámara fija solo mueve el reloj: tiene su propia prueba
    const e = enSala('radio'), q = vivo(e, type, b); handleActiveItem(e); e.drone = null; corre(e, 301); if (sinCorriente(e, q)) return [`${type}: sigue apagada`];
    let hizo = false; const x = q.x, y = q.y; corre(e, 600, () => { hizo ||= malas(e) > 0 || q.x !== x || q.y !== y || (q.healTimer ?? 0) > 0 || e.alert > 0 || (q.telegraph ?? 0) > 0; e.player.hp = 5; e.player.iFrames = 9; return hizo; });
    return [!hizo && `${type}: ya no volvió a hacer nada`];
  })),
  'apagadas también se rompen': () => conGuardado(() => { const e = enSala('radio'), q = vivo(e, 'torreta_banco', 'turret', 200, 176); handleActiveItem(e); corre(e, 200); return vida(q) <= 0 && 'el dron no le quitó nada'; }),
  'tocar una máquina apagada no lastima': () => conGuardado(() => { const e = enSala('radio'); vivo(e, 'robot_cajero', 'atm', 122, 176); handleActiveItem(e); corre(e, 60); return e.player.hp !== 5 && `quedó con ${e.player.hp}`; }),
  'el reloj de las cámaras se detiene': () => conGuardado(() => { const e = enSala('radio'), c = getContentOf(e); vivo(e, 'security_camera', 'camera', 380, 90); c.securityTimer = 200; handleActiveItem(e); e.drone = null; corre(e, 100); const a = c.securityTimer; corre(e, 230); return [a !== 200 && `bajó a ${a}`, c.securityTimer! >= 200 && 'ya no volvió a correr']; }),
  'a un jefe máquina se le apaga el cañón, y sigue peleando': () => conGuardado(() => {
    const juega = (apaga: boolean) => {
      const e = enSala('radio'), j = vivo(e, 'director_seguridad', 'boss', 300, 120, { isBoss: true, bossType: 'director_seguridad', size: 40, bossParts: bossPartsFor('director_seguridad'), bossPhase: 0, fireCooldown: 30 });
      if (apaga) handleActiveItem(e); e.drone = null; let t = 0, antes = 0; const hizo = new Set<string>(); corre(e, 290, () => { if (j.hace && j.hace !== 'pasea') hizo.add(j.hace); const n = malas(e); if (n > antes) t += n - antes; antes = n; e.player.hp = 5; e.player.iFrames = 9; }); return { t, j, hizo, apagado: sinCorriente(e, j) };
    };
    const si = juega(true), no = juega(false); return [si.apagado && 'el jefe se apagó', !si.hizo.size && 'el jefe dejó de pelear', (si.hizo.has('rafaga') || si.hizo.has('laser')) && `usó el cañón: ${[...si.hizo]}`, no.t <= si.t && `con cañón tira ${no.t} y sin él ${si.t}`, si.j.bossParts!.some(q => q.destroyed) && 'le rompió piezas'];
  }),
  'trae su propio dron esos segundos': () => conGuardado(() => { const e = enSala('radio'); handleActiveItem(e); const hay = e.drone?.life; corre(e, 302); return [hay !== 300 && `dron de ${hay} cuadros`, !!e.drone && 'el dron se quedó']; }),
  'recarga en doce segundos y nunca se queda prendida': () => conGuardado(() => {
    const e = enSala('radio'); handleActiveItem(e); const r = e.player.activeItemCooldown;
    // Con todas las rebajas de recarga y soltando y volviendo a tomar el aparato.
    e.player.items = ['recharged_quack', 'stolen_watch']; e.player.activeItemCooldown = 0; handleActiveItem(e); const doble = interferencia(e); let on = 0, off = 0, mas = 0, menos = 9999; corre(e, 1500, () => { e.player.activeItemCooldown = 0; handleActiveItem(e); if (interferencia(e) > 0) { if (off) menos = Math.min(menos, off); off = 0; mas = Math.max(mas, ++on); } else { on = 0; off++; } });
    return [r !== 720 && `recarga ${r}`, doble > 300 && 'se encimó', mas > 301 && `estuvo prendida ${mas} cuadros seguidos`, menos < DESCANSO - 2 && `solo descansó ${menos} cuadros`];
  }),
  'al cambiar de sala, morir o empezar otro nada queda apagado': () => conGuardado(() => {
    const e = enSala('radio'); handleActiveItem(e); const otra = [...e.map.rooms].find(([k, r]) => k !== e.currentKey && r.type === RoomType.COMBAT)![0]; enterRoom(e, otra, 'E'); const sala = interferencia(e);
    const m = enSala('radio'); handleActiveItem(m); m.player.hp = .5; damagePlayer(m, 1, 'projectile'); corre(m, 400); const n = con('radio');
    return [sala > 0 && 'siguió en la otra sala', !!e.drone && 'el dron pasó a la otra sala', m.player.hp > 0 && 'no murió', interferencia(n) > 0 && 'el atraco nuevo empezó a oscuras'];
  }),
  'guardar y seguir no la deja prendida': () => conGuardado(() => {
    const e = con('radio', { testing: false }); e.state = GameState.PLAYING; handleActiveItem(e); saveHeistCheckpoint(e); const m = motor(), ok = resumeHeistGame(m);
    return [!ok && 'no siguió', interferencia(m) > 0 && 'siguió prendida', m.player.activeItem !== 'interferencia' && `trae ${m.player.activeItem}`, m.player.activeItemCooldown < 600 && 'guardar le regaló la recarga'];
  }),
  'se cambia por otro aparato y se puede volver a tomar': () => conGuardado(() => {
    const e = enSala('radio'), c = getContentOf(e); e.activeSwap = { itemId: 'crumb_drone', from: 'floor', srcIndex: 0, worldX: 120, worldY: 170, roomKey: e.currentKey }; c.items.push({ x: 112, y: 162, itemId: 'crumb_drone', isWeapon: false, isActive: true });
    confirmActiveSwap(e); return [e.player.activeItem !== 'crumb_drone' && `trae ${e.player.activeItem}`, !c.items.some(i => i.itemId === 'interferencia') && 'la Interferencia se perdió'];
  }),
  'nunca sale en salas, tiendas ni Colección': () => conGuardado(() => {
    const e = con('radio'); let n = 0; for (let i = 0; i < 5000; i++) if (rollItem(e, i % 3) === 'interferencia') n++;
    return [n > 0 && `salió ${n} veces`, 'interferencia' in Object.fromEntries(Object.entries(ACTIVE_ITEMS)) && 'se cuenta entre los aparatos', !ACTIVE_ITEMS.interferencia && 'no tiene ficha', ACTIVE_RULES.interferencia.duration !== 300 && 'no dura 300', (!ITEM_ART.interferencia || getIconPixels('interferencia').filter(Boolean).length < 40) && 'no tiene dibujo propio'];
  }),
};

/** Esquiva hacia ese lado con las teclas de verdad y deja pasar los cuadros. */
function lanza(e: GameEngine, lado: 'right' | 'left' | 'up' | 'down', cuadros = 13, cada?: (i: number) => void) {
  const k = { right: 'moveRight', left: 'moveLeft', up: 'moveUp', down: 'moveDown' }[lado] as 'moveRight', tecla = e.bindings[k]; e.keys[tecla] = true; handleDash(e); e.keys[tecla] = false; corre(e, cuadros, cada && (i => { cada(i); }));
}
/** Una bala justo donde va a estar en el cuadro siguiente. */
const bala = (e: GameEngine, damage = 1) => e.projectiles.push({ x: e.player.x + 7 + (e.player.dashTimer > 0 ? e.player.dashDir.x * 6 : 0), y: e.player.y + 8, vx: 0, vy: 0, type: 'enemy_bullet', damage, friendly: false, piercing: false, explode: 0, lifetime: 40, maxLifetime: 40, hitEnemies: new Set() } as never);

export const EMBISTE: Casos = {
  'pega doce una sola vez, empuja y marea': () => conGuardado(() => {
    const e = enSala('bolillo'), a = guardia(e, 158, 176, { stunned: 0, recover: 0 }), b = guardia(e, 178, 180, { stunned: 0, recover: 0 }), x = a.x; lanza(e, 'right', 14);
    return [vida(a) !== 12 && `al primero le quitó ${vida(a)}`, vida(b) !== 12 && `al segundo le quitó ${vida(b)}`, a.x < x + 24 && `lo empujó ${a.x - x}`, ((a.stunned ?? 0) < 70 || (a.stunned ?? 0) > EMBESTIDA.mareo) && `mareado ${a.stunned}`];
  }),
  'llega más lejos que un esquive': () => conGuardado(() => { const m = (q: Quien) => { const e = enSala(q); lanza(e, 'right', 13); return e.player.x - 113; }; const b = m('bolillo'), p = m('pollito'); return b < p * 1.35 && `él ${b}, el pollito ${p}`; }),
  'tocar no lastima, una bala sí': () => conGuardado(() => {
    const e = enSala('bolillo'); guardia(e, 150, 176, { stunned: 0, recover: 0 }); lanza(e, 'right', 30); const toque = e.player.hp;
    const f = enSala('bolillo'); lanza(f, 'right', 3); bala(f); bala(f); corre(f, 3); const una = f.player.hp;
    const p = enSala('pollito'); lanza(p, 'right', 3); bala(p); corre(p, 3);
    return [toque !== 6 && `tocar lo dejó en ${toque}`, una !== 5 && `dos balas en el mismo cuadro lo dejaron en ${una}`, p.player.hp !== 5 && 'al pollito ya no lo cuida su esquive'];
  }),
  'al jefe le quita doce sin marearlo': () => conGuardado(() => { const e = enSala('bolillo'), j = guardia(e, 170, 176, { isBoss: true, bossType: 'nadie', size: 40, stunned: 0, recover: 0 }), x = j.x; lanza(e, 'right', 16); return [vida(j) !== 12 && `le quitó ${vida(j)}`, (j.stunned ?? 0) > 0 && 'se mareó', j.x !== x && 'lo movió', e.player.hp !== 6 && `quedó con ${e.player.hp}`]; }),
  'el escudo cede': () => conGuardado(() => { const e = enSala('bolillo'), q = guardia(e, 160, 176, { type: 'policia_antidisturbios', behavior: 'shielded', shieldAngle: Math.PI, stunned: 0, recover: 0, aguante: 5 }); lanza(e, 'right', 14); return [vida(q) !== 12 && `le quitó ${vida(q)}`, q.recover < 60 && `escudo abajo ${q.recover} cuadros`]; }),
  'recarga en 75 y las mejoras la bajan': () => conGuardado(() => {
    const n = (q: Quien, meta = 0, items: string[] = []) => { const e = enSala(q); e.metaLevels = { dash: meta }; e.player.items = items; handleDash(e); return e.player.dashCooldown; }, e = enSala('bolillo'); handleDash(e); const anillo = recargaEsquive(e);
    return [n('bolillo') !== 75 && `recarga ${n('bolillo')}`, n('pollito') !== 45 && `la del pollito es ${n('pollito')}`, n('bolillo', 2) !== 45 && `con dos mejoras ${n('bolillo', 2)}`, esquivePide(e.player) !== 75 && 'el anillo no sabe que son 75', Math.abs(anillo) > .01 && `el anillo empieza en ${anillo}`];
  }),
  'los objetos del esquive también valen': () => conGuardado(() => { const e = enSala('bolillo'), id = 'steel_wings', a = guardia(e, 158, 176, { stunned: 0, recover: 0 }); e.player.items = [id]; lanza(e, 'right', 14); return vida(a) !== 24 && `con ${id} quitó ${vida(a)}`; }),
  'no se atora en paredes, puertas ni muebles': () => conGuardado(() => {
    const mal: string[] = [], sale = (e: GameEngine, que: string, lado: 'left' | 'right') => { const x = e.player.x; e.keys[e.bindings[lado === 'left' ? 'moveLeft' : 'moveRight']] = true; corre(e, 40); if (Math.abs(e.player.x - x) < 20) mal.push(`${que}: se quedó en ${e.player.x.toFixed(0)}`); if (e.player.dashTimer) mal.push(`${que}: sigue embistiendo`); };
    const a = enSala('bolillo'); a.player.x = 36; a.player.y = 100; lanza(a, 'left', 20); sale(a, 'pared', 'right');
    const b = enSala('bolillo'), s = b.map.rooms.get(b.currentKey)!; s.layout[5][6] = OBSTACLE_BASE; b.player.x = 170; b.player.y = 178; lanza(b, 'right', 20); if (b.player.x > 6 * 32) mal.push('atravesó el mueble'); sale(b, 'mueble', 'left');
    const c = enSala('bolillo'), r = c.map.rooms.get(c.currentKey)!, d = r.doors[0], antes = c.currentKey, W = r.layout[0].length * 32, H = 352, pon = { N: [W / 2 - 7, 40], S: [W / 2 - 7, H - 56], W: [40, H / 2 - 8], E: [W - 54, H / 2 - 8] }[d];
    c.player.x = pon[0]; c.player.y = pon[1]; for (const q of c.map.rooms.values()) { q.cleared = true; q.keyUnlocked = true; q.revealed = true; } lanza(c, { N: 'up', S: 'down', W: 'left', E: 'right' }[d] as 'up', 60);
    if (c.currentKey === antes) mal.push('no cruzó la puerta'); if (c.player.dashTimer) mal.push('entró embistiendo sin fin');
    return mal;
  }),
  'si una bala lo tumba embistiendo, el siguiente empieza bien': () => conGuardado(() => { const e = enSala('bolillo'); e.player.hp = 1; lanza(e, 'right', 4); bala(e); corre(e, 2); const murio = e.player.hp <= 0; restartCurrentMode(e); return [!murio && 'no murió', !embiste(e.player) && 'el siguiente ya no es Bolillo', (e.player.dashTimer > 0 || e.player.hp !== 6) && 'empezó mal']; }),
};

/** Le pone comida debajo de las patas y deja pasar un cuadro. */
function pisa(e: GameEngine, ...comida: string[]) { for (const type of comida) { getContentOf(e).pickups.push({ x: e.player.x + 7, y: e.player.y + 8, type: type as PickupType, value: 1, lifetime: 99999 }); corre(e, 1); } }
const enElSuelo = (e: GameEngine) => getContentOf(e).pickups.map(p => p.type).join();
const lleva = (e: GameEngine) => (e.player.tupper ?? []).join();
const golpe = (e: GameEngine, fuerte = false) => { e.player.iFrames = 0; e.player.firstHitUsed = true; damagePlayer(e, fuerte ? 2 : 1, 'projectile'); };
/** Baja por la escalera como quien juega. */
export function baja(e: GameEngine) { const c = getContentOf(e), k = e.bindings.interact; c.stairs = { x: 200, y: 160, unlocked: true, glow: 1 }; e.player.x = 209; e.player.y = 168; e.keys[k] = true; const antes = e.map.floorIndex; for (let i = 0; i < 400 && e.map.floorIndex === antes; i++) { e.keys[k] = true; corre(e, 1); } e.keys[k] = false; e.state = GameState.PLAYING; e.floorIntroTimer = 0; return e.map.floorIndex === antes + 1; }

export const PARA_LLEVAR: Casos = {
  'con la vida llena guarda la comida, hasta tres': () => conGuardado(() => { const e = enSala('tupper'); pisa(e, 'baguette', 'hp', 'croissant', 'torta'); return [CABEN !== 3 && `caben ${CABEN}`, lleva(e) !== 'baguette,hp,croissant' && `lleva ${lleva(e)}`, enElSuelo(e) !== 'torta' && `en el suelo quedó ${enElSuelo(e)}`, e.player.hp !== 7 && 'cambió su vida']; }),
  'herida se la come como todos': () => conGuardado(() => { const e = enSala('tupper'); e.player.hp = 4; pisa(e, 'baguette'); return [e.player.hp !== 6 && `quedó con ${e.player.hp}`, lleva(e) !== '' && 'la guardó']; }),
  'nadie más trae tupper': () => conGuardado(() => (['pollito', 'radio', 'bolillo', 'ganzua'] as Quien[]).map(q => { const e = enSala(q); pisa(e, 'hp'); return (lleva(e) || enElSuelo(e) !== 'hp') && `${q} se la llevó`; })),
  'en un corazón se come la primera': () => conGuardado(() => {
    const e = enSala('tupper'); e.player.tupper = ['baguette', 'hp']; e.player.hp = 3; golpe(e); const dos = [e.player.hp, lleva(e)].join(' '); golpe(e); const uno = [e.player.hp, lleva(e)].join(' '); golpe(e); golpe(e); const otra = [e.player.hp, lleva(e)].join(' ');
    return [dos !== '2 baguette,hp' && `en dos corazones: ${dos}`, uno !== '3 hp' && `al llegar a uno: ${uno}`, otra !== '2 ' && `la segunda vez: ${otra}`];
  }),
  'el cuernito guardado también acelera': () => conGuardado(() => { const e = enSala('tupper'); e.player.tupper = ['croissant']; e.player.hp = 2; golpe(e); return e.player.speedBoost < 300 && 'no aceleró'; }),
  'un golpe doble que la tumba no se perdona': () => conGuardado(() => { const e = enSala('tupper'); e.player.tupper = ['torta', 'torta']; e.player.hp = 2; golpe(e, true); return [e.player.hp > 0 && `revivió con ${e.player.hp}`, lleva(e) !== 'torta,torta' && 'comió ya caída']; }),
  'con Pico de cristal y Sin hora de comer': () => conGuardado(() => {
    const mal: string[] = [];
    const e = enSala('tupper'); e.player.maxHp = 3; e.player.hp = 3; pisa(e, 'baguette'); golpe(e); golpe(e); if (e.player.hp !== 3 || lleva(e)) mal.push(`con tres corazones: ${e.player.hp} y lleva ${lleva(e)}`);
    const u = enSala('tupper'); u.player.maxHp = 1; u.player.hp = 1; u.player.tupper = ['hp']; u.player.shield = 1; golpe(u); if (lleva(u) !== 'hp') mal.push('se la comió con la vida llena');
    const d = enSala('tupper'); d.gameMode = 'daily'; d.daily.modifiers = ['NO_LUNCH'] as never; d.player.tupper = ['baguette']; d.player.hp = 2; golpe(d); if (Math.abs(d.player.hp - 2.3) > .001) mal.push(`sin hora de comer quedó con ${d.player.hp}`);
    return mal;
  }),
  'pasa de piso y sobrevive a guardar': () => conGuardado(() => {
    const e = con('tupper', { testing: false }); e.state = GameState.PLAYING; e.floorIntroTimer = 0; e.player.tupper = ['baguette', 'hp']; const bajo = baja(e), tras = lleva(e); saveHeistCheckpoint(e); const m = motor(), ok = resumeHeistGame(m);
    return [!bajo && 'no bajó', tras !== 'baguette,hp' && `al bajar lleva ${tras}`, !ok && 'no siguió', lleva(m) !== 'baguette,hp' && `al seguir lleva ${lleva(m)}`];
  }),
  'un tupper dañado se limpia al seguir': () => conGuardado(() => [['hp', 'nada', null, 7, 'torta', 'hp', 'hp', 'hp'], 'baguette', null, { 0: 'hp' }].flatMap((t, i) => {
    const e = con('tupper', { testing: false }); e.state = GameState.PLAYING; (e.player as { tupper: unknown }).tupper = t; saveHeistCheckpoint(e); const m = motor(), ok = resumeHeistGame(m), debe = i ? '' : 'hp,torta,hp';
    return [!ok && `caso ${i}: no siguió`, (!Array.isArray(m.player.tupper) || lleva(m) !== debe) && `caso ${i}: ${JSON.stringify(m.player.tupper)}`];
  })),
  'en el sin fin también se limpia lo dañado y nada sigue prendido': () => conGuardado(() => [
    ...[['hp', 'nada', 7, 'torta'], 'baguette', 7].flatMap((t, i) => {
      const e = con('tupper'); e.endless.round = 4; const debe = i ? '' : 'hp,torta';
      localStorage.setItem('duckheist_endless_checkpoint', JSON.stringify({ version: 1, difficulty: 'normal', player: { ...e.player, tupper: t }, endless: e.endless, run: e.run, stats: e.stats }));
      const m = motor(), ok = resumeEndlessGame(m); let ve = ''; try { ve = leer(m).tupper?.join() ?? 'nada'; } catch (x) { ve = `se cae: ${(x as Error).message}`; }
      return [!ok && `caso ${i}: no siguió`, ve !== debe && `caso ${i}: ${ve}`];
    }),
    (() => {
      const e = enSala('radio'); e.endless.round = 4; handleActiveItem(e);
      localStorage.setItem('duckheist_endless_checkpoint', JSON.stringify({ version: 1, difficulty: 'normal', player: e.player, endless: e.endless, run: e.run, stats: e.stats }));
      resumeEndlessGame(e); return (interferencia(e) > 0 || !!e.drone) && 'la Interferencia de antes sigue prendida';
    })(),
  ]),
  'la pantalla lo enseña junto a los corazones': () => conGuardado(() => { const e = enSala('tupper'); e.player.tupper = ['hp']; const f = leer(e), p = leer(enSala('pollito')); return [f.tupper?.join() !== 'hp' && `la foto dice ${f.tupper}`, p.tupper !== null && 'al pollito también le sale']; }),
};

/** Junto a una puerta con llave de ese tipo, con la sala en calma. */
function anteUnaPuerta(quien: Quien, tipos: RoomType[], llaves = 0) {
  const e = enSala(quien), r = e.map.rooms.get(e.currentKey)!, p = e.player; p.bankKeys = llaves; r.cleared = true;
  r.doors.forEach((d, i) => { const v = DIR_VECTORS[d], q = e.map.rooms.get(`${r.gx + v.x},${r.gy + v.y}`)!; q.type = tipos[i % tipos.length]; q.keyUnlocked = false; q.revealed = true; q.template = undefined; });
  const ve = (i: number) => { const t = DOOR_TILE[r.doors[i]]; p.x = Math.max(36, Math.min(r.layout[0].length * 32 - 50, t.x * 32 + 9)); p.y = Math.max(36, Math.min(300, t.y * 32 + 8)); };
  const abre = () => { e.keys[e.bindings.interact] = true; corre(e, 1); e.keys[e.bindings.interact] = false; }, abiertas = () => r.doors.filter(d => { const v = DIR_VECTORS[d]; return e.map.rooms.get(`${r.gx + v.x},${r.gy + v.y}`)!.keyUnlocked; }).length;
  return { e, r, ve, abre, abiertas };
}
export const MANO_FINA: Casos = {
  'la primera puerta con llave es gratis, la segunda cobra': () => conGuardado(() => [RoomType.ITEM, RoomType.SHOP, RoomType.SECRET].flatMap(tipo => {
    const { e, r, ve, abre, abiertas } = anteUnaPuerta('ganzua', [tipo], 0), n = tipo === RoomType.SECRET ? 2 : 1; if (r.doors.length < 2) return ['la sala de prueba no tiene dos puertas'];
    ve(0); abre(); const una = abiertas(); ve(1); abre(); const sin = abiertas(); e.player.bankKeys = n; abre(); return [una !== 1 && `${tipo}: no abrió gratis`, gratis(e) && `${tipo}: sigue siendo gratis`, sin !== 1 && `${tipo}: abrió dos gratis`, (abiertas() !== 2 || e.player.bankKeys !== 0) && `${tipo}: la segunda dejó ${e.player.bankKeys} llaves`];
  })),
  'no gasta las llaves que ya trae': () => conGuardado(() => { const { e, ve, abre } = anteUnaPuerta('ganzua', [RoomType.ITEM], 2); ve(0); abre(); return e.player.bankKeys !== 2 && `quedó con ${e.player.bankKeys}`; }),
  'el letrero dice que es gratis hasta que la usa': () => conGuardado(() => {
    const { e, ve, abre } = anteUnaPuerta('ganzua', [RoomType.SHOP]); ve(0); const a = leer(e).cerca; abre(); ve(1); const b = leer(e).cerca, o = anteUnaPuerta('pollito', [RoomType.SHOP]); o.ve(0); const c = leer(o.e).cerca;
    return [a?.clase !== 'puerta' && `cerca hay ${a?.clase}`, a?.nota !== 'Gratis con la ganzúa.' && `dice ${a?.nota}`, a?.accion !== 'Abrir' && 'no ofrece abrir', !!a?.precio && 'todavía pide llaves', !b?.precio && 'la segunda no pide llave', !c?.precio && 'al pollito tampoco le cobran'];
  }),
  'vuelve a tenerla en cada piso': () => conGuardado(() => { const { e, ve, abre } = anteUnaPuerta('ganzua', [RoomType.ITEM]); ve(0); abre(); const usada = !gratis(e), bajo = baja(e); return [!usada && 'no la gastó', !bajo && 'no bajó', !gratis(e) && 'en el piso nuevo ya no la trae']; }),
  'guardar no se la devuelve': () => conGuardado(() => { const e = con('ganzua', { testing: false }); e.state = GameState.PLAYING; e.player.manoFina = false; saveHeistCheckpoint(e); const m = motor(); resumeHeistGame(m); return gratis(m) && 'al seguir vuelve a ser gratis'; }),
  'en el sin fin escoge entre cuatro': () => conGuardado(() => (['ganzua', 'pollito'] as Quien[]).flatMap(q => [3, 5, 7, 8, 10, 13].map(ronda => {
    const e = con(q); startEndlessGame(e, q); Object.assign(e.endless, { round: ronda, alert: 0 });
    const o = makeEndlessRewards(e), ids = o.flatMap(x => x.itemId ? [x.itemId] : []); return (o.length !== (q === 'ganzua' ? 4 : 3) || new Set(ids).size !== ids.length) && `${q}, ronda ${ronda}: ${o.map(x => x.itemId ?? x.kind)}`;
  }))),
};
