// Lo que las presentaciones necesitan saber y el motor no guarda: desde cuándo están en pantalla,
// cómo se saltan y qué había al llegar al piso, para contar lo que ganaste en él.
import { GameState as S, HEIST_INTRO_SKIP_AFTER } from '../game/constants';
import type { GameEngine } from '../game/types';
import { esSucursal, esTren } from '../tren/tren';

/** Reloj del motor que acorta cada una y en cuántos cuadros la deja. Piso limpio cambia de piso al llegar a 55. */
const CORTE: Partial<Record<S, ['heistIntroTimer' | 'floorIntroTimer' | 'floorClearTimer' | 'bossIntroTimer', number]>> = {
  [S.HEIST_INTRO]: ['heistIntroTimer', 8], [S.FLOOR_INTRO]: ['floorIntroTimer', 6], [S.FLOOR_CLEAR]: ['floorClearTimer', 57], [S.BOSS_INTRO]: ['bossIntroTimer', 6],
};
export const presentando = (e: GameEngine) => !!CORTE[e.state];
/** Las que tapan la sala completa; la del jefe pasa en la misma sala. */
export const tapaTodo = (e: GameEngine) => presentando(e) && e.state !== S.BOSS_INTRO;

/** Lo que se está presentando pasa en el tren. Al empezar todavía no hay mapa: cuenta lo que escogiste. */
export const enElTren = (e: GameEngine) => e.state === S.HEIST_INTRO ? e.pendingMode === 'heist' && e.lugar === 'tren' : esTren(e.map.floorIndex);
export const enLaSucursal = (e: GameEngine) => e.state === S.HEIST_INTRO ? e.pendingMode === 'heist' && e.lugar === 'sucursal' : esSucursal(e.map.floorIndex);

interface Cuenta { migajas: number; enemigos: number; cosas: number }
const llevas = (e: GameEngine): Cuenta => ({ migajas: e.stats.breadStolen, enemigos: e.stats.enemiesDefeated, cosas: e.run.items });
const desde = new WeakMap<GameEngine, { estado: S; cuadro: number }>();
/** Por mapa, y no por número de piso: cada atraco estrena los suyos. */
const alLlegar = new WeakMap<GameEngine['map'], Cuenta & { entero: boolean }>();

/** Una vez por cuadro, después de mover el juego. */
export function sigue(e: GameEngine) {
  if (desde.get(e)?.estado !== e.state) desde.set(e, { estado: e.state, cuadro: e.frame });
  if (!alLlegar.has(e.map)) alLlegar.set(e.map, { ...llevas(e), entero: e.state === S.FLOOR_INTRO });
}
/** Cuadros que lleva en pantalla la presentación de ahora. */
export const transcurrido = (e: GameEngine) => { const d = desde.get(e); return d?.estado === e.state ? Math.max(0, e.frame - d.cuadro) : 0; };

/** Espacio, Enter, clic, A o un toque. Los primeros cuadros no cuentan: ese toque venía de la pelea o del menú. */
export function saltar(e: GameEngine): boolean {
  const c = CORTE[e.state];
  if (!c || transcurrido(e) < HEIST_INTRO_SKIP_AFTER || e[c[0]] <= c[1]) return false;
  e[c[0]] = c[1]; return true;
}

/** Lo que ganaste en este piso. Si retomaste el atraco a medio piso no se sabe: cuenta todo el atraco y lo dice. */
export function ganado(e: GameEngine): Cuenta & { entero: boolean } {
  const a = alLlegar.get(e.map), t = llevas(e);
  return a?.entero ? { entero: true, migajas: t.migajas - a.migajas, enemigos: t.enemigos - a.enemigos, cosas: t.cosas - a.cosas } : { entero: false, ...t };
}
