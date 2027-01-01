// Las dieciséis cabezas. Cada una sirve en los cinco estilos: tal cual, con casco, quemada o con máscara.
import { R, type Color, type Op, type Pieza, type Rampa } from '../taller';
import type { Cabeza, Sombrero } from '../estilos';

export const PICO = R('#ff9a3d'), ORO = R('#ffc648'), NEGRO = R('#2b2140'), ROJO = R('#e8405a'), BLANCO = R('#f2edfb'), HUESO = R('#e9dcc4', '#2a1440');
const PIEL: Record<Cabeza, Rampa> = {
  pato: R('#ffd23f'), ganso: R('#f2eefb'), gallo: R('#fbeccb'), paloma: R('#9fb0d8'), buho: R('#b98552'), tostada: R('#e9ac58'), bagel: R('#dd9440'), croissant: R('#f0a040'), brioche: R('#eda23e'), baguette: R('#dba255'),
  masa: R('#f3dcae', '#3a1a3a'), candado: R('#f2b632'), cajero: R('#7f93c9'), moneda: R('#ffc93c'), dron: R('#9aa8d0'), horno: R('#a8667a'),
};
const BRILLA: Cabeza[] = ['tostada', 'bagel', 'croissant', 'brioche', 'baguette', 'masa'], FIERRO: Cabeza[] = ['candado', 'cajero', 'moneda', 'dron', 'horno'], AVES: Cabeza[] = ['pato', 'ganso', 'gallo', 'paloma', 'buho'];
export const esAve = (c: Cabeza) => AVES.includes(c), esFierro = (c: Cabeza) => FIERRO.includes(c);
/** De qué es su cuerpo: pluma, pan o fierro. */
export const pielDe = (c: Cabeza): Rampa => PIEL[c];
export const materialDe = (c: Cabeza): Op => ({ m: FIERRO.includes(c) ? 'metal' : BRILLA.includes(c) ? 'brillo' : 'tela' });
/** Qué tan arriba de su centro le queda el sombrero, y qué tan ancho lo ocupa. */
const COPETE: Record<Cabeza, [number, number]> = { pato: [-6, 1], ganso: [-7, .92], gallo: [-6.5, 1], paloma: [-6, .95], buho: [-6.5, 1.1], tostada: [-9, 1], bagel: [-8, 1], croissant: [-8, .8], brioche: [-7, .95], baguette: [-12, .75], masa: [-7, 1], candado: [-5, 1.05], cajero: [-10.5, 1.05], moneda: [-8.5, 1], dron: [-7.5, .95], horno: [-10, 1.1] };

