// La carta de navegación: un pergamino donde se va dibujando lo que ya se navegó. También la brújula de a bordo.
import { fijo, ruido } from '../motor/azar.ts';
import { BIOMA } from '../motor/biomas.ts';
import { aMar, BRUMA, CENTRO, CUADRO, CUADROS, ESCALA, type Sitio } from '../motor/carta.ts';
import { C, N, PISTAS } from '../motor/datos.ts';
import type { Motor } from '../motor/motor.ts';
import { sueloDe } from '../motor/navega.ts';
import type { Jugador } from '../motor/tipos.ts';
import { hex, Lienzo, mezcla, R, TINTA, type Color } from './lienzo.ts';
import { planos, TINTES } from './tintes.ts';

/** Cuánto mar cabe en la hoja, del centro a la orilla, y qué tan grandes se dibujan las islas para que se vean. */
const ALCANZA = 150, LUPA = 1.75, CERCA = 8.4, LEJOS = 30;
/** El puerto no sale en la carta hasta saber llegar. */
export const enCarta = (m: Motor, s: Sitio) => m.vista(s.isla) && (s.isla !== 'puerto' || m.pistasLeidas() >= PISTAS || m.pisada('puerto'));
/** Dónde cae un punto del mar en la hoja, de 0 a 1. Junto a las islas el dibujo se agranda con ellas. */
export function enHoja(m: Motor, x: number, y: number): [number, number] {
  for (const s of m.carta.l) { const dx = x - s.x, dy = y - s.y, d = Math.hypot(dx, dy); if (d >= LEJOS || !enCarta(m, s)) continue; const e = d <= CERCA ? d * LUPA : CERCA * LUPA + (d - CERCA) / (LEJOS - CERCA) * (LEJOS - CERCA * LUPA), k = d ? e / d : 1; x = s.x + dx * k; y = s.y + dy * k; break; }
  return [(x - CENTRO + ALCANZA) / (ALCANZA * 2), (y - CENTRO + ALCANZA) / (ALCANZA * 2)];
}
/** Dónde anda alguien en la hoja, en tierra o en el mar. */
export function lugarDe(m: Motor, j: Jugador): [number, number] { const s = m.sitio(j.isla); return j.isla === 'mar' ? enHoja(m, j.x, j.y) : enHoja(m, ...aMar(s, j.x, j.y)); }

