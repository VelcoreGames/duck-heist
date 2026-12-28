// La paloma con radio: se queda quieta y llama al banco. Si la golpeas antes de que termine, ya no avisa.
import type { Enemy, GameEngine, RoomContent } from '../game/types';
import { conSirenas, subeAlerta } from './alerta';

export const ESPERA_RADIO = 90;
export const TIEMPO_RADIO = 240;
/** Un cuadro de la paloma. Devuelve `true` mientras está llamando: ni camina ni dispara. */
export function pasoRadio(e: GameEngine, q: Enemy, c: RoomContent, avisa: () => void): boolean {
  if (q.type !== 'security_pigeon' || !conSirenas(e)) return false;
  if (!q.radio) { if (c.palomaAviso || c.combatTimer < ESPERA_RADIO || q.hurtTimer > 0) return false; c.palomaAviso = true; q.radio = 1; q.telegraph = 0; return true; }
  if (q.hurtTimer > 0) { q.radio = undefined; return false; }
  if (++q.radio < TIEMPO_RADIO) return true;
  q.radio = undefined; subeAlerta(e, 'paloma'); avisa(); return false;
}
