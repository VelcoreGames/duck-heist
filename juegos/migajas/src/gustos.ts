// Los ajustes de este aparato. Cada lugar usa solo los suyos.
import { avisos } from './casa.ts';
import { enPc } from './lugar.ts';
export interface Gustos {
  musica: number; efectos: number; /** Qué tan cerca se ve el mundo: -1 lejos, 0 normal, 1 cerca. */ acerca: -1 | 0 | 1; /** Sin sacudidas ni destellos. */ quieto: boolean; metas: boolean; nombres: boolean;
  /** Solo celular. */ vibra: boolean; zurdo: boolean; botones: number; /** Solo computadora. */ raton: boolean;
}
const DE_FABRICA: Gustos = { musica: 60, efectos: 80, acerca: 0, quieto: typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches, metas: true, nombres: true, vibra: true, zurdo: false, botones: 1, raton: true };
const LLAVE = 'mg_gustos', { oye, avisa } = avisos();
const lee = (): Gustos => { try { const g = JSON.parse(localStorage.getItem(LLAVE) ?? '{}') as Partial<Gustos>; const r = { ...DE_FABRICA }; for (const k of Object.keys(DE_FABRICA) as (keyof Gustos)[]) if (typeof g[k] === typeof DE_FABRICA[k]) (r as Record<string, unknown>)[k] = g[k]; return r; } catch { return { ...DE_FABRICA }; } };
let g = globalThis.localStorage ? lee() : DE_FABRICA;
export const gustos = () => g, oyeGustos = oye;
export function ponGusto<K extends keyof Gustos>(k: K, v: Gustos[K]) { g = { ...g, [k]: v }; try { localStorage.setItem(LLAVE, JSON.stringify(g)); } catch { /* opcional */ } avisa(); }
export const vibra = (ms: number | number[]) => { if (!enPc && g.vibra) try { navigator.vibrate?.(ms); } catch { /* opcional */ } };
