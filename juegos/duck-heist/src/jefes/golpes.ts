// Lo que un jefe avisa en el piso y luego pega: círculos, tiras, arcos, ondas con huecos, rayos que giran, muros con un paso libre y el jalón.
// Van en la sala y son de todos: quien la abrió los pone, y cada aparato revisa a su propio pollito con la misma cuenta.
import { CANVAS_HEIGHT as AL, CANVAS_WIDTH as AN, TILE_SIZE as T } from '../game/constants';
import type { RoomContent } from '../game/types';
import type { Ruido } from './manos';

export type Forma = 'disco' | 'linea' | 'cono' | 'onda' | 'rayo' | 'muro' | 'jalon';
/** De qué está hecho: decide cómo se ve, cómo suena y cuánto sacude. */
export type Cosa = 'polvo' | 'mazo' | 'brinco' | 'carril' | 'piedra' | 'tajo' | 'punta' | 'lanzas' | 'lanza' | 'giro' | 'misil' | 'laser' | 'garra' | 'zarpa' | 'lava' | 'mano' | 'humo' | 'horno' | 'jala' | 'lona' | 'cuerda' | 'relevo' | 'confeti' | 'moneda';
export interface Golpe {
  k: Forma; fx: Cosa; x: number; y: number;
  /** Cuadros que faltan para que pegue, y cuántos eran. */ avisa: number; total: number;
  /** Cuadros que se queda ya pegando, cuántos eran y cuántos de esos lastiman. */ dura: number; tope: number; viva: number;
  r?: number; a?: number; l?: number; w?: number; /** Arco abierto, o la mitad del hueco de un muro. */ abre?: number; /** Lo que avanza por cuadro. */ v?: number; giro?: number; /** Hacia dónde están los pasos libres de una onda. */ huecos?: number[];
  /** Un muro que va de lado a lado o de arriba abajo, y dónde queda su paso. */ eje?: 'x' | 'y'; paso?: number;
  /** Va pegado a ese jefe. */ de?: number; /** Qué tanto quita: uno es un golpe completo. */ parte?: number; /** Colores de quien pega. */ c?: string;
}
export type Pide = Pick<Golpe, 'k' | 'fx' | 'x' | 'y' | 'avisa'> & Partial<Golpe>;
/** Pone uno en la sala. */
export function pon(c: RoomContent, g: Pide): Golpe { const o: Golpe = { dura: 16, viva: 5, tope: 0, ...g, total: Math.max(1, g.avisa) }; o.tope = o.dura; const a = c.acto ??= {}; (a.golpes ??= []).push(o); return o; }

/** Para mandarlo a los demás aparatos sin decimales de sobra. */
export const enCorto = (g: object): Golpe => Object.fromEntries(Object.entries(g).filter(([, v]) => v !== undefined).map(([k, v]) => [k, typeof v === 'number' ? Math.round(v * 1e4) / 1e4 : Array.isArray(v) ? v.map(z => Math.round(z * 1e4) / 1e4) : v])) as unknown as Golpe;
/** Se le rompió una pieza: lo que traía pegado a él ya no sale. */
export function sinSusGolpes(c: RoomContent, q: { id: number }) { if (c.acto?.golpes) c.acto.golpes = c.acto.golpes.filter(g => g.de !== q.id && g.k !== 'rayo'); }

