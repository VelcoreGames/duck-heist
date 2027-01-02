// Cómo se dice Puros jefes en los menús y en la partida. Las reglas están en puros.ts.
import type { GameEngine } from '../game/types';

/** La partida de ahora es de puros jefes. */
export const enPuros = (e: Pick<GameEngine, 'gameMode' | 'endless'>) => e.gameMode === 'endless' && !!e.endless.jefes;
/** En los menús se escogió Puros jefes: su plan, su guardado y lo que sigue. */
export const vaAPuros = (e: Pick<GameEngine, 'pendingMode' | 'soloJefes'>) => e.pendingMode === 'endless' && e.soloJefes;
export const ROJO = '#ff7a66';
/** Lo que cambia con cada dificultad, en el orden de siempre. */
export const DIFICULTAD_JEFES = ['Pegan menos y aguantan menos.', 'Cada jefe aguanta más que el anterior.', 'Pegan más, aguantan más y casi no paran.', 'Más rápidos, más duros y sin respiro.'];
