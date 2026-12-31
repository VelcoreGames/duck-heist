// Combinaciones: dos piezas que juntas hacen algo más. Sus textos están en SYNERGIES (data.ts) y revisaCombos.ts
// comprueba que cada una cumpla el suyo.
import { SYNERGIES } from '../game/data';
import type { GameEngine } from '../game/types';

const PIEZAS = new Map(SYNERGIES.map(s => [s.id, s.requires]));
/** ¿Tiene las dos piezas ahora mismo? Al soltar una, la combinación se apaga. */
export function combo(e: GameEngine, id: string): boolean {
  const p = e.player; return PIEZAS.get(id)!.every(x => p.items.includes(x) || p.weapons.some(w => w?.id === x));
}
