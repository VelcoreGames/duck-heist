// Lo que se queda cada quien después de jugar juntos (monedas doradas, lo que descubrió y a quién liberó) y lo que hace
// falta para regresar a la misma partida si se recarga la página. El atraco a medias de quien juega solo no se toca.
import { juntaLibres, type Quien } from '../banda/banda';
import { getCachedSession } from '../cloud/cloudClient';
import { notifyCloudSave } from '../cloud/cloudSaveEvents';
import type { DifficultyMode, GameEngine } from '../game/types';
import type { Papel } from './cable';

const CAJON = 'duckheist_save', SESION = 'dh_juntos_va', NOMBRE = 'dh_juntos_nombre', RONDAS = 'dh_juntos_rondas', PELEAS = 'dh_juntos_peleas';

/** Suma lo de esta partida a lo guardado, sin pisar lo que haya cambiado en otra ventana. */
export class Ganancias {
  private base: number; private dicho = ''; private inicio: number;
  constructor(private e: GameEngine) { this.base = this.inicio = e.totalGoldenCrumbs; }
  /** Monedas doradas de esta partida. */
  get ganadas() { return Math.max(0, this.e.totalGoldenCrumbs - this.inicio); }
  guarda() {
    const e = this.e, mas = e.totalGoldenCrumbs - this.base, clave = JSON.stringify([e.discovered, e.settings, e.bindings, e.run.liberados ?? []]); if (!mas && clave === this.dicho) return;
    try {
      const v = JSON.parse(localStorage.getItem(CAJON) ?? 'null') as Record<string, unknown> | null, g = v && typeof v === 'object' && !Array.isArray(v) ? v : {}, d = (g.discovered ?? {}) as Record<string, unknown>;
      const discovered = Object.fromEntries(Object.entries(e.discovered).map(([k, l]) => [k, [...new Set([...(Array.isArray(d[k]) ? d[k] as string[] : []), ...l])]]));
      localStorage.setItem(CAJON, JSON.stringify({ version: 6, locale: 'es-MX', ...g, totalGoldenCrumbs: Math.max(0, (Number(g.totalGoldenCrumbs) || 0) + mas), discovered, settings: e.settings, bindings: e.bindings }));
      this.base = e.totalGoldenCrumbs; this.dicho = clave; juntaLibres((e.run.liberados ?? []) as Quien[]); notifyCloudSave();
    } catch { /* sin almacenamiento */ }
  }
}

/** Una partida a medias, en esta pestaña nada más. */
export interface Sesion { codigo: string; papel: Papel; corrida: string; n: number; lugar: number; gente: [string, number, string, Quien, string, Quien[]][]; atraco: string; sinFin?: boolean }
export function guardaSesion(s: Sesion | null) { try { if (s) sessionStorage.setItem(SESION, JSON.stringify(s)); else sessionStorage.removeItem(SESION); } catch { /* opcional */ } }
export function leeSesion(codigo: string, papel: Papel): Sesion | null {
  try { const s = JSON.parse(sessionStorage.getItem(SESION) ?? 'null') as Sesion | null; return s && s.codigo === codigo && s.papel === papel && typeof s.atraco === 'string' ? s : null; } catch { return null; }
}

/** Cómo te ven tus amigos. */
export const limpiaNombre = (t: string) => t.replace(/[^\p{L}\p{N} ._-]/gu, '').replace(/\s+/g, ' ').trimStart().slice(0, 12);
/** Mientras no escribas otro, es tu usuario; sin cuenta, Pollito. */
export const nombreDeSiempre = () => limpiaNombre(getCachedSession()?.username ?? '') || 'Pollito';
export function leeNombre(): string { let n = ''; try { n = limpiaNombre(localStorage.getItem(NOMBRE) ?? '').trim(); } catch { /* opcional */ } return n && n !== 'Pollito' ? n : nombreDeSiempre(); }
export function guardaNombre(t: string) { const n = limpiaNombre(t).trim(); try { if (n && n !== nombreDeSiempre()) localStorage.setItem(NOMBRE, n); else localStorage.removeItem(NOMBRE); } catch { /* opcional */ } }

/** Hasta qué ronda de Sin fin, o qué pelea de Puros jefes, han llegado juntos en cada dificultad. Es aparte del récord de quien juega solo. Regresa la marca que había. */
export function ponRonda(dificultad: DifficultyMode, ronda: number, jefes = false): number {
  const cajon = jefes ? PELEAS : RONDAS;
  try {
    const v = JSON.parse(localStorage.getItem(cajon) ?? '{}') as Record<string, unknown> | null, l = v && typeof v === 'object' && !Array.isArray(v) ? v : {}, antes = Math.max(0, Math.floor(Number(l[dificultad]) || 0));
    if (ronda > antes) localStorage.setItem(cajon, JSON.stringify({ ...l, [dificultad]: ronda })); return antes;
  } catch { return 0; }
}