const PAPEL = ['#c3a878', '#cfb688', '#dac497', '#e3cfa5', '#ead9b4'].map(q => hex(q)), AGUA = hex('#86aaa4'), HONDA = hex('#5f8c8d'), LINEA = hex('#5b3a26'), NUBE = ['#8f8a80', '#aaa498', '#c4beaf', '#d9d3c4'].map(q => hex(q)), ROJO = hex('#96392f');
/** Lo que cambia la hoja: mientras no cambie, no se vuelve a dibujar. */
export const claveCarta = (m: Motor, W: number) => `${m.mapa.id}:${W}:${m.nieblaV}:${m.mapa.vistas}:${m.mapa.pisadas}:${m.pistasLeidas()}`;
let ultima: { k: string; c: HTMLCanvasElement } | null = null;
export function laCarta(m: Motor, W: number): HTMLCanvasElement {
  const k = claveCarta(m, W); if (ultima?.k === k) return ultima.c; const c = document.createElement('canvas'); c.width = c.height = W; const g = c.getContext('2d')!, d = g.createImageData(W, W); new Uint32Array(d.data.buffer).set(pintaCarta(m, W)); g.putImageData(d, 0, 0); ultima = { k, c }; return c;
}
export function pintaCarta(m: Motor, W: number): Uint32Array {
  const o = new Uint32Array(W * W), esc = ALCANZA * 2 / W, x0 = CENTRO - ALCANZA, s0 = m.mapa.semilla % 997, sabe = new Uint8Array(W * W), tierra = new Uint8Array(W * W), puerto = m.carta.de.puerto!, tapado = m.pistasLeidas() < PISTAS && !m.pisada('puerto');
  const nie = (a: number, b: number) => a < 0 || b < 0 || a >= CUADROS || b >= CUADROS ? 0 : m.niebla[b * CUADROS + a];
  // El papel, el agua navegada y la bruma.
  const H = Math.ceil(W / 3) + 2, man = new Float32Array(H * H), nub = new Float32Array(H * H); for (let y = 0; y < H; y++) for (let x = 0; x < H; x++) { const u = x * 3 * esc, v = y * 3 * esc; man[y * H + x] = ruido(u / 21, v / 21, 41, 3); nub[y * H + x] = ruido(u / 24, v / 15, 77 + s0, 2); }
  const suave = (q: Float32Array, x: number, y: number) => { const u = x / 3, v = y / 3, a = u | 0, b = v | 0, p = u - a, r = v - b, i = b * H + a; return (q[i] * (1 - p) + q[i + 1] * p) * (1 - r) + (q[i + H] * (1 - p) + q[i + H + 1] * p) * r; };
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, u = x0 + (x + .5) * esc, v = x0 + (y + .5) * esc, n = suave(man, x, y), g = fijo(x, y, 5); let c = PAPEL[Math.max(0, Math.min(4, Math.floor(1 + n * 3.4 + (g > .93 ? 1 : g < .05 ? -1 : 0))))];
    const a = u / CUADRO - .5, b = v / CUADRO - .5, A = Math.floor(a), B = Math.floor(b), p = a - A, q = b - B, f = (nie(A, B) * (1 - p) + nie(A + 1, B) * p) * (1 - q) + (nie(A, B + 1) * (1 - p) + nie(A + 1, B + 1) * p) * q, nu = suave(nub, x, y);
    if (f + (n - .5) * .9 > .5) { sabe[i] = 1; c = mezcla(c, AGUA, .46); } else if (f + (n - .5) * .9 > .44) c = mezcla(c, LINEA, .22); else if ((x + y * 2) % 11 === 0 && g > .25) c = mezcla(c, LINEA, .1);
    const d = Math.hypot(u - CENTRO, v - CENTRO), t = Math.max((d - BRUMA + 3) / 9, tapado && m.niebla[Math.floor(puerto.y / CUADRO) * CUADROS + Math.floor(puerto.x / CUADRO)] ? (18 - Math.hypot(u - puerto.x, v - puerto.y)) / 7 : -9) + (nu - .5) * 2.4;
    if (t > .35) { const q = nu * 6.5 + Math.min(3, t) * .55, k = 3 - Math.abs(Math.floor(q) % 6 - 3), e = q % 1; c = mezcla(c, e < .07 ? NUBE[0] : mezcla(NUBE[Math.max(0, Math.min(3, k))], NUBE[2], .35), Math.min(1, .6 + (t - .35) * .7)); sabe[i] = 2; } else if (t > .27) c = mezcla(c, LINEA, .5);
    o[i] = c;
  }
  // Los rumbos que salen del centro, como en las cartas viejas.
  for (let k = 0; k < 16; k++) for (let r = 0; r < W * .5; r++) { const x = Math.round(W / 2 + Math.cos(k * Math.PI / 8) * r), y = Math.round(W / 2 + Math.sin(k * Math.PI / 8) * r), i = y * W + x; if (x < 0 || y < 0 || x >= W || y >= W || sabe[i] === 2 || k % 2 && r % 3 === 2) continue; o[i] = mezcla(o[i], k % 4 ? LINEA : ROJO, k % 2 ? .1 : .2); }
  // Las islas: las pisadas con su terreno; las que solo se vieron de lejos, en un solo tono.
  for (const s of m.carta.l) {
    if (!enCarta(m, s)) continue; const suelo = sueloDe(m, s), T = m.mapa.islas[s.isla], ya = m.pisada(s.isla), col = planos(s.bioma), tin = hex(BIOMA[s.bioma].tinta), copa = TINTES[s.bioma].hojas, r = Math.ceil(9 * LUPA / esc), cx = (s.x - x0) / esc, cy = (s.y - x0) / esc;
    for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) {
      const x = Math.round(cx) + a, y = Math.round(cy) + b; if (x < 0 || y < 0 || x >= W || y >= W) continue; const u = ((x + .5 - cx) * esc / LUPA) * ESCALA + N / 2, v = ((y + .5 - cy) * esc / LUPA) * ESCALA + N / 2; if (u < 0 || v < 0 || u >= N || v >= N) continue; const q = Math.floor(v) * N + Math.floor(u), e = suelo[q]; if (e < 2) { if (e === 1 && sabe[y * W + x] < 2) o[y * W + x] = mezcla(o[y * W + x], AGUA, .5); continue; }
      const i = y * W + x; tierra[i] = 1; if (!ya) { o[i] = mezcla(tin, PAPEL[3], (x - y) % 4 === 0 ? .62 : .36); continue; } const c = T?.cosa[q] ?? 0; let k: Color = mezcla(col[e], tin, .25); if (c === C.pena || c === C.veta_cobre || c === C.veta_hierro) k = fijo(x, y, 3) > .6 ? TINTES[s.bioma].pena[2] : TINTES[s.bioma].pena[1]; else if (c === C.arbol && fijo(x, y, 8) > .3) k = copa[(x + y) % copa.length][1]; if (T?.zona[q] && T.techo[q]) k = ROJO; o[i] = mezcla(k, PAPEL[3], .16);
    }
  }
  // La costa en tinta y las rayas del agua alrededor.
  const d = new Uint8Array(W * W).fill(99); let cola: number[] = []; for (let i = W; i < W * W - W; i++) if (!tierra[i] && (tierra[i - 1] || tierra[i + 1] || tierra[i - W] || tierra[i + W])) { d[i] = 0; cola.push(i); }
  for (let n = 1; n < 8; n++) { const l: number[] = []; for (const i of cola) for (const k of [i - 1, i + 1, i - W, i + W]) if (k >= 0 && k < W * W && !tierra[k] && d[k] > n) { d[k] = n; l.push(k); } cola = l; }
  const ra = esc > .7 ? 1 : 1.5; for (let i = 0; i < W * W; i++) if (d[i] === 0) o[i] = mezcla(o[i], LINEA, .92); else if (d[i] < 8 && sabe[i] !== 2 && (d[i] === Math.round(2 * ra) || d[i] === Math.round(4 * ra))) o[i] = mezcla(o[i], HONDA, d[i] < 4 ? .62 : .34);
  // Los arrecifes que ya se vieron.
  const punto = (x: number, y: number, c: Color, k = 1) => { if (x >= 0 && y >= 0 && x < W && y < W) o[y * W + x] = mezcla(o[y * W + x], c, k); };
  for (const q of m.carta.arrecifes) { const [a, b] = enHoja(m, q.x, q.y), x = Math.round(a * W), y = Math.round(b * W); if (sabe[y * W + x] !== 1) continue; for (let k = -2; k <= 2; k++) { punto(x + k, y, LINEA, .8); punto(x, y + k, LINEA, .8); } for (const [p, r] of [[-2, -2], [2, 2], [-2, 2], [2, -2]]) punto(x + p, y + r, LINEA, .55); }
  rosa(o, W); marco(o, W); return o;
}
/** La rosa de los vientos, en una esquina que la bruma siempre deja libre. */
function rosa(o: Uint32Array, W: number) {
  const r = Math.round(W * .062), cx = Math.round(W * .1), cy = Math.round(W * .9); for (let y = -r - 4; y <= r + 4; y++) for (let x = -r - 4; x <= r + 4; x++) {
    const d = Math.hypot(x, y), i = (cy + y) * W + cx + x; if (d > r + 3.4) continue; let c = mezcla(PAPEL[4], PAPEL[2], d / r * .6); if (d > r + 2.3 || Math.abs(d - r * .62) < .5) c = LINEA;
    const g = Math.atan2(y, x); for (const [off, L, w] of [[Math.PI / 4, r * .74, r * .2], [0, r * 1.02, r * .24]] as const) { const k = Math.round((g - off) / (Math.PI / 2)), h = g - off - k * Math.PI / 2, u = Math.cos(h) * d, v = Math.sin(h) * d, a = Math.abs(v), e = w * .72; if (u > L || (u < e ? a > u * (w / e) * .9 : a > w * .9 * (L - u) / (L - e))) continue; const norte = off === 0 && k === -1; c = v > 0 ? norte ? ROJO : LINEA : mezcla(PAPEL[4], LINEA, .12); }
    o[i] = c;
  }
}
function marco(o: Uint32Array, W: number) { const g = Math.max(3, Math.round(W / 130)), t = W / 20; for (let k = 0; k < W; k++) for (let b = 0; b < g + 2; b++) { const c = b === 0 || b === g + 1 ? LINEA : Math.floor(k / t) % 2 ? LINEA : PAPEL[4]; for (const i of [b * W + k, (W - 1 - b) * W + k, k * W + b, k * W + W - 1 - b]) { const x = i % W, y = (i - x) / W, e = Math.min(x, y, W - 1 - x, W - 1 - y); if (e === b) o[i] = c; } } }