/** Solo la silueta de los que no son aves, en los colores que se pidan. */
function forma(p: Pieza, x: number, y: number, e: number, c: Cabeza, r: Rampa, o: Op) {
  const P = (l: [number, number][], q = r, b = 2.4) => p.p(l.map(([a, d]) => [x + a * e, y + d * e] as [number, number]), q, { ...o, bisel: b * e, curva: .7 }), E = (a: number, d: number, u: number, v: number, q = r, k: Op = {}) => p.e(x + a * e, y + d * e, u * e, v * e, q, { ...o, ...k });
  if (c === 'tostada') P([[-9, -3.5], [-11, -7], [-8.5, -11], [-3, -11.5], [0, -10], [3, -11.5], [8.5, -11], [11, -7], [9, -3.5], [9.4, 9], [-9.4, 9]], r, 3);
  else if (c === 'bagel') E(0, 0, 11.4, 10.6);
  else if (c === 'croissant') { for (const s of [1, -1]) { E(s * 12.5, 5, 3.6, 4.6, r, { rot: s * .9 }); E(s * 8.6, .6, 5.4, 7.6, r, { rot: s * .5 }); } E(0, -1, 7.6, 9.6); }
  else if (c === 'brioche') { E(0, 2.4, 11.6, 8.2); E(0, -6.6, 6.4, 5); }
  else if (c === 'baguette') { p.c(x, y - 9 * e, 6 * e, x, y + 7 * e, 7.6 * e, r, o); }
  else if (c === 'masa') { E(-7, 5, 5.4, 4.6); E(7.5, 4.6, 5, 4.6); E(0, 0, 11, 9.6); E(-4, -7, 4.6, 3.6); }
  else if (c === 'candado') { p.c(x - 6 * e, y - 5 * e, 1.9 * e, x - 6 * e, y - 11 * e, 1.9 * e, R('#c3cbe6'), { m: 'metal' }).c(x + 6 * e, y - 5 * e, 1.9 * e, x + 6 * e, y - 11 * e, 1.9 * e, R('#c3cbe6'), { m: 'metal' }).c(x - 5.6 * e, y - 12 * e, 1.9 * e, x + 5.6 * e, y - 12 * e, 1.9 * e, R('#c3cbe6'), { m: 'metal' }); P([[-11, -6], [11, -6], [10.4, 8], [7, 10], [-7, 10], [-10.4, 8]], r, 3); }
  else if (c === 'cajero') P([[-10, -11], [10, -11], [11, 9.6], [-11, 9.6]], r, 2.6);
  else if (c === 'moneda') E(0, 0, 11.4, 11.4);
  else if (c === 'dron') { E(0, 0, 10.6, 9.6); }
  else P([[-11.6, -10.6], [11.6, -10.6], [11.6, 10], [-11.6, 10]], r, 2.6);
}
/** Lo que trae cada ave además de la cabeza: cresta, orejas, cuello. */
function ave(p: Pieza, x: number, y: number, e: number, c: Cabeza, r: Rampa, adorno: Rampa) {
  if (c === 'ganso') p.c(x + 1 * e, y + 15 * e, 6 * e, x, y + 3 * e, 6.6 * e, r);
  if (c === 'paloma') p.c(x + 1 * e, y + 12 * e, 7 * e, x, y + 4 * e, 7 * e, R('#5f9a86')).e(x + 2 * e, y + 10 * e, 6 * e, 3 * e, R('#8c5fae'));
  if (c === 'gallo') for (const [a, d, q] of [[-5.5, -10, 3.6], [0, -12.4, 4.5], [5.5, -10.4, 3.8]]) p.e(x + a * e, y + d * e, q * e, q * 1.25 * e, adorno, { m: 'brillo' });
  if (c === 'buho') for (const s of [1, -1]) p.p([[x + s * 3 * e, y - 7 * e], [x + s * 11.5 * e, y - 15 * e], [x + s * 10 * e, y - 3 * e]], r, { bisel: 1.4 * e });
}
const ceja = (p: Pieza, x: number, y: number, e: number, a: Color = '#2a1020') => { for (const s of [-1, 1]) p.l(x + s * 9.4 * e, y - 5.6 * e, x + s * 3 * e, y - 2.4 * e, a, 1.7 * e); };
/** Ojos de pocos amigos. */
function ojos(p: Pieza, x: number, y: number, e: number, c: Color = '#ffffff', w = 4, sep = 8) { const W = Math.max(2, Math.round(w * e)), H = Math.max(1, Math.round(1.6 * e)); for (const s of [-1, 1]) for (let i = 0; i < W; i++) for (let j = 0; j < H; j++) p.raya(Math.round(x + s * sep * e) - s * i + (s > 0 ? -1 : 0), Math.round(y) + j + (i > W / 2 - .6 ? 1 : 0), c); }
function pupila(p: Pieza, x: number, y: number, e: number, c: Color, sep = 5) { if (e > 1.1) for (const s of [-1, 1]) for (let i = 0; i < Math.round(e); i++) for (let j = 0; j < Math.round(1.6 * e); j++) p.raya(Math.round(x + s * sep * e - e) + i, Math.round(y + .6 * e) + j, c); }
const pico = (p: Pieza, x: number, y: number, e: number, largo = 17, r = PICO) => p.p([[x - largo * e, y + 3.4 * e], [x - 7 * e, y - .8 * e], [x + 1.4 * e, y + 2.2 * e], [x - 3 * e, y + 7.6 * e], [x - (largo - 3) * e, y + 6.8 * e]], r, { m: 'brillo', bisel: 2 * e }).l(x - (largo - 3) * e, y + 5 * e, x - 2 * e, y + 5 * e, r[1]);

