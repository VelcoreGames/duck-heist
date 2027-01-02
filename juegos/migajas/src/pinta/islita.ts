// Las islas vistas desde el barco: la misma isla, casilla por casilla, pero chiquita. Montañas que levantan, árboles de su clima y las casas del pueblo.
import { C, N, S } from '../motor/datos.ts';
import { fijo, ruido } from '../motor/azar.ts';
import type { Bioma } from '../motor/biomas.ts';
import { Lienzo, fina, hex, mezcla, R, type Color, type Rampa } from './lienzo.ts';
import { PUEBLO } from './pueblos.ts';
import { HIELO, LAVA, LODO, OASIS, TINTES } from './tintes.ts';

/** Puntos por casilla de isla, margen de agua baja y lado del dibujo completo. */
export const PUNTO = 8, MARGEN = 64, LADO_ISLITA = N * PUNTO + MARGEN * 2;
export interface Planta { bioma: Bioma; suelo: Uint8Array; cosa: Uint8Array; zona: Uint8Array; techo: Uint8Array }

/** Los arbolitos, cada uno con su sombra. Los usa también la carta. */
export function arbolito(b: Bioma, v: number): Lienzo {
  const f = new Lienzo(18, 24, 9, 20), H = TINTES[b].hojas, K = R.corteza, F = fina(H[v % H.length]), copa = (x: number, y: number, r: number, t = 0) => { for (let q = -r; q <= r; q++) for (let p = -r - .5; p <= r + .5; p++) if (p * p / ((r + .5) ** 2) + q * q / (r * r) <= 1) f.p(x + p, y + q, F[Math.max(1, Math.min(8, Math.round(4.4 + t - p / r * 1.5 - q / r * 2 + (fijo(x + p | 0, y + q | 0, v) - .5) * 2.4)))]); };
  const pino = (nieve: boolean) => { f.caja(8, 18, 2, 3, K[1]); for (let k = 0; k < 4; k++) { const y0 = 3 + k * 4, w = 2 + k * 1.5; for (let q = 0; q < 5; q++) { const a = w * (q + 1) / 5; for (let p = -a; p <= a; p++) f.p(9 + p, y0 + q, nieve && q < 3 && p < a * .5 ? hex(q ? '#dde7ee' : '#f8fbfd') : F[Math.max(0, Math.min(8, Math.round(5 - p / a * 1.6 - q * .5)))]); } } };
  f.sombra(10, 20, 7, 2.4, 90);
  switch (b) {
    case 'nevado': pino(true); break; case 'sierra': case 'ceniza': if (v % 3 < 2) pino(false); else { f.caja(8, 13, 2, 8, K[1]); copa(9, 9, 5.5); } break;
    case 'desierto': { const G = fina(H[0]); for (let y = 6; y < 21; y++) for (let x = 7; x < 11; x++) f.p(x, y, G[7 - (x - 7) * 2]); f.caja(3, 9, 2, 6, G[6]).caja(3, 14, 5, 2, G[4]); if (v % 2) f.caja(13, 7, 2, 6, G[3]).caja(10, 12, 5, 2, G[2]); f.ps(G[7], 8, 5, 9, 5); break; }
    case 'volcan': for (const [x, y, x1, y1] of [[9, 20, 9, 7], [9, 13, 4, 7], [9, 11, 14, 5], [9, 8, 7, 3], [4, 7, 2, 5]]) f.linea(x, y, x1, y1, TINTES.volcan.hojas[0][x1 > 9 ? 1 : 3], 2); if (v % 2) f.ps(LAVA[5], 9, 15, 9, 12); break;
    case 'pantano': f.tubo([[9, 21], [9, 12]], [3, 1.8], K); copa(5, 10, 4); copa(13, 9, 4, -.6); copa(9, 7, 5, .4); for (const x of [3, 6, 12, 15]) f.linea(x, 12, x, 16 + x % 3, hex('#7d8468')); break;
    default: f.caja(8, 13, 2, 8, K[1]).caja(8, 13, 1, 8, K[3]); copa(5, 11, 4); copa(13, 11, 4, -.7); copa(9, 7, 5, .5);
  }
  return f.orilla(mezcla(hex('#1d1510'), F[1], .4), .25);
}
function palmita(v: number): Lienzo { const f = new Lienzo(20, 24, 10, 21), H = fina(R.hoja), d = v % 2 ? 2 : -2; f.sombra(11, 21, 6, 2, 90); for (let k = 0; k < 14; k++) f.caja(Math.round(10 + d * (k / 14) ** 2), 20 - k, 2, 1, R.palma[k % 3 ? 3 : 1]); for (const [x, y, t] of [[1, 9, 5], [4, 3, 7], [13, 2, 6], [19, 8, 4], [5, 13, 3], [17, 13, 2]]) f.tubo([[10 + d, 7], [(10 + d + x) / 2, (7 + y) / 2 - 2], [x, y]], [1, 1.5, .5], H[t]); return f.orilla(hex('#1d2410'), .25); }
const matas = new Map<string, Lienzo>();
const guarda = (k: string, f: () => Lienzo) => { let l = matas.get(k); if (!l) matas.set(k, l = f()); return l; };

