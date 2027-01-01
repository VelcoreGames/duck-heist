// Lo que se le cae a un jefe: el sombrero, la capa, una hombrera o la máquina entera. Solo se ve; cada aparato lleva las suyas.
import type { Enemy } from '../game/types';
export interface Aviso { q: Enemy; antes: number; rota?: string }
/** Lo que el motor ya contó y el dibujo todavía no recoge. */
export const avisos: Aviso[] = [];
export function avisaCae(q: Enemy, antes: number, rota?: string) { avisos.push({ q: { ...q, bossParts: q.bossParts?.map(p => ({ ...p })) }, antes, rota }); if (avisos.length > 8) avisos.shift(); }