function normal(p: Pieza, x: number, y: number, e: number, c: Cabeza) {
  const r = PIEL[c], o = materialDe(c);
  if (esAve(c)) {
    ave(p, x, y, e, c, r, ROJO); p.e(x, y, (c === 'ganso' ? 9 : 10.4) * e, 9.8 * e, r, c === 'pato' ? { m: 'brillo' } : {});
    if (c === 'buho') { for (const s of [1, -1]) p.e(x - 1 * e + s * 5 * e, y - 1 * e, 5 * e, 5.4 * e, R('#f3dfba')).e(x - 1 * e + s * 4.6 * e, y - .6 * e, 3.2 * e, 3.4 * e, ORO, { m: 'brillo' }).e(x - 1 * e + s * 4.2 * e, y - .2 * e, 1.5 * e, 1.9 * e, NEGRO); p.p([[x - 4 * e, y + 1.4 * e], [x + 2 * e, y + 1.4 * e], [x - 1.4 * e, y + 7.6 * e]], PICO, { m: 'brillo', bisel: 1.2 * e }); ceja(p, x - 1 * e, y - 1.6 * e, e, '#4a2a1c'); return; }
    if (c === 'pato') for (const s of [1, -1]) p.e(x + s * 6.6 * e, y + 4.4 * e, 3.6 * e, 3 * e, r);
    if (c === 'gallo') p.e(x - 5.6 * e, y + 9.6 * e, 2.5 * e, 3.8 * e, ROJO, { m: 'brillo' }).e(x - 1.4 * e, y + 10.2 * e, 2.5 * e, 3.8 * e, ROJO, { m: 'brillo' });
    pico(p, x, y, e, c === 'paloma' ? 14 : c === 'ganso' ? 18 : 16, c === 'paloma' ? R('#4f4668') : PICO); if (c === 'paloma') p.e(x - 6.4 * e, y + .6 * e, 2.6 * e, 1.7 * e, BLANCO); if (c === 'ganso') p.e(x - 6.6 * e, y - .4 * e, 2.6 * e, 2.2 * e, PICO, { m: 'brillo' });
    ceja(p, x - 1 * e, y - 1 * e, e); ojos(p, x - 1 * e, y - 2.6 * e, e, '#ffffff', 4); pupila(p, x - 1 * e, y - 2.6 * e, e, c === 'paloma' ? '#d9482c' : '#3b1030'); return;
  }
  forma(p, x, y, e, c, r, o); const boca = (w = 5, d = 4.4, dientes = true) => { p.q(x - w * e, y + d * e, w * 2 * e, 3.2 * e, NEGRO, { bisel: .6 }); if (dientes) for (let i = 0; i < w; i++) p.raya(Math.round(x - w * e + 1 + i * 2 * e), Math.round(y + (d + .8) * e), '#fff4cf'); };
  if (c === 'tostada') { p.p([[-7, -3.4], [-8.4, -6.6], [-6.4, -9], [-3, -9.4], [0, -8], [3, -9.4], [6.4, -9], [8.4, -6.6], [7, -3.4], [7.2, 7], [-7.2, 7]].map(([a, d]) => [x + a * e, y + d * e] as [number, number]), R('#ffe0a0'), { bisel: 1 }); for (const [a, d] of [[-5, 5], [4, -7], [5, 3]]) p.raya(Math.round(x + a * e), Math.round(y + d * e), '#e9ac58'); }
  if (c === 'bagel') { p.e(x, y + 4.6 * e, 4 * e, 3 * e, NEGRO); for (let i = 0; i < 11; i++) p.raya(Math.round(x + Math.cos(i * 2.4) * (6 + i % 3 * 1.6) * e), Math.round(y - 1 * e + Math.sin(i * 2.4) * (6 + i % 3) * e), i % 3 ? '#fff0c8' : '#5a3320'); }
  if (c === 'croissant') boca(4); if (c === 'brioche') { boca(4.6, 5); p.e(x - 3 * e, y - 8 * e, 1.6 * e, 1 * e, R('#ffe9b0')); }
  if (c === 'baguette') { for (const d of [-11, -6.4, 4]) p.l(x - 4.4 * e, y + (d + 1.4) * e, x + 4 * e, y + (d - 1.4) * e, '#fff0c8', 1.5 * e); boca(3.4, 5.6); }
  if (c === 'masa') { boca(4.6, 3.6, false); for (const [a, d] of [[-8, 9], [6, 10]]) p.c(x + a * e, y + 6 * e, 1.8 * e, x + a * e, y + d * e, 1.4 * e, r); }
  if (c === 'candado') p.e(x, y + 3.4 * e, 2.6 * e, 2.6 * e, NEGRO).q(x - 1.2 * e, y + 4 * e, 2.4 * e, 4.4 * e, NEGRO, { bisel: .4 });
  if (c === 'cajero') { p.q(x - 8 * e, y - 8 * e, 16 * e, 9.4 * e, R('#123a30'), { bisel: 1 }).q(x - 6 * e, y + 4 * e, 12 * e, 2.2 * e, NEGRO, { bisel: .4 }).p([[x - 4.4 * e, y + 5 * e], [x + 4.4 * e, y + 5 * e], [x + 3.8 * e, y + 10.6 * e], [x - 3.8 * e, y + 10.6 * e]], R('#7fd89a'), { bisel: .8 }); ojos(p, x, y - 5 * e, e, '#7dffb0', 3.6, 6); return; }
  if (c === 'moneda') { p.e(x, y, 8.6 * e, 8.6 * e, R('#f0a52a'), { m: 'metal' }); boca(3.6, 4, true); }
  if (c === 'dron') { p.c(x + 3 * e, y - 8 * e, .9 * e, x + 4.4 * e, y - 14 * e, .7 * e, NEGRO).e(x + 4.6 * e, y - 14.6 * e, 1.7 * e, 1.7 * e, ROJO, { m: 'brillo' }).p([[x - 10 * e, y - 4.6 * e], [x + 9 * e, y - 4.6 * e], [x + 7.6 * e, y + 3.4 * e], [x - 8.6 * e, y + 3.4 * e]], NEGRO, { m: 'brillo', bisel: 1 }); ojos(p, x - .6 * e, y - 2.4 * e, e, '#ff5a72', 4.6, 7.4); p.q(x - 3 * e, y + 5.4 * e, 6 * e, 1.4 * e, NEGRO, { bisel: .4 }); return; }
  if (c === 'horno') { p.q(x - 8.4 * e, y - .6 * e, 16.8 * e, 8 * e, NEGRO, { bisel: 1 }).q(x - 7 * e, y + .8 * e, 14 * e, 5.4 * e, R('#ff8a1e', '#a02010'), { m: 'brillo', bisel: 1 }); for (let i = 0; i < 5; i++) p.p([[x + (-6 + i * 2.8) * e, y + 6.2 * e], [x + (-4.8 + i * 2.8) * e, y + (1.6 + i % 2) * e], [x + (-3.4 + i * 2.8) * e, y + 6.2 * e]], R('#ffd76a', '#ff8a1e'), { bisel: .6 }); ceja(p, x, y - 4 * e, e); ojos(p, x, y - 5.8 * e, e, '#fff4cf', 3.6, 7.6); return; }
  ceja(p, x, y - .4 * e, e); ojos(p, x, y - 2 * e, e, c === 'moneda' ? '#fffbe8' : '#fff4cf', 4, 8);
}