const vuelta = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** Cuánto lleva ya pegando. */
export const lleva = (g: Golpe) => g.avisa > 0 ? 0 : g.tope - g.dura;
export const radioOnda = (g: Golpe) => (g.r ?? 10) + lleva(g) * g.v!;
/** Lo que mide de lado el paso libre de una onda a esa distancia, en giro. */
export const mitadHueco = (g: Golpe, d: number) => Math.max(g.abre ?? .3, 25 / Math.max(20, d));
export const giroRayo = (g: Golpe) => g.a! + (g.giro ?? 0) * lleva(g);
export const sitioMuro = (g: Golpe) => (g.eje === 'x' ? g.x : g.y) + lleva(g) * g.v!;
/** ¿Esa forma alcanza ese punto? `mas` la hace más ancha, para quien se quiere quitar con tiempo. */
export function alcanza(g: Golpe, x: number, y: number, mas = 0): boolean {
  const dx = x - g.x, dy = y - g.y, d = Math.hypot(dx, dy);
  switch (g.k) {
    case 'disco': return d < g.r! + mas;
    case 'linea': { const u = dx * Math.cos(g.a!) + dy * Math.sin(g.a!), v = -dx * Math.sin(g.a!) + dy * Math.cos(g.a!); return u > -mas && u < g.l! + mas && Math.abs(v) < g.w! / 2 + mas; }
    case 'cono': return d < g.r! + mas && (d < 16 || Math.abs(vuelta(Math.atan2(dy, dx) - g.a!)) < g.abre! / 2 + mas / Math.max(20, d));
    case 'onda': return Math.abs(d - radioOnda(g)) < (g.w ?? 14) / 2 + mas && !g.huecos?.some(h => Math.abs(vuelta(Math.atan2(dy, dx) - h)) < mitadHueco(g, d) - mas / Math.max(40, d));
    case 'rayo': { const a = giroRayo(g), u = dx * Math.cos(a) + dy * Math.sin(a), v = -dx * Math.sin(a) + dy * Math.cos(a); return u > (g.r ?? 8) && u < g.l! && Math.abs(v) < g.w! / 2 + 2 + mas; }
    case 'muro': { const p = sitioMuro(g); return Math.abs((g.eje === 'x' ? x : y) - p) < (g.w ?? 16) / 2 + 3 + mas && Math.abs((g.eje === 'x' ? y : x) - g.paso!) > g.abre! - 4 - mas; }
    case 'jalon': return false;
  }
}
/** Ya está pegando y todavía lastima. */
export const pegando = (g: Golpe) => g.avisa <= 0 && lleva(g) <= g.viva;

export interface ManosGolpe { x: number; y: number; golpea(parte?: number): void; corre(dx: number, dy: number): boolean; chispa(x: number, y: number, n: number, color: string): void; cae(g: Golpe): void; /** Dónde anda el jefe que lo trae pegado. */ donde(g: Golpe): { x: number; y: number } | undefined }
/** Un cuadro de todos. Cada aparato lo corre con su pollito. */
export function pasoGolpes(c: RoomContent, m: ManosGolpe) {
  const l = c.acto?.golpes; if (!l) return;
  for (const g of l) {
    if (g.de !== undefined) { const p = m.donde(g); if (p) { g.x = p.x; g.y = p.y; } else g.dura = g.avisa = 0; }
    if (g.avisa > 0) { if (--g.avisa) continue; m.cae(g); } else g.dura--;
    if (g.k === 'jalon') { const dx = g.x - m.x, dy = g.y - m.y, d = Math.hypot(dx, dy); if (d > 22 && g.dura > 0) m.corre(dx / d * g.v!, dy / d * g.v!); }
    else if (g.viva > 0 && pegando(g) && alcanza(g, m.x, m.y)) m.golpea(g.parte);
  }
  c.acto!.golpes = l.filter(g => g.avisa > 0 || g.dura > 0); if (!c.acto!.golpes.length) c.acto!.golpes = undefined;
}
/** Cuánto hay de aquí a la pared, en esa dirección. */
export function alBorde(x: number, y: number, a: number, aire = T) {
  const cx = Math.cos(a), cy = Math.sin(a), tx = cx > .001 ? (AN - aire - x) / cx : cx < -.001 ? (aire - x) / cx : 1e9, ty = cy > .001 ? (AL - aire - y) / cy : cy < -.001 ? (aire - y) / cy : 1e9; return Math.max(0, Math.min(tx, ty));
}
/** Al pegar: cuánto sacude la cámara y qué se oye. */
const CAE: Partial<Record<Cosa, [number, Ruido?]>> = { piedra: [1.5, 'mazazo'], brinco: [0], lanza: [1.2, 'clang'], moneda: [.8], misil: [3.4, 'estalla'], lava: [1], mano: [1.5, 'zarpazo'], humo: [0], horno: [0], lona: [0], relevo: [2.5, 'lona'], lanzas: [1], garra: [0] };
export const alCaer = (g: Golpe): [number, Ruido?] => CAE[g.fx] ?? [0];
export const COLOR_CAE: Partial<Record<Cosa, string>> = { piedra: '#cbb8a0', misil: '#ff9a3d', lanza: '#dfe8ff', moneda: '#ffd45e', mano: '#8a5a3a', humo: '#4a2a5a', lona: '#ffffff', brinco: '#e0cba8' };
