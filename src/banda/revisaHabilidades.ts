// Las cuatro habilidades de la banda, jugadas con el motor de verdad. Solo las usa la revisión (?auditoria=1&atraco=1).
import { motorDe, guardia, conGuardado, corre, vida } from '../atraco/pruebas';
import { ACTIVE_ITEMS } from '../game/data';
import { ACTIVE_RULES } from '../game/itemRules';
import { bossPartsFor, confirmActiveSwap, damagePlayer, enterRoom, getContentOf, handleActiveItem, resumeHeistGame, rollItem, saveHeistCheckpoint, type GameEngine } from '../game/engine';
import { GameState, RoomType } from '../game/constants';
import type { Enemy } from '../game/types';
import { getIconPixels, ITEM_ART } from '../game/itemArt';
import { DESCANSO, interferencia, MAQUINAS, sinCorriente } from './habilidades';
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
  'del jefe solo callan sus torretas y cámaras': () => conGuardado(() => {
    const juega = (apaga: boolean) => {
      const e = enSala('radio'), j = vivo(e, 'director_seguridad', 'boss', 300, 120, { isBoss: true, bossType: 'director_seguridad', size: 40, bossParts: bossPartsFor('director_seguridad'), bossPhase: 0, fireCooldown: 30 });
      if (apaga) handleActiveItem(e); e.drone = null; let t = 0, antes = 0; corre(e, 290, () => { const n = malas(e); if (n > antes) t += n - antes; antes = n; e.player.hp = 5; e.player.iFrames = 9; }); return { t, j, apagado: sinCorriente(e, j) };
    };
    const si = juega(true), no = juega(false); return [si.apagado && 'el jefe se apagó', si.t === 0 && 'el jefe dejó de pelear', no.t <= si.t && `con torretas tira ${no.t} y sin ellas ${si.t}`, si.j.bossParts!.some(q => q.destroyed) && 'le rompió piezas'];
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
