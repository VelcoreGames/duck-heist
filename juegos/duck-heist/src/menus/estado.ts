// Qué pantalla de menú toca según el estado del motor. Lo usan Menus.tsx (para dibujarla),
// render.ts (para no dibujar el marcador debajo) y App.tsx (para saber a quién van las teclas).
import { GameState } from '../game/constants';
import type { GameEngine } from '../game/types';

export type Pantalla = 'guarida' | 'plan' | 'guardado' | 'diario' | 'mejoras' | 'armario' | 'banda' | 'sebusca' | 'amigos' | 'coleccion' | 'carrera' | 'ajustes' | 'como'
  | 'pausa' | 'llevo' | 'mapa' | 'arma' | 'activo' | 'taller' | 'recompensa' | 'ticket';

const POR_ESTADO: Partial<Record<GameState, Pantalla>> = {
  [GameState.MENU]: 'guarida', [GameState.DIFFICULTY]: 'plan', [GameState.ENDLESS_RESUME]: 'guardado', [GameState.DAILY_BRIEF]: 'diario',
  [GameState.UPGRADES]: 'mejoras', [GameState.WARDROBE]: 'armario', [GameState.CREW]: 'banda', [GameState.WANTED]: 'sebusca', [GameState.FRIENDS]: 'amigos', [GameState.COLLECTION]: 'coleccion', [GameState.CAREER]: 'carrera',
  [GameState.SETTINGS]: 'ajustes', [GameState.CONTROLS]: 'ajustes', [GameState.HOW_TO_PLAY]: 'como',
  [GameState.PAUSED]: 'pausa', [GameState.RUN_INFO]: 'llevo', [GameState.MAP]: 'mapa', [GameState.ENDLESS_REWARD]: 'recompensa',
  [GameState.GAME_OVER]: 'ticket', [GameState.VICTORY]: 'ticket',
};
/** Pantallas que dejan ver la partida detrás de un velo. Las demás tapan todo. */
const CON_VELO = new Set<Pantalla>(['pausa', 'llevo', 'arma', 'activo', 'taller', 'recompensa']);

export function pantallaDe(e: GameEngine): Pantalla | null {
  const s = e.state === GameState.CONFIRM ? e.confirmReturnState : e.state;
  if (s === GameState.PLAYING || s === GameState.ENDLESS_REWARD) {
    if (e.swap) return 'arma';
    if (e.activeSwap) return 'activo';
    if (e.taller) return 'taller';
  }
  return POR_ESTADO[s] ?? null;
}
export function esOpaca(e: GameEngine): boolean {
  const p = pantallaDe(e);
  return !!p && !CON_VELO.has(p);
}
/** Se está jugando o se está en la guarida. Los ajustes abiertos desde la pausa son parte de la partida. */
const EN_CASA = new Set<Pantalla>(['guarida', 'plan', 'guardado', 'diario', 'mejoras', 'armario', 'banda', 'sebusca', 'amigos', 'coleccion', 'carrera', 'ajustes', 'como', 'ticket']);
export const enCasa = (e: GameEngine, desdePausa: boolean) => { const p = pantallaDe(e); return !!p && EN_CASA.has(p) && !(desdePausa && (p === 'ajustes' || p === 'como')); };
