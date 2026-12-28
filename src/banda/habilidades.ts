// Lo que sabe hacer cada compañero de la banda. El motor pregunta aquí; los dibujos están en pintaBanda.ts.
import type { Enemy, GameEngine } from '../game/types';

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