/** Casco de la Guardia de Acero. El visor de las aves es un pico; el de los demás, una rendija con rejas. */
function casco(p: Pieza, x: number, y: number, e: number, c: Cabeza, r: Rampa, cr: Rampa, luz: Color) {
  const g = Math.max(1, 1.3 * e);
  if (esAve(c)) {
    if (c === 'ganso' || c === 'paloma') p.c(x + 1 * e, y + 15 * e, 5.6 * e, x, y + 5 * e, 6 * e, R('#5d688f'), { m: 'metal' });
    if (c === 'gallo') for (let i = 0; i < 4; i++) p.p([[x + (-7 + i * 4) * e, y - 8 * e], [x + (-6 + i * 4.4) * e, y - (14 + (i % 3 ? 2.4 : 0)) * e], [x + (-3 + i * 4) * e, y - 8 * e]], cr, { m: 'metal', bisel: 1 }); if (c === 'buho') for (const s of [1, -1]) p.p([[x + s * 4 * e, y - 7 * e], [x + s * 12 * e, y - 15 * e], [x + s * 10 * e, y - 3 * e]], r, { m: 'metal', bisel: 1.6 });
    p.e(x, y, 10 * e, 10.5 * e, r, { m: 'metal' }).p([[x - (c === 'buho' ? 13 : 18) * e, y + 2.5 * e], [x - 8 * e, y - 3 * e], [x + 3 * e, y - 2 * e], [x + 2 * e, y + 6 * e], [x - 8 * e, y + 7 * e]], r, { m: 'metal', bisel: 2.4 * e });
    p.p([[x - 9 * e, y - 5.4 * e], [x + 8 * e, y - 5.4 * e], [x + 8 * e, y - 1.6 * e], [x - 8 * e, y - 1 * e]], NEGRO).l(x - 7.4 * e, y - 3.8 * e, x - 3.2 * e, y - 2.8 * e, luz, g).l(x + 6.4 * e, y - 3.8 * e, x + 2.2 * e, y - 2.8 * e, luz, g).l(x - (c === 'buho' ? 11 : 16) * e, y + 3.4 * e, x + 1 * e, y + 3.4 * e, r[0]);
    for (const d of [0, 2, 4]) p.l(x + (4 + d * .6) * e, y + (2 + d) * e, x + (7.4 - d * .5) * e, y + (2 + d) * e, r[0]);
  } else {
    forma(p, x, y, e, c, r, { m: 'metal' }); p.p([[x - 9.4 * e, y - 5 * e], [x + 9.4 * e, y - 5 * e], [x + 8.6 * e, y - .6 * e], [x - 8.6 * e, y - .6 * e]], NEGRO, { bisel: .8 }).l(x - 7.4 * e, y - 3.6 * e, x - 2.6 * e, y - 2.4 * e, luz, g).l(x + 7.4 * e, y - 3.6 * e, x + 2.6 * e, y - 2.4 * e, luz, g);
    for (const d of [-4, -1.4, 1.2, 3.8]) p.q(x + d * e, y + 2.2 * e, 1.2 * e, 5 * e, NEGRO, { bisel: .2 }); for (const s of [1, -1]) p.e(x + s * 8 * e, y + 1.6 * e, 1.3 * e, 1.3 * e, ORO, { m: 'metal' });
  }
  p.p([[x - 1.6 * e, y - 12 * e], [x + 1.6 * e, y - 12 * e], [x + 1.4 * e, y - 5 * e], [x - 1.4 * e, y - 5 * e]], cr, { m: 'metal', bisel: 1 });
}

