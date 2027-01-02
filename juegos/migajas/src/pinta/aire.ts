// El aire de cada clima: pétalos, hojas, nieve, arena, ceniza, neblina. Todo sale de una cuenta con el reloj, así que no guarda nada.
import { fijo, ruido } from '../motor/azar.ts';
import type { Bioma } from '../motor/biomas.ts';
import type { Clima } from '../motor/tipos.ts';
import { css, hex, R } from './lienzo.ts';
import { TINTES } from './tintes.ts';

export interface Aire { g: CanvasRenderingContext2D; b: Bioma; que: Clima; t: number; bx: number; by: number; w: number; h: number; /** De 0 (día) a 1 (noche). */ noche: number; /** Sin parpadeos ni velos que se muevan rápido. */ quieto: boolean }
const mod = (a: number, n: number) => ((a % n) + n) % n;
/** Una manta de neblina que se repite sin costura. */
const mantas = new Map<string, CanvasPattern | null>();
const M = 96; let base: Float32Array | null = null;
export function nieblas() { if (base) return base; base = new Float32Array(M * M); const m = (a: number, b: number, t: number) => a * (1 - t) + b * t; for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) { let s = 0, w = 0; for (const [e, k] of [[32, 1], [16, .5], [8, .28]] as const) { const P = M / e, X = x / e, Y = y / e, u = x / M, v = y / M; s += k * m(m(ruido(X, Y, e, 1), ruido(X - P, Y, e, 1), u), m(ruido(X, Y - P, e, 1), ruido(X - P, Y - P, e, 1), u), v); w += k; } base[y * M + x] = s / w; } return base; }
export const LADO_NIEBLA = M;
function manta(g: CanvasRenderingContext2D, c: string) { let p = mantas.get(c); if (p === undefined) { const l = document.createElement('canvas'); l.width = l.height = M; const x = l.getContext('2d')!, d = x.createImageData(M, M), e = new Uint32Array(d.data.buffer), n = nieblas(), k = hex(c) & 0xffffff; for (let i = 0; i < M * M; i++) e[i] = (k | Math.round(Math.max(0, Math.min(1, (n[i] - .36) * 3)) * 255) << 24) >>> 0; x.putImageData(d, 0, 0); mantas.set(c, p = g.createPattern(l, 'repeat')); } return p; }
/** Tiende la neblina encima de todo, corrida por el viento. */
export function tiende(a: Aire, c: string, fuerza: number, vx: number, vy: number, s = 8) { if (fuerza <= .01) return; const { g } = a, p = manta(g, c); if (!p) return; p.setTransform(new DOMMatrix([s, 0, 0, s * .7, mod(a.t * vx, M * s), mod(a.t * vy, M * s * .7)])); g.imageSmoothingEnabled = true; g.globalAlpha = Math.min(1, fuerza); g.fillStyle = p; g.fillRect(a.bx, a.by, a.w, a.h); g.globalAlpha = 1; g.imageSmoothingEnabled = false; }
const velo = (a: Aire, c: string) => { a.g.fillStyle = c; a.g.fillRect(a.bx, a.by, a.w, a.h); };

/** `n` cosas que flotan, cada una en su lugar del mundo: al caminar se quedan atrás. */
function flota(a: Aire, n: number, s: number, vx: number, vy: number, pinta: (x: number, y: number, k: number, q: number) => void, p = 40) { const W = a.w + p * 2, H = a.h + p * 2; for (let k = 0; k < n; k++) { const q = fijo(k, s, 3), v = .7 + q * .7; pinta(a.bx + mod(fijo(k, s, 1) * W + a.t * vx * v - a.bx, W) - p, a.by + mod(fijo(k, s, 2) * H + a.t * vy * v - a.by, H) - p, k, q); } }
const tonos = new Map<string, string[]>();
const hojasDe = (b: Bioma, l: number[]) => { let c = tonos.get(b); if (!c) tonos.set(b, c = TINTES[b].hojas.flatMap(h => l.map(k => css(h[k])))); return c; };

