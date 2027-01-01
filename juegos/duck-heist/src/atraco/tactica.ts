// Cómo se ponen de acuerdo los guardias normales: no tiran contra un mueble, no disparan todos a la vez y llegan por lados distintos.
import { equivale } from '../tren/tren';
import type { Enemy, GameEngine, RoomContent } from '../game/types';

/** Los que tiran de lejos, y cuántos cuadros antes de soltar el tiro empiezan a avisar. */
const AVISA: Record<string, number> = { chaser_shooter: 18, shooter: 14, shotgunner: 44, captain: 35, medic: 24, atm: 20, sniper: 62 };
/** Los que se te echan encima. */
const LLEGAN = new Set(['chaser', 'chaser_shooter', 'k9']), LADOS = [0, .6, -.6, 1, -1];
/** Quién ya empezó a apuntar este tiro, y en qué cuadro apuntó el último de cada sala. */
const apuntando = new WeakSet<Enemy>(), ultimo = new WeakMap<RoomContent, number>();

/** Cuadros entre que apunta uno y apunta el siguiente: abajo se dan menos tiempo. */
export const entreGuardias = (piso: number) => Math.max(5, 15 - equivale(piso) * 2);

/**
 * Justo antes de avisar su tiro, ¿le toca esperar? `tapado`: hay un mueble en medio y tiene que caminar hasta verte.
 * `turno`: otro acaba de apuntar. Nulo: que siga con lo suyo. Una vez que apunta, ya no se arrepiente.
 */
export function espera(e: GameEngine, c: RoomContent, q: Enemy, teVe: () => boolean): 'tapado' | 'turno' | null {
  const t = AVISA[q.behavior]; if (t === undefined || q.isBoss || q.burst > 0) return null;
  if (q.fireCooldown > t + 1) { apuntando.delete(q); return null; }
  if (apuntando.has(q)) return null;
  const antes = ultimo.get(c) ?? -999, falta = teVe() ? e.frame - antes >= 0 && e.frame - antes < entreGuardias(e.map.floorIndex) ? 'turno' : null : 'tapado';
  if (!falta) { apuntando.add(q); ultimo.set(c, e.frame); return null; }
  q.fireCooldown = t + 1; q.telegraph = 0; return falta;
}

/** Cuánto se abre cada quien al acercarse, para no llegar todos en fila. De cerca ya va derecho. */
export function porSuLado(c: RoomContent, q: Enemy, d: number): number {
  if (d < 70 || !LLEGAN.has(q.behavior)) return 0;
  let n = 0; for (const o of c.enemies) if (o !== q && o.hp > 0 && o.id < q.id && LLEGAN.has(o.behavior)) n++;
  return LADOS[n % LADOS.length] * Math.min(1, (d - 70) / 90);
}