const LA = '#ffb02e', LC = '#fff0a0', LR = '#ff6a1e', QUEMA = R('#8a4a2c', '#12061c', '#ffcf8a'), QUEMO = R('#53283a', '#0c0418', '#e08a50');
/** Grieta encendida: un zigzag de lava por encima de la costra. */
export function grieta(p: Pieza, x: number, y: number, a: number, largo: number, s = 1) { let X = x, Y = y; for (let i = 0; i < largo; i++) { const k = ((i * 7 + Math.abs(x * 3)) | 0) % 5 - 2; X += Math.cos(a + k * .45 * s); Y += Math.sin(a + k * .45 * s); p.raya(Math.round(X), Math.round(Y), i < largo * .25 ? LC : i < largo * .7 ? LA : LR, true); if (i < largo * .55) p.raya(Math.round(X) + 1, Math.round(Y), LR, true); } }
export const dientes = (p: Pieza, x0: number, y: number, x1: number, h: number, arriba = 1, paso = 3) => { for (let x = x0; x < x1 - paso * .4; x += paso) p.p([[x, y], [x + paso, y], [x + paso / 2, y + h * arriba]], HUESO, { bisel: .8 }); };
/** Lo que quedó de ella cuando el Pan se la comió: costra, hueso, ojos de brasa y muchos dientes. */
function quemada(p: Pieza, x: number, y: number, e: number, c: Cabeza) {
  const brasa = (X: number, Y: number) => { const w = Math.max(2, Math.round(1.7 * e)); for (let i = 0; i < w; i++) for (let j = 0; j < w; j++) p.raya(Math.round(X - w / 2) + i, Math.round(Y - w / 2) + j, i && j && i < w - 1 || w < 3 && i === j ? LC : LA); };
  if (esAve(c)) {
    ave(p, x, y, e, c, QUEMO, R('#ff7a1e', '#5a0c20')); p.e(x, y, 10.2 * e, 9.6 * e, HUESO).e(x + 3 * e, y - 1 * e, 7.4 * e, 8.6 * e, QUEMA, { si: (X, Y) => X > x - 1 * e + Math.sin(Y * 1.9 / e) * 2.4 * e });
    p.p([[x - 11 * e, y + 3 * e], [x - 1 * e, y + 3 * e], [x - 2 * e, y + 9 * e], [x - 12 * e, y + 9 * e]], R('#2a1a34', '#08030f'), { bisel: .6 });
    p.p([[x - 18 * e, y + 3 * e], [x - 8 * e, y - 1.2 * e], [x + 1 * e, y + 1.6 * e], [x - 2 * e, y + 5 * e], [x - 14 * e, y + 5.4 * e]], R('#d9822c', '#1a0820'), { m: 'brillo', bisel: 1.8 * e }).p([[x - 15 * e, y + 10.4 * e], [x - 7 * e, y + 7.6 * e], [x, y + 7.6 * e], [x - 2 * e, y + 11.6 * e], [x - 10 * e, y + 12.4 * e]], R('#b8641f', '#1a0820'), { bisel: 1.4 * e });
    dientes(p, x - 13 * e, y + 5 * e, x - 2 * e, 2.6 * e, 1, 2.6 * e); dientes(p, x - 11 * e, y + 8.6 * e, x - 2 * e, 2.2 * e, -1, 2.6 * e);
  } else {
    forma(p, x, y, e, c, esFierro(c) ? R('#6b5a6e', '#0c0418', '#e08a50') : QUEMA, { m: esFierro(c) ? 'metal' : 'brillo' }); p.p([[x - 8.4 * e, y + 1.8 * e], [x + 8.4 * e, y + 1.8 * e], [x + 6.4 * e, y + 9 * e], [x - 6.4 * e, y + 9 * e]], R('#2a1a34', '#08030f'), { bisel: .8 });
    p.l(x - 3 * e, y + 5.6 * e, x + 3 * e, y + 5.6 * e, LR, 1); dientes(p, x - 8 * e, y + 1.8 * e, x + 8.4 * e, 3.2 * e, 1, 3.2 * e); dientes(p, x - 6 * e, y + 9 * e, x + 6.4 * e, 2.8 * e, -1, 3 * e);
  }
  for (const s of [-1, 1]) { const X = x - (esAve(c) ? 1 : 0) * e + s * 4.8 * e, Y = y - 3 * e; p.p([[X - s * 3 * e, Y + 2.2 * e], [X + s * 3.6 * e, Y - 2.8 * e], [X + s * 3.4 * e, Y + 1.8 * e], [X, Y + 3 * e]], R('#2a1a34', '#08030f'), { bisel: .5 }); brasa(X + s * .6 * e, Y + .3 * e); }
  grieta(p, x + 4 * e, y - 8 * e, 1.9, 7 * e); grieta(p, x - 6 * e, y - 7 * e, 1.1, 5 * e);
}
/** Dos cuernos de croissant. */
export function cuernos(p: Pieza, x: number, y: number, e: number, n = 7) { for (const s of [1, -1]) { let X = x + s * 8 * e, Y = y - 5 * e, a = s > 0 ? -.15 : Math.PI + .15; for (let i = 0; i < n; i++) { const r = (3.9 - i * (3.1 / n)) * e; p.e(X, Y, r, r, i % 2 ? QUEMA : R('#a8612f', '#12061c', '#ffcf8a'), { m: 'brillo' }); X += Math.cos(a) * r * .95; Y += Math.sin(a) * r * .95; a -= s * .3; } } }