/** Lo que cae y lo que flota. Va debajo de la noche. */
export function aire(a: Aire) {
  const { g, b, que, t } = a, llueve = que === 'lluvia', recio = que === 'tormenta';
  if (b === 'sakura' || b === 'otono') {
    const C = hojasDe(b, b === 'sakura' ? [3, 4] : [2, 3]), ot = b === 'otono', n = Math.round(a.w * a.h / (ot ? 15000 : 9000) * (recio ? 2.4 : llueve ? 1.3 : 1)), v = recio ? 3.4 : 1;
    flota(a, n, ot ? 31 : 32, -24 * v, 22 * (recio ? 1.5 : 1), (x, y, k, q) => { const X = Math.round(x + Math.sin(t * (1 + q) + k) * 16), Y = Math.round(y + Math.cos(t * 1.3 + k * 2) * 5), f = Math.floor(t * (3 + q * 3) + k) % 4, L = ot ? 5 : 3; g.fillStyle = C[k % C.length]; if (f === 0) g.fillRect(X, Y, L, 2); else if (f === 2) g.fillRect(X, Y, 2, L - 1); else { g.fillRect(X, Y, L - 1, 2); g.fillRect(X + (f === 1 ? 1 : 0), Y + (f === 1 ? -1 : 2), L - 2, 1); } });
  } else if (b === 'nevado') {
    const n = Math.round(a.w * a.h / 2600 * (recio ? 1.5 : llueve ? .8 : .12)), v = recio ? 7 : llueve ? 1.2 : .7; if (recio) tiende(a, '#eef4f8', a.quieto ? .26 : .42, -210, 46, 9); else if (llueve) velo(a, 'rgb(226 236 244 / .1)');
    g.fillStyle = '#ffffff'; for (const [s, k0, z] of [[1, 0, .7], [2, 1, 1], [3, 2, 1.35]]) flota(a, Math.round(n * (s === 1 ? .45 : s === 2 ? .38 : .17)), 40 + k0, -18 * v * z, 42 * Math.min(2.4, v + .5) * z, (x, y, k, q) => { g.globalAlpha = s === 1 ? .65 : .9; const X = Math.round(x + Math.sin(t * (1 + q) + k) * (recio ? 3 : 9)), Y = Math.round(y); if (recio && s < 3) g.fillRect(X, Y, s + 5, s); else g.fillRect(X, Y, s, s); }); g.globalAlpha = 1;
  } else if (b === 'desierto') {
    const d = que === 'despejado', n = Math.round(a.w * a.h / 3400 * (recio ? 1.6 : llueve ? .8 : .1)), v = recio ? 1.7 : d ? .55 : 1; if (recio) { velo(a, 'rgb(196 138 78 / .26)'); tiende(a, '#d9a468', a.quieto ? .4 : .62, 250, 26, 9); } else if (llueve) { velo(a, 'rgb(206 152 92 / .12)'); tiende(a, '#dfb07a', .28, 130, 12); } else tiende(a, '#edc892', .07, 40, 3);
    flota(a, n, 51, 330 * v, 26 * v, (x, y, k, q) => { g.fillStyle = k % 3 ? 'rgb(240 208 156 / .55)' : 'rgb(168 112 62 / .5)'; g.fillRect(Math.round(x), Math.round(y + Math.sin(t * 2 + k) * 3), 5 + Math.round(q * 12), 1); });
  } else if (b === 'volcan' || b === 'ceniza') {
    const n = Math.round(a.w * a.h / 4200 * (recio ? 1.6 : llueve ? 1.1 : b === 'volcan' ? .3 : .14)); if (b === 'volcan' && que !== 'despejado') { velo(a, 'rgb(64 50 50 / .18)'); tiende(a, '#6c5c5a', recio ? .34 : .2, -50, 12); } if (b === 'ceniza') tiende(a, '#9aa0a8', .14 + a.noche * .08, 16, 4);
    flota(a, n, 61, -16, 26, (x, y, k, q) => { g.fillStyle = k % 3 ? 'rgb(176 166 160 / .7)' : 'rgb(96 88 88 / .8)'; const s = q > .7 ? 3 : 2; g.fillRect(Math.round(x + Math.sin(t * .8 + k) * 12), Math.round(y), s, s - 1); });
  } else if (b === 'pantano') tiende(a, '#b9c6a8', .2 + a.noche * .16 + (que === 'despejado' ? 0 : .08), 13, 3, 9);
  else if (b === 'sierra') tiende(a, '#c6ced2', .1 + a.noche * .06 + (que === 'despejado' ? 0 : .12), 22, 5, 9);
  // Mariposas, de día y con buen tiempo
  if (que === 'despejado' && a.noche < .25 && (b === 'bosque' || b === 'tropical' || b === 'sabana' || b === 'sakura')) { const C = b === 'tropical' ? [R.azul[4], R.oro[3]] : b === 'sakura' ? [R.hueso[4], R.baya[3]] : [R.oro[3], R.hueso[4], R.cobre[3]]; flota(a, 4, 71, 9, 2, (x, y, k) => { const X = Math.round(x + Math.sin(t * .7 + k * 3) * 46 + Math.sin(t * 2.3 + k) * 9), Y = Math.round(y + Math.sin(t * .9 + k * 5) * 30 + Math.abs(Math.sin(t * 5 + k)) * -7), ab = Math.floor(t * 9 + k) % 2; g.fillStyle = 'rgb(26 18 20 / .2)'; g.fillRect(X - 2, Y + 22, 5, 2); g.fillStyle = css(C[k % C.length]); if (ab) { g.fillRect(X - 4, Y - 2, 3, 4); g.fillRect(X + 2, Y - 2, 3, 4); g.fillRect(X - 3, Y + 2, 2, 2); g.fillRect(X + 2, Y + 2, 2, 2); } else { g.fillRect(X - 2, Y - 3, 2, 5); g.fillRect(X + 1, Y - 3, 2, 5); } g.fillStyle = '#1b0f12'; g.fillRect(X, Y - 2, 1, 5); }, 70); }
}
/** Lo que brilla solo: pavesas. Va encima de la noche. */
export function pavesas(a: Aire) { if (a.b !== 'volcan') return; const { g, t } = a; flota(a, Math.round(a.w * a.h / 22000), 81, 12, -44, (x, y, k, q) => { const X = Math.round(x + Math.sin(t * 1.4 + k * 2) * 12), Y = Math.round(y), v = .5 + .5 * Math.sin(t * 6 + k * 3); g.fillStyle = `rgb(255 120 40 / ${(.16 + v * .14).toFixed(2)})`; g.fillRect(X - 2, Y - 2, 6, 6); g.fillStyle = v > .5 ? '#ffd27a' : '#f58a34'; const s = q > .6 ? 2 : 1; g.fillRect(X, Y, s, s); }); }
