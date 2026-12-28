// Lo que sabe hacer cada compañero de la banda. El motor pregunta aquí; los dibujos están en pintaBanda.ts.
import { DASH_COOLDOWN } from '../game/constants';
import type { Enemy, GameEngine } from '../game/types';
import { FOODS } from '../game/itemRules';
import { quienEs } from './banda';

// --- Interferencia (Radio) ---------------------------------------------------------------------
/** Lo que tiene enchufe. A los jefes no los apaga: solo callan sus torretas y cámaras. */
export const MAQUINAS = new Set(['security_camera', 'camara_movil', 'dron_policial', 'toaster_turret', 'torreta_banco', 'robot_cajero']);
/** Lo mínimo que hay corriente entre una Interferencia y otra, por más rebajas de recarga que traiga. */
export const DESCANSO = 180;
/** Cuadros que le quedan prendida. El motor cuenta desde lo que dura más el descanso. */
export const interferencia = (e: GameEngine) => Math.max(0, e.interferencia - DESCANSO);
export const sinCorriente = (e: GameEngine, q: Enemy) => interferencia(e) > 0 && !q.isBoss && MAQUINAS.has(q.type);
/** Aprieta el botón de Radio. Falso si todavía hay una prendida o descansando. */
export function interfiere(e: GameEngine, dura: number): boolean {
  if (e.interferencia > 0) return false;
  e.interferencia = dura + DESCANSO; return true;
}
/** Un cuadro. Cuando se acaba lo prendido, el descanso sigue contando. */
export function pasoInterferencia(e: GameEngine) { if (e.interferencia > 0) e.interferencia--; }
/** Al cambiar de sala se acaba: nada se queda apagado, pero el descanso se respeta. */
export function cortaInterferencia(e: GameEngine) { e.interferencia = Math.min(e.interferencia, DESCANSO); }
/** Suelta lo que estaba a punto de hacer y se queda quieta. */
export function duerme(q: Enemy) { q.windup = 0; q.telegraph = 0; q.chargeTimer = 0; q.vx = 0; q.vy = 0; }

// --- Embestida (Bolillo) -----------------------------------------------------------------------
type Player = GameEngine['player'];
/** Lo que pega, los cuadros que marea y que dura, y su recarga; el esquive de los demás pide 45. */
export const EMBESTIDA = { golpe: 12, mareo: 90, cuadros: 13, recarga: 75 };
/** Cuadros después de embestir en que chocar todavía no lastima: sale de entre los que tumbó. */
const RESPIRO = 14;
export const embiste = (p: Player) => quienEs(p) === 'bolillo';
export const esquivePide = (p: Player) => embiste(p) ? EMBESTIDA.recarga : DASH_COOLDOWN;
/** Las balas sí lo alcanzan embistiendo; a los demás, su esquive los cuida de todo. */
export const libraBalas = (p: Player) => p.dashTimer > 0 && !embiste(p);
export const libraToques = (p: Player) => p.dashTimer > 0 || embiste(p) && p.dashHasteTimer > 120 - EMBESTIDA.cuadros - RESPIRO;

// --- Para llevar (Doña Tupper) -----------------------------------------------------------------
export const CABEN = 3;
export const traeTupper = (p: Player) => quienEs(p) === 'tupper';
const esComida = (id: string) => Object.keys(FOODS).includes(id);
/** Lo que trae, siempre en una lista limpia: solo comida que existe y no más de la que cabe. */
export const sanaTupper = (raw: unknown): string[] => Array.isArray(raw) ? raw.filter((id): id is string => typeof id === 'string' && esComida(id)).slice(0, CABEN) : [];
/** Con la vida llena, la comida que pisa se va al tupper. Falso si no cabe o no es ella. */
export function guardaComida(e: GameEngine, tipo: string): boolean {
  const p = e.player, t = p.tupper ??= [];
  if (!traeTupper(p) || t.length >= CABEN || !esComida(tipo)) return false;
  t.push(tipo); return true;
}
/** Después de un golpe: si quedó en un corazón y sigue en pie, saca lo primero que guardó. Quien llama la cura. */
export function comeDelTupper(e: GameEngine): string | null {
  const p = e.player;
  return traeTupper(p) && p.hp > 0 && p.hp <= 1 && p.hp < p.maxHp ? p.tupper?.shift() ?? null : null;
}

// --- Mano fina (Ganzúa) ------------------------------------------------------------------------
/** ¿La próxima puerta con llave de este piso se abre gratis? */
export const gratis = (e: GameEngine) => quienEs(e.player) === 'ganzua' && !!e.player.manoFina && e.gameMode !== 'endless';
/** Cuántas cajas hay para escoger en el Atraco sin fin. */
export const cajasSinFin = (e: GameEngine) => quienEs(e.player) === 'ganzua' ? 4 : 3;