/** Distancia en casillas a lo que cumple `es`, hasta `tope`. */
function lejania(es: (i: number) => boolean, tope: number): Float32Array { const d = new Float32Array(N * N).fill(tope), cola: number[] = []; for (let i = 0; i < N * N; i++) if (es(i)) { d[i] = 0; cola.push(i); } for (let k = 0; k < cola.length; k++) { const i = cola[k], x = i % N, v = d[i] + 1; if (v >= tope) continue; for (const j of [x ? i - 1 : -1, x < N - 1 ? i + 1 : -1, i - N, i + N]) if (j >= 0 && j < N * N && d[j] > v) { d[j] = v; cola.push(j); } } return d; }
let grano: Float32Array | null = null, ola: Float32Array | null = null; const G = 128;
function granos() { if (grano) return; grano = new Float32Array(G * G); ola = new Float32Array(G * G); const env = (v: number) => v; for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) { const u = x / G, w = y / G, m = (a: number, b: number, t: number) => a * (1 - t) + b * t, q = (s: number, e: number) => { const X = x / e, Y = y / e, P = G / e; return m(m(ruido(X, Y, s, 1), ruido(X - P, Y, s, 1), u), m(ruido(X, Y - P, s, 1), ruido(X - P, Y - P, s, 1), u), w); }; grano[env(y) * G + x] = q(3, 3) * .5 + q(5, 8) * .5; ola[y * G + x] = q(9, 14) * .6 + q(11, 5) * .4; } }
const esPena = (c: number) => c === C.pena || c === C.veta_cobre || c === C.veta_hierro;