export const estrella = (p: Pieza, x: number, y: number, r: number, c: Rampa) => p.p([...Array(10)].map((_, i) => { const a = -1.571 + i * .6283, q = i % 2 ? r * .45 : r; return [x + Math.cos(a) * q, y + Math.sin(a) * q] as [number, number]; }), c, { m: 'brillo', bisel: 1.2 });
/** Máscara de luchador: ojos recortados, filo de otro color y una marca en la frente. */
function mascara(p: Pieza, x: number, y: number, e: number, c: Cabeza, col: Rampa, filo: Rampa, marca: number) {
  const ojo = (X: number, Y: number, s: number) => { p.p([[X - s * 4.2 * e, Y + 2 * e], [X + s * 1 * e, Y - 3.8 * e], [X + s * 5.2 * e, Y - 4 * e], [X + s * 4 * e, Y + 3.2 * e]], filo, { bisel: .8 * e }).p([[X - s * 2.6 * e, Y + 1.2 * e], [X + s * 1.2 * e, Y - 2 * e], [X + s * 3.7 * e, Y - 2.2 * e], [X + s * 2.9 * e, Y + 1.8 * e]], NEGRO, { bisel: .4 }); const w = Math.max(1, Math.round(1.6 * e)); for (let i = 0; i < w + 1; i++) for (let j = 0; j < w; j++) p.raya(Math.round(X + s * .7 * e - w / 2) + i, Math.round(Y - .6 * e) + j, '#ffffff'); };
  if (esAve(c)) {
    ave(p, x, y, e, c, c === 'ganso' || c === 'paloma' ? PIEL[c] : col, ROJO); p.e(x, y, 10.6 * e, 10.4 * e, col, { m: 'brillo' }); if (c === 'gallo') p.e(x - 5 * e, y + 9.6 * e, 2.3 * e, 3.5 * e, ROJO, { m: 'brillo' }).e(x - 1.2 * e, y + 10.2 * e, 2.3 * e, 3.5 * e, ROJO, { m: 'brillo' });
    if (c === 'buho') p.p([[x - 5 * e, y + 1.4 * e], [x + 2 * e, y + 1.4 * e], [x - 1.5 * e, y + 8 * e]], PICO, { m: 'brillo', bisel: 1.2 * e }); else pico(p, x, y, e, 16, c === 'paloma' ? R('#4f4668') : PICO);
  } else { forma(p, x, y, e, c, col, { m: 'brillo' }); p.e(x, y + 5.4 * e, 5 * e, 3 * e, filo).e(x, y + 5.4 * e, 3.6 * e, 1.9 * e, NEGRO).l(x - 2.4 * e, y + 4.8 * e, x + 2.4 * e, y + 4.8 * e, '#ffffff', 1 * e); }
  for (const s of [-1, 1]) ojo(x - (esAve(c) ? 1.2 : 0) * e + s * 5 * e, y - 2.4 * e, s); const alto = esAve(c) ? 0 : COPETE[c][0] * .25 * e;
  if (marca === 0) estrella(p, x - .6 * e, y - 7.2 * e + alto, 3.4 * e, ORO); else if (marca === 1) p.p([[x - 2 * e, y - 10.6 * e + alto], [x + 1.6 * e, y - 10.6 * e + alto], [x + .6 * e, y], [x - 1.2 * e, y]], filo, { bisel: .8 });
  else for (const s of [1, -1]) p.p([[x + s * 8 * e, y - 2 * e], [x + s * 10.6 * e, y + 1 * e], [x + s * 9 * e, y + 6.4 * e], [x + s * 5.4 * e, y + 8 * e], [x + s * 7.4 * e, y + 3 * e]], filo, { bisel: .9 * e, sobre: true });
}

