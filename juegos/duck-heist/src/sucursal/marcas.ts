// Las marcas de la sucursal: van en su propio cajón y suben a la cuenta con lo demás. Ganar aquí no cuenta como llevarse el Pan Dorado:
// no abre Se busca ni Loco, ni mueve los récords del banco y del tren.
import { notifyCloudSave } from '../cloud/cloudSaveEvents';
import type { DifficultyMode, GameEngine } from '../game/types';
import { esSucursal, PISOS_SUCURSAL } from '../tren/tren';

export const CAJON_SUCURSAL = 'duckheist_sucursal';
/** `piso`: el más lejos, del 1 al 3. `rotos`: cuántas veces te llevaste los ahorros. `tiempos`: el mejor de cada dificultad, en segundos. */
export interface MarcasSucursal { piso: number; rotos: number; tiempos: Partial<Record<DifficultyMode, number>> }
const DIFICULTADES: DifficultyMode[] = ['easy', 'normal', 'hard', 'mad'];
const n = (v: unknown, tope = 1e6) => typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(tope, Math.floor(v))) : 0;

export function sanaSucursal(raw: unknown): MarcasSucursal {
  const d = (raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}) as Record<string, unknown>, t = (d.tiempos && typeof d.tiempos === 'object' ? d.tiempos : {}) as Record<string, unknown>;
  return { piso: n(d.piso, PISOS_SUCURSAL.length), rotos: n(d.rotos), tiempos: Object.fromEntries(DIFICULTADES.flatMap(k => n(t[k]) ? [[k, n(t[k])]] : [])) };
}
export function leeSucursal(): MarcasSucursal { try { return sanaSucursal(JSON.parse(localStorage.getItem(CAJON_SUCURSAL) ?? 'null')); } catch { return sanaSucursal(null); } }
/** Siempre se lee lo guardado antes de apuntar: otra ventana pudo apuntar algo mientras tanto. */
function apunta(e: GameEngine, cambia: (m: MarcasSucursal) => void) {
  if (e.testing || e.gameMode !== 'heist' || e.run.lugar !== 'sucursal') return; const m = leeSucursal(), antes = JSON.stringify(m); cambia(m); if (JSON.stringify(m) === antes) return;
  try { localStorage.setItem(CAJON_SUCURSAL, JSON.stringify(m)); notifyCloudSave(); } catch { /* sin almacenamiento */ }
}
export const apuntaPiso = (e: GameEngine) => apunta(e, m => { m.piso = Math.max(m.piso, esSucursal(e.map.floorIndex) ? e.run.floorReached : 0); });
export const apuntaAhorros = (e: GameEngine) => apunta(e, m => { const s = Math.max(1, Math.round(e.run.time / 60)), ya = m.tiempos[e.difficulty]; m.piso = PISOS_SUCURSAL.length; m.rotos++; m.tiempos[e.difficulty] = ya ? Math.min(ya, s) : s; });
