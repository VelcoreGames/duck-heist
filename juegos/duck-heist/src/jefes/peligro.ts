// Cómo se quita uno de cada golpe. Lo usan las pruebas: el piloto que mide qué tan dura es una pelea ve los mismos avisos que una persona.
import { CANVAS_HEIGHT as AL, CANVAS_WIDTH as AN, TILE_SIZE as T } from '../game/constants';
import type { Enemy, RoomContent } from '../game/types';
import { alcanza, giroRayo, mitadHueco, pegando, radioOnda, sitioMuro, type Golpe } from './golpes';

export interface Peligro { /** De quién es, para acordarse de si lo vio. */ o: object; /** Cuadros que faltan. */ falta: number; /** Para dónde quitarse y si ya está adentro. */ huye(x: number, y: number): [number, number, boolean] | null }
const AIRE = 15, vuelta = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), cabe = (x: number, y: number) => x > T + 8 && x < AN - T - 8 && y > T + 8 && y < AL - T - 8;
/** De los dos lados, el que queda más cerca y no topa con la pared. */
const lado = (x: number, y: number, nx: number, ny: number, v: number, sale: number): [number, number] => { const s = v >= 0 ? 1 : -1, d = Math.max(0, sale - Math.abs(v)); return cabe(x + nx * s * d, y + ny * s * d) ? [nx * s, ny * s] : [-nx * s, -ny * s]; };
function tira(x: number, y: number, gx: number, gy: number, a: number, l: number, w: number): [number, number, boolean] | null { const dx = x - gx, dy = y - gy, u = dx * Math.cos(a) + dy * Math.sin(a), v = -dx * Math.sin(a) + dy * Math.cos(a); return u < -AIRE || u > l + AIRE || Math.abs(v) > w / 2 + AIRE ? null : [...lado(x, y, -Math.sin(a), Math.cos(a), v, w / 2 + AIRE), Math.abs(v) < w / 2 + 3]; }
function quita(g: Golpe, x: number, y: number): [number, number, boolean] | null {
  const dx = x - g.x, dy = y - g.y, d = Math.hypot(dx, dy) || 1, a = Math.atan2(dy, dx);
  switch (g.k) {
    case 'disco': { if (d > g.r! + AIRE) return null; const s = g.r! + AIRE - d, ok = cabe(x + dx / d * s, y + dy / d * s), b = ok ? a : a + 1.3; return [Math.cos(b), Math.sin(b), d < g.r! + 2]; }
    case 'linea': return tira(x, y, g.x, g.y, g.a!, g.l!, g.w!);
    case 'cono': { const e = vuelta(a - g.a!), m = g.abre! / 2; if (d > g.r! + AIRE || Math.abs(e) > m + AIRE / d) return null; const fuera = g.r! + AIRE - d, lado = (m - Math.abs(e)) * d + AIRE, dentro = d < g.r! + 2 && Math.abs(e) < m; if (fuera < lado && cabe(x + dx / d * fuera, y + dy / d * fuera)) return [dx / d, dy / d, dentro]; const s = e >= 0 ? 1 : -1; return [-Math.sin(a) * s, Math.cos(a) * s, dentro]; }
    case 'onda': { const va = d - radioOnda(g); if (va < -12 || va > g.v! * 26) return null; if (!g.huecos?.length) return [dx / d, dy / d, va < g.v! * 5]; let e = 9; for (const h of g.huecos) { const k = vuelta(h - a); if (Math.abs(k) < Math.abs(e)) e = k; } if (Math.abs(e) < mitadHueco(g, d) - 7 / d) return null; const s = e >= 0 ? 1 : -1; return [-Math.sin(a) * s, Math.cos(a) * s, va < g.v! * 5]; }
    case 'rayo': { const s = Math.sign(g.giro ?? 1) || 1, e = vuelta(a - giroRayo(g)) * s, viene = e * d; if (viene < -18 || viene > 46) return null; /* Por delante no se le gana: se le brinca cuando llega. */ return [Math.sin(a) * s, -Math.cos(a) * s, viene < 24]; }
    case 'muro': { const p = sitioMuro(g), q = g.eje === 'x' ? x : y, l = (g.eje === 'x' ? y : x) - g.paso!, s = Math.sign(g.v!), va = (q - p) * s; if (va < -14 || Math.abs(l) < g.abre! - 12) return null; const k = -Math.sign(l); return g.eje === 'x' ? [0, k, va < Math.abs(g.v!) * 6] : [k, 0, va < Math.abs(g.v!) * 6]; }
    case 'jalon': return d > g.r! * 2 ? null : [dx / d, dy / d, false];
  }
}
const falta = (g: Golpe, x: number, y: number) => { if (g.avisa > 0) return g.avisa; const d = Math.hypot(x - g.x, y - g.y); return g.k === 'onda' ? (d - radioOnda(g)) / g.v! : g.k === 'muro' ? Math.abs((g.eje === 'x' ? x : y) - sitioMuro(g)) / Math.abs(g.v!) : 0; };
const corrida = new WeakMap<Enemy, object>();
/** Todo lo que le puede pegar ahorita al que está en (x, y). */
export function peligros(c: RoomContent, q: Enemy, x = 0, y = 0): Peligro[] {
  const s: Peligro[] = []; for (const g of c.acto?.golpes ?? []) { if (g.k === 'linea' && g.viva <= 0) corrida.set(q, g); if (g.avisa <= 0 && !pegando(g) && g.k !== 'jalon') continue; s.push({ o: g, falta: falta(g, x, y), huye: (X, Y) => quita(g, X, Y) }); }
  if (q.gesto === 'corre' && q.hace !== 'plancha') { const X = q.x + q.size / 2, Y = q.y + q.size / 2; s.push({ o: corrida.get(q) ?? q, falta: Math.max(0, (Math.hypot(x - X, y - Y) - q.size / 2) / 4.4), huye: (a, b) => tira(a, b, X, Y, q.moveAngle, 260, q.size + 10) }); }
  for (const l of c.lumbre ?? []) s.push({ o: l, falta: l.avisa, huye: (X, Y) => { const dx = X - l.x, dy = Y - l.y, d = Math.hypot(dx, dy) || 1; return d > l.r + 12 ? null : [dx / d, dy / d, d < l.r]; } });
  return s;
}
/** Qué le pegó al que está ahí, para apuntarlo en la medida. */
export function quePego(c: RoomContent, q: Enemy, x: number, y: number): string {
  for (const g of c.acto?.golpes ?? []) if (g.viva > 0 && g.avisa <= 0 && alcanza(g, x, y, 5)) return g.fx;
  if (Math.hypot(q.x + q.size / 2 - x, q.y + q.size / 2 - y) < q.size / 2 + 18) return q.hace === 'pasea' ? 'cuerpo' : `cuerpo:${q.hace}`; if ((c.lumbre ?? []).some(l => l.avisa <= 0 && Math.hypot(l.x - x, l.y - y) < l.r + 6)) return 'lumbre'; return 'otra';
}