export interface Trajes { /** Metal del casco, su remate y la luz del visor. */ metal?: Rampa; remate?: Rampa; luz?: Color; /** Máscara y su filo. */ tela?: Rampa; filo?: Rampa; marca?: number }
export function cabeza(p: Pieza, x: number, y: number, e: number, c: Cabeza, modo: 'normal' | 'casco' | 'quemada' | 'mascara' = 'normal', t: Trajes = {}) {
  if (modo === 'casco') casco(p, x, y, e, c, t.metal ?? R('#a9b4d6'), t.remate ?? ORO, t.luz ?? '#ffe27a'); else if (modo === 'quemada') quemada(p, x, y, e, c); else if (modo === 'mascara') mascara(p, x, y, e, c, t.tela ?? ROJO, t.filo ?? BLANCO, t.marca ?? 0); else normal(p, x, y, e, c);
}

/** El sombrero va donde le toca a esa cabeza. */
export function sombrero(p: Pieza, x: number, y: number, e0: number, s: Sombrero, c: Cabeza, col: Rampa, quemado = false) {
  if (s === 'nada') return; const [alto, ancho] = COPETE[c], e = e0 * ancho, Y = y + alto * e0, f = quemado ? '#08030f' : '#150b2e', T = R('#332a4e', f), G = R('#ffc648', f), P = (l: [number, number][], r: Rampa, o: Op = {}) => p.p(l.map(([a, d]) => [x + a * e, Y + d * e] as [number, number]), r, { ...o, bisel: (o.bisel ?? 2) * e });
  if (s === 'gorra') { p.e(x, Y - 1.6 * e, 11.6 * e, 5.6 * e, col, { si: (_, b) => b < Y + 1.2 * e }); P([[-14, -.2], [9, -.2], [8, 3.4], [-15, 3.4]], T, { m: 'brillo', bisel: 1.4 }); p.e(x - 3.4 * e, Y - 3.2 * e, 2.3 * e, 2.3 * e, G, { m: 'metal' }); }
  if (s === 'militar') { P([[-15, -7], [-9, -11], [9, -11], [14, -7], [10, -1], [-11, -1]], col, { bisel: 2.4 }); P([[-11, -2], [10, -2], [10, 1.4], [-11, 1.4]], T, { bisel: 1 }); P([[-15, 1], [6, 1], [3, 4], [-14, 4.4]], R('#1f1834'), { m: 'brillo', bisel: 1 }); estrella(p, x - 1.4 * e, Y - 5.6 * e, 3 * e, G); p.l(x - 10 * e, Y - .2 * e, x + 9 * e, Y - .2 * e, G[4], .9 * e); }
  if (s === 'copa') { P([[-8.4, -14], [8.4, -14], [7.8, 0], [-7.8, 0]], T, { m: 'brillo', bisel: 2 }); P([[-8, -4.4], [8, -4.4], [7.8, -1], [-7.8, -1]], col, { bisel: .8 }); P([[-13, -.8], [13, -.8], [11.4, 2.4], [-11.4, 2.4]], T, { m: 'brillo', bisel: 1.2 }); }
  if (s === 'chef') { for (const [a, d, r] of [[-5.6, -9, 5.4], [0, -11.4, 6.4], [6, -9, 5.4]]) p.e(x + a * e, Y + d * e, r * e, r * .92 * e, BLANCO); P([[-8.6, -7], [8.6, -7], [8, 1], [-8, 1]], BLANCO, { bisel: 1.6 }); for (const d of [-4, 0, 4]) p.l(x + d * e, Y - 5.4 * e, x + d * e, Y - .6 * e, BLANCO[2]); P([[-8.6, -.8], [8.6, -.8], [8.4, 1.8], [-8.4, 1.8]], col, { bisel: .8 }); }
  if (s === 'corona') { P([[-10, 2], [-11.4, -9], [-6.6, -4.4], [-4, -11.4], [0, -5.4], [4, -11.4], [6.6, -4.4], [11.4, -9], [10, 2]], G, { m: 'metal', bisel: 1.6 }); for (const [a, k] of [[-6, '#3fd0ff'], [0, '#ff4f6d'], [6, '#3fd0ff']] as const) p.e(x + a * e, Y - 1 * e, 1.7 * e, 2 * e, R(k), { m: 'brillo' }); for (const [a, d] of [[-11.4, -9], [-4, -11.4], [4, -11.4], [11.4, -9]]) p.e(x + a * e, Y + d * e, 1.3 * e, 1.3 * e, BLANCO, { m: 'brillo' }); }
  if (s === 'birrete') { for (const k of [1, -1]) for (const d of [0, 4.6, 9.2]) p.e(x + k * 10 * e, Y + (1 + d) * e, 3.6 * e, 3 * e, BLANCO); for (const [a, d] of [[-7, -1], [-2.4, -3], [2.4, -3], [7, -1]]) p.e(x + a * e, Y + d * e, 4 * e, 3.4 * e, BLANCO); }
  if (s === 'monoculo') { const X = x + 3.8 * e0, O = y - 1.4 * e0; for (let a = 0; a < 44; a++) p.raya(Math.round(X + Math.cos(a / 44 * 6.28) * 4.4 * e0), Math.round(O + Math.sin(a / 44 * 6.28) * 4.4 * e0), G[a > 20 && a < 36 ? 5 : 3]); p.l(X + 3.6 * e0, O + 3.4 * e0, X + 5.6 * e0, O + 12 * e0, G[3]); }
}