/** Pinta la isla por ratitos; cada `yield` es una pausa. Al final da el dibujo y, aparte, la línea de espuma de su costa. */
export function* pintaIslita(t: Planta): Generator<null, { f: Uint32Array; espuma: Uint32Array }> {
  granos(); const L = LADO_ISLITA, f = new Lienzo(L, L), e = new Uint32Array(L * L), TI = TINTES[t.bioma], b = t.bioma, gr = grano!, ol = ola!, ramp: (Rampa | null)[] = [null, null, TI.arena, TI.pasto, TI.bosque, TI.tierra, TI.roca, fina(R.tabla), fina(R.piedra), LODO, LAVA, HIELO];
  const dt = lejania(i => t.suelo[i] >= 2, 10), dm = lejania(i => !esPena(t.cosa[i]), 9), en = (A: ArrayLike<number>, x: number, y: number, fuera: number) => x < 0 || y < 0 || x >= N || y >= N ? fuera : A[y * N + x]; yield null;
  const suave = (A: Float32Array, X: number, Y: number, fuera: number) => { const a = Math.floor(X - .5), c = Math.floor(Y - .5), u = X - .5 - a, v = Y - .5 - c; return (en(A, a, c, fuera) * (1 - u) + en(A, a + 1, c, fuera) * u) * (1 - v) + (en(A, a, c + 1, fuera) * (1 - u) + en(A, a + 1, c + 1, fuera) * u) * v; };
  const mar = TI.mar, blanca = hex('#e4f3ea'), blanca2 = hex('#a9d2c8');
  for (let y = 0; y < L; y++) {
    for (let x = 0; x < L; x++) {
      const g = gr[(y % G) * G + x % G], w = ol[(y % G) * G + x % G], X = (x - MARGEN) / PUNTO + (w - .5) * 1.5, Y = (y - MARGEN) / PUNTO + (ol[((y + 50) % G) * G + (x + 70) % G] - .5) * 1.5, a = Math.floor(X - .5), c = Math.floor(Y - .5), u = X - .5 - a, v = Y - .5 - c; let s = 0, m = -1; const q0 = en(t.suelo, a, c, 0), q1 = en(t.suelo, a + 1, c, 0), q2 = en(t.suelo, a, c + 1, 0), q3 = en(t.suelo, a + 1, c + 1, 0), p0 = (1 - u) * (1 - v), p1 = u * (1 - v), p2 = (1 - u) * v, p3 = u * v;
      if (q0 === q1 && q0 === q2 && q0 === q3) s = q0; else for (const [k, r] of [[q0, p0 + (q1 === q0 ? p1 : 0) + (q2 === q0 ? p2 : 0) + (q3 === q0 ? p3 : 0)], [q1, p1 + (q3 === q1 ? p3 : 0) + (q2 === q1 ? p2 : 0)], [q2, p2 + (q3 === q2 ? p3 : 0)], [q3, p3]]) if (r > m) { m = r; s = k; }
      if (s < 2) { const d = suave(dt, X, Y, 10), h = d + (g - .5) * 1.1; if (h > 7.4) continue; const al = Math.max(0, Math.min(1, (7.4 - h) / 4.2)); f.d[y * L + x] = (mezcla(mar[h < 1.3 ? 7 : h < 2.6 ? 6 : h < 4.3 ? 5 : 4], mar[4], h < 1.3 ? 0 : .2) & 0xffffff | Math.round(al * 236) << 24) >>> 0; if (d > .55 && d < 1.05) e[y * L + x] = g > .42 ? blanca : blanca2; else if (d > 1.7 && d < 1.95 && g > .5) e[y * L + x] = (blanca2 & 0xffffff | 150 << 24) >>> 0; continue; }
      let n = 4 + (g - .5) * 5 + (w - .5) * 2.4, col: Color; if (s === S.lava) { col = LAVA[Math.max(2, Math.min(8, Math.round(4.6 + (g - .5) * 11)))]; f.d[y * L + x] = col; continue; }
      const ab = en(t.suelo, Math.floor(X), Math.floor(Y + .34), 0); if (ab < 2) n -= 2.4; if (b === 'desierto' && s === S.pasto && suave(dt, X, Y, 10) === 0) { const k = Math.sin((y + w * 26) * .8); n += k > .75 ? 1.4 : 0; } col = ramp[s]![Math.max(0, Math.min(8, Math.round(n)))]; f.d[y * L + x] = col;
    } if (y % 24 === 23) yield null;
  }
  if (b === 'desierto') void OASIS;
  // Las montañas: cada columna levanta según qué tan adentro de la peña está. Se pinta de atrás para adelante, con todo lo demás de esa fila.
  const P = fina(TI.pena), nieve = b === 'nevado' || b === 'sierra' || b === 'ceniza', alto = (x: number, y: number) => { const X = (x - MARGEN) / PUNTO, Y = (y - MARGEN) / PUNTO, d = suave(dm, X, Y, 0); return d <= .28 ? 0 : Math.pow(Math.min(7, d), 1.12) * 5.6 * (.72 + ol[((y * 2) % G) * G + (x * 2) % G] * .56) + gr[(y % G) * G + x % G] * 2.6; };
  const previo = new Float32Array(L), fila = new Float32Array(L), ES = PUEBLO[b], TE = fina(ES.techo[0]), CA = fina(ES.muro === 3 ? R.barro : ES.muro === 2 ? R.piedra : R.hueso);
  for (let j = 0; j < N; j++) {
    for (let r = 0; r < PUNTO; r++) { const y = MARGEN + j * PUNTO + r; for (let x = MARGEN; x < L - MARGEN; x++) { const i = j * N + ((x - MARGEN) / PUNTO | 0); fila[x] = dm[i] > 0 || dm[Math.max(0, i - 1)] > 0 || dm[Math.min(N * N - 1, i + 1)] > 0 || dm[Math.min(N * N - 1, i + N)] > 0 || dm[Math.max(0, i - N)] > 0 ? alto(x, y) : 0; }
      for (let x = MARGEN; x < L - MARGEN; x++) { const h = fila[x]; if (h <= .4) { previo[x] = h; continue; } const pl = fila[x - 1] - fila[x + 1], pa = previo[x] - h, g = gr[((y + 31) % G) * G + x % G]; let n = 3.4 - pl * .95 + pa * -.5 + (g - .5) * 3 + Math.min(2, h / 18), c = P[Math.max(0, Math.min(8, Math.round(n)))]; if (nieve && h > (b === 'nevado' ? 9 : 25) + g * 9) c = mezcla(hex('#a9bccb'), hex('#fbfdfe'), Math.max(0, Math.min(1, n / 7))); if (b === 'desierto' && Math.floor(h / 4) % 2) c = P[Math.max(0, Math.min(8, Math.round(n - 1.1)))]; if (b === 'volcan' && h > 32 + g * 7) c = LAVA[Math.max(2, Math.min(8, Math.round(2 + (h - 32) * .5)))]; const Y = Math.round(y - h), fin = y + (fila[x] > 0 && alto(x, y + 1) <= .4 ? 1 : 0); for (let q = Y; q <= fin; q++) { if (q > Y + 2 && previo[x] > h + 1) break; f.p(x, q, q === Y ? c : q - Y < 3 ? c : P[Math.max(0, Math.min(8, Math.round(n - 1.6 - (q - Y) * .03)))]); } previo[x] = h; }
    }
    for (let a = 0; a < N; a++) { const i = j * N + a, c = t.cosa[i], X = MARGEN + a * PUNTO + 4, Y = MARGEN + j * PUNTO + 6; if (!c && !t.techo[i]) continue; const v = (a * 3 + j * 5) % 6, pon = (l: Lienzo) => f.pega(l, X - l.ax + (v % 3 - 1), Y - l.ay + (v & 1)), punto = (k: Color, k2: Color, w = 3) => f.caja(X - 1, Y - w, w, w, k).caja(X - 1, Y, w, 1, k2);
      if (t.techo[i] || t.zona[i] && (c === C.muro_p || c === C.puerta_p) || c === C.pared || c === C.puerta) { const so = i + N < N * N && !(t.techo[i + N] || t.cosa[i + N] === C.muro_p || t.cosa[i + N] === C.puerta_p || t.cosa[i + N] === C.pared || t.cosa[i + N] === C.puerta), x0 = X - 4, y0 = Y - 14; for (let q = 0; q < 8; q++) for (let p = 0; p < 8; p++) f.p(x0 + p, y0 + q, TE[Math.max(1, Math.min(8, 5 - (q % 3 === 2 ? 2 : 0) - ((p + (q / 3 | 0) * 2) % 4 === 3 ? 1 : 0)))]); if (so) { for (let q = 8; q < 16; q++) for (let p = 0; p < 8; p++) f.p(x0 + p, y0 + q, q < 9 ? TE[1] : q > 14 ? R.piedra[1] : CA[5 - (p > 5 ? 1 : 0)]); if (c === C.puerta_p || c === C.puerta) f.caja(x0 + 2, y0 + 10, 4, 6, R.madera[1]); else if (a % 2) f.caja(x0 + 3, y0 + 10, 3, 3, hex('#3d2b2a')); } continue; }
      switch (c) {
        case C.arbol: pon(guarda(`${b}${v}`, () => arbolito(b, v))); break; case C.palmera: case C.palmera_sola: pon(guarda(`palma${v & 1}`, () => palmita(v))); break;
        case C.arbusto: case C.arbusto_solo: { const H = TI.verde; f.bola(X, Y - 2, 3.4, 2.8, H, { trama: 0 }); if (c === C.arbusto) f.ps(R.baya[3], X - 1, Y - 3, X + 1, Y - 1); break; } case C.roca: f.bola(X, Y - 2, 3.2, 2.6, TI.pena, { trama: 0 }); break;
        case C.trigo: case C.trigal: for (const [p, q] of [[-2, 0], [0, -1], [2, 0]]) f.caja(X + p, Y - 4 + q, 1, 4, R.trigo[3]).p(X + p, Y - 5 + q, R.trigo[4]); break; case C.hierba: f.linea(X - 1, Y, X - 2, Y - 3, TI.verde[3]).linea(X + 1, Y, X + 2, Y - 4, TI.verde[2]); break; case C.fruto: punto(hex({ sakura: '#f2c9d2', otono: '#ee8a2a', desierto: '#c43f60', pantano: '#6fd3b4', nevado: '#935c33', volcan: '#d8342a' }[b as 'sakura'] ?? '#d9713f'), TI.verde[1], 4); break;
        case C.muro: f.caja(X - 4, Y - 12, 8, 6, R.noche[3]).caja(X - 4, Y - 6, 8, 8, R.noche[1]); break; case C.faro: f.caja(X - 4, Y - 34, 9, 34, CA[6]).caja(X + 2, Y - 34, 3, 34, CA[3]).caja(X - 4, Y - 26, 9, 5, R.rojo[2]).caja(X - 4, Y - 13, 9, 5, R.rojo[2]).caja(X - 5, Y - 37, 11, 3, R.noche[2]).caja(X - 3, Y - 43, 7, 6, R.oro[4]).caja(X - 4, Y - 46, 9, 3, R.rojo[1]); break;
        case C.fogata: case C.horno: case C.fragua: f.caja(X - 2, Y - 4, 5, 5, R.piedra[2]).caja(X - 1, Y - 3, 3, 2, R.fuego[3]); break; case C.cofre: case C.baul: f.caja(X - 3, Y - 4, 6, 4, R.madera[2]).caja(X - 3, Y - 4, 6, 1, R.madera[4]).p(X, Y - 2, R.oro[3]); break; case C.barco: f.caja(X - 7, Y - 1, 14, 4, R.madera[1]).caja(X - 6, Y - 1, 12, 1, R.madera[4]).caja(X, Y - 14, 1, 13, R.madera[3]).caja(X + 2, Y - 12, 5, 9, R.tela[3]).caja(X - 5, Y - 9, 4, 6, R.tela[2]); break;
      }
    } if (j % 8 === 7) yield null;
  }
  return { f: f.d, espuma: e };
}
