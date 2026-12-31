// Las marcas del tren: van en su propio cajón y suben a la cuenta con lo demás. Los récords del banco no se tocan.
import { notifyCloudSave } from '../cloud/cloudSaveEvents';
import type { DifficultyMode, GameEngine } from '../game/types';
import { esTren, tramo, TRAMOS } from './tren';

export const CAJON_TREN = 'duckheist_tren';
/** `tramo`: el más lejos, del 1 al 4. `esponjadas`: salidas con las cinco burbujas. `techos`: vagones que pasaste por arriba. `tiempos`: el mejor de cada dificultad, en segundos. */
export interface MarcasTren { tramo: number; salidas: number; esponjadas: number; techos: number; tiempos: Partial<Record<DifficultyMode, number>> }
const DIFICULTADES: DifficultyMode[] = ['easy', 'normal', 'hard', 'mad'];
const n = (v: unknown, tope = 1e6) => typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(tope, Math.floor(v))) : 0;

export function sanaTren(raw: unknown): MarcasTren {
  const d = (raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}) as Record<string, unknown>, t = (d.tiempos && typeof d.tiempos === 'object' ? d.tiempos : {}) as Record<string, unknown>;
  return { tramo: n(d.tramo, TRAMOS.length), salidas: n(d.salidas), esponjadas: Math.min(n(d.esponjadas), n(d.salidas)), techos: n(d.techos), tiempos: Object.fromEntries(DIFICULTADES.flatMap(k => n(t[k]) ? [[k, n(t[k])]] : [])) };
}
export function leeTren(): MarcasTren { try { return sanaTren(JSON.parse(localStorage.getItem(CAJON_TREN) ?? 'null')); } catch { return sanaTren(null); } }
/** Siempre se lee lo guardado antes de apuntar: otra ventana pudo apuntar algo mientras tanto. */
function apunta(e: GameEngine, cambia: (m: MarcasTren) => void) {
  if (e.testing || e.gameMode !== 'heist' || e.run.lugar !== 'tren') return; const m = leeTren(), antes = JSON.stringify(m); cambia(m); if (JSON.stringify(m) === antes) return;
  try { localStorage.setItem(CAJON_TREN, JSON.stringify(m)); notifyCloudSave(); } catch { /* sin almacenamiento */ }
}
export const apuntaTramo = (e: GameEngine) => apunta(e, m => { m.tramo = Math.max(m.tramo, e.run.floorReached, esTren(e.map.floorIndex) && !e.fuga ? tramo(e.map.floorIndex) + 1 : 0); });
export const apuntaTecho = (e: GameEngine) => apunta(e, m => { m.techos++; });
export const apuntaSalida = (e: GameEngine, burbujas: boolean) => apunta(e, m => {
  const s = Math.max(1, Math.round(e.run.time / 60)), ya = m.tiempos[e.difficulty]; m.tramo = TRAMOS.length; m.salidas++; if (burbujas) m.esponjadas++; m.tiempos[e.difficulty] = ya ? Math.min(ya, s) : s;
});
