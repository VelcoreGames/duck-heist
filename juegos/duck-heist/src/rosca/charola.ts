// La charola de la guarida: cada rebanada que sale en un atraco se queda ahí, ganes o pierdas. Con doce, la rosca completa y su ropa.
// Va en su propio cajón y sube a la cuenta con lo demás. Cada año empieza vacía; la ropa ganada se queda para siempre.
import { notifyCloudSave } from '../cloud/cloudSaveEvents';
import type { GameEngine } from '../game/types';

export const CAJON_ROSCA = 'duckheist_rosca', ROPA = 'rosca';
/** Rebanadas para completarla. */
export const COMPLETA = 12;
/** `anio`: de qué enero son las rebanadas. `van`: cuántas tiene. `ganada`: ya se completó alguna vez. */
export interface Charola { anio: number; van: number; ganada: boolean }
const n = (v: unknown, tope: number) => typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(tope, Math.floor(v))) : 0;

export function sanaCharola(raw: unknown): Charola {
  const d = (raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}) as Record<string, unknown>, van = n(d.van, COMPLETA);
  return { anio: n(d.anio, 9999), van, ganada: d.ganada === true || van >= COMPLETA };
}
/** Como está hoy: la de otro año ya no cuenta, pero la ropa sí. */
export function leeCharola(d = new Date()): Charola {
  let c: Charola; try { c = sanaCharola(JSON.parse(localStorage.getItem(CAJON_ROSCA) ?? 'null')); } catch { c = sanaCharola(null); }
  return c.anio === d.getFullYear() ? c : { ...c, anio: d.getFullYear(), van: 0 };
}
/** Pone una rebanada más. Siempre se lee lo guardado antes: otra ventana pudo poner alguna mientras tanto. Verdadero si con esa se completó por primera vez. */
export function apuntaRebanada(e: GameEngine): boolean {
  if (e.testing && !e.juntos) return false; const c = leeCharola(); if (c.van >= COMPLETA) return false;
  c.van++; const gano = c.van >= COMPLETA && !c.ganada; c.ganada ||= gano;
  try { localStorage.setItem(CAJON_ROSCA, JSON.stringify(c)); notifyCloudSave(); } catch { /* sin almacenamiento */ }
  return gano;
}
/** Quien ya la completó tiene su ropa, aunque una versión de antes se la haya quitado del armario. */
export const conSuRopa = (tiene: string[]): string[] => tiene.includes(ROPA) || !leeCharola().ganada ? tiene : [...tiene, ROPA];