/** La brújula de a bordo: la aguja roja marca a dónde vas y la cinta de la orilla, hacia dónde sopla el viento. Los rumbos van en 32 partes; -1 es sin destino. */
export function brujula(destino: number, viento: number): Lienzo {
  const l = new Lienzo(46, 46), c = 22.5, B = R.cobre, O = R.oro; for (let y = 0; y < 46; y++) for (let x = 0; x < 46; x++) { const a = x - c, b = y - c, d = Math.hypot(a, b), luz = (-a * .5 - b * .7) / (d || 1); if (d > 22.4) continue; l.p(x, y, d > 21.3 ? TINTA : d > 16.9 ? O[luz > .5 ? 4 : luz > .1 ? 3 : luz > -.5 ? 2 : 1] : d > 15.9 ? B[0] : mezcla(hex('#efe2c4'), hex('#c9b286'), Math.max(0, .55 - luz * d / 24 + d / 60))); }
  for (let k = 0; k < 16; k++) { const g = k * Math.PI / 8, r = k % 4 ? k % 2 ? 14.6 : 14 : 12.4; for (let q = r; q < 15.6; q += .5) l.p(c + Math.cos(g) * q - .5, c + Math.sin(g) * q - .5, k % 4 ? hex('#8c6f48') : B[0]); } l.ps(ROJO, 21, 8, 21, 9, 21, 10, 21, 11, 22, 9, 23, 10, 24, 8, 24, 9, 24, 10, 24, 11);
  if (destino >= 0) { const g = destino / 32 * Math.PI * 2, ca = Math.cos(g), sa = Math.sin(g); for (let y = 0; y < 46; y++) for (let x = 0; x < 46; x++) { const a = x - c, b = y - c, u = a * ca + b * sa, v = -a * sa + b * ca, e = Math.abs(v), t = u >= 0 ? 3.4 * (1 - u / 14.5) : 3 * (1 + u / 9.5); if (e < t - .1 && u < 14.5 && u > -9.5) l.p(x, y, u >= 0 ? v < 0 ? hex('#d9503f') : hex('#96282a') : v < 0 ? hex('#8a8f95') : hex('#565d66')); else if (e < t + .85 && u < 15.4 && u > -10.4) l.p(x, y, TINTA); } l.caja(21, 21, 4, 4, O[3]).ps(O[4], 21, 21, 22, 21).ps(O[1], 24, 24, 23, 24); }
  const g = viento / 32 * Math.PI * 2; for (let y = 0; y < 46; y++) for (let x = 0; x < 46; x++) { const a = x - c, b = y - c, u = a * Math.cos(g) + b * Math.sin(g) - 19.2, v = Math.abs(-a * Math.sin(g) + b * Math.cos(g)); if (u > -3.4 && u < 3.2 && v < (3.2 - u) * .72) l.p(x, y, u > -2.4 && v < (2.2 - u) * .6 ? hex('#a8dbe6') : TINTA); } return l;
}
