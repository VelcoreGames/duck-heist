// El vagón por dentro: suelo, muros, los vagones vecinos y lo que se ve correr afuera.
// Lo quieto se pinta una vez (pintaVagon); lo que corre son tiras ya hechas que solo se mueven (pintaAfuera).
import { RoomType, TILE_DOOR, TILE_SIZE as T } from '../../game/constants';
import { MARGEN, PALETAS, type Paleta } from '../../game/sala/paletas';
import type { DatosSala } from '../../game/sala/suelo';
import { CIELOS, paisaje, paisajeEn } from './paisaje';
import { pintaAzotea } from './techo';
import { azar, disco, INK, lienzo, r, TINTA, una, type Pincel } from './pluma';

/** Orillas del vagón: grueso de los muros y separación con el de junto. */
const MURO = 8, ARRIBA = -8, ABAJO = 10, HORIZONTE = 14, FUELLE = 23, MEDIO_COMP = 80;
export const SEPARA = 26;
/** Alto del vidrio de las ventanas, dentro de los 32 puntos de la pared. */
export const VIDRIO = { y: 7, h: 15, x: 9, w: 46 };
type Caja = [x: number, y: number, w: number, h: number];

export const medidas = ({ layout, ocultas = '', tipo, techo }: DatosSala) => {
  const W = layout[0].length, H = layout.length, mx = (W - 1) / 2, my = (H - 1) / 2, hay = (d: string, v: number) => v === TILE_DOOR && !ocultas.includes(d);
  const N = hay('N', layout[0][mx]), S = hay('S', layout[H - 1][mx]), O = hay('W', layout[my][0]), E = hay('E', layout[my][W - 1]);
  return { W, H, N, S, O, E, cx: W * T / 2, cy: H * T / 2, x0: T - MURO, x1: (W - 1) * T + MURO, /** Desde el techo el horizonte baja hasta el barandal. */ y0: techo ? HORIZONTE : ARRIBA, y1: (H - 1) * T + ABAJO, ancho: W * T,
    /** Un compartimento cuelga de un vagón: no tiene ni atrás ni adelante. */ suelto: !O && !E && tipo !== RoomType.START && tipo !== RoomType.BOSS, cola: tipo === RoomType.START };
};
type Medidas = ReturnType<typeof medidas>;

/** El techo de un vagón visto desde arriba: láminas con remaches, barandal y pasarela de tablas. */
export function pintaTecho(c: Pincel, x: number, y: number, w: number, h: number, p: Paleta, o: { parado?: boolean; pasarela?: boolean; /** Dónde va la pasarela, si no es al centro. */ medio?: number } = {}) {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); r(c, x, y, w, h, p.cara);
  const ini = Math.floor(x / 54) * 54;
  if (o.parado) for (let Y = Math.floor(y / 54) * 54; Y < y + h; Y += 54) { r(c, x, Y, w, 2, p.caraS); r(c, x, Y + 2, w, 1, p.caraL); for (let X = x + 8; X < x + w; X += 16) r(c, X, Y - 4, 2, 2, p.caraL); }
  else for (let X = ini; X < x + w; X += 54) { r(c, X, y, 2, h, p.caraS); r(c, X + 2, y, 1, h, p.caraL); for (let Y = y + 8; Y < y + h; Y += 16) { r(c, X - 4, Y, 2, 2, p.caraL); r(c, X + 7, Y, 2, 2, p.caraL); } }
  if (o.pasarela !== false) {
    if (o.parado) { const X = x + w / 2 - 13; r(c, X, y, 26, h, p.caraS); r(c, X, y, 1, h, p.tapa); r(c, X + 25, y, 1, h, p.caraL); for (let Y = Math.floor(y / 12) * 12; Y < y + h; Y += 12) r(c, X + 2, Y, 22, 7, p.zocL); }
    else { const Y = (o.medio ?? y + h / 2) - 13; r(c, x, Y, w, 26, p.caraS); r(c, x, Y, w, 1, p.tapa); r(c, x, Y + 25, w, 1, p.caraL); for (let X = Math.floor(x / 12) * 12; X < x + w; X += 12) r(c, X, Y + 2, 7, 22, p.zocL); }
  }
  c.restore();
}
/** Un vagón de junto, apagado para que no llame la atención. */
function vecino(c: Pincel, [x, y, w, h]: Caja, p: Paleta, parado = false, medio?: number) {
  pintaTecho(c, x, y, w, h, p, { parado, medio }); c.globalAlpha = .52; r(c, x, y, w, h, TINTA); c.globalAlpha = 1;
  r(c, x, y, w, 2, INK); r(c, x, y + h - 2, w, 2, INK); r(c, x, y, 2, h, INK); r(c, x + w - 2, y, 2, h, INK);
  if (parado) { r(c, x + 3, y, 1, h, p.tapaL); r(c, x + w - 4, y, 1, h, p.tapaL); } else { r(c, x, y + 3, w, 1, p.tapaL); r(c, x, y + h - 4, w, 1, p.tapaL); }
}
/** El fuelle que une dos vagones, a la altura de la puerta. */
function fuelle(c: Pincel, x: number, cy: number, w: number) { r(c, x, cy - FUELLE, w, FUELLE * 2, INK); for (let i = 0; i < w; i += 4) { r(c, x + i, cy - FUELLE + 1, 3, FUELLE * 2 - 2, '#3a3450'); r(c, x + i, cy - FUELLE + 1, 1, FUELLE * 2 - 2, '#575073'); } r(c, x, cy - FUELLE + 6, w, FUELLE * 2 - 12, '#1a1526'); }

function piso(c: Pincel, m: Medidas, p: Paleta, t: number) {
  const x0 = T, x1 = (m.W - 1) * T, y0 = T, y1 = (m.H - 1) * T; c.save(); c.beginPath(); c.rect(x0, y0, x1 - x0, y1 - y0); c.clip();
  if (t < 2) for (let y = y0, j = 0; y < y1; y += 8, j++) for (let x = x0 - (j * 37) % 70; x < x1; x += 70) { // duela a lo largo, como en los trenes de verdad
    r(c, x, y, 70, 8, azar(j, x) > .45 ? p.a : p.b); r(c, x, y + 7, 70, 1, p.j); r(c, x, y, 1, 7, p.j); if (azar(j, x, 2) > .5) r(c, x + 20, y + 3, 14, 1, p.luz); if (!t && azar(j, x, 4) > .8) { r(c, x + 3, y + 3, 1, 1, p.j); r(c, x + 66, y + 3, 1, 1, p.j); }
  }
  if (t === 2) for (let y = y0, j = 0; y < y1; y += 16, j++) for (let x = x0, i = 0; x < x1; x += 16, i++) { const o = (i + j) & 1; r(c, x, y, 16, 16, o ? p.b : p.a); r(c, x, y, 16, 1, o ? '#9cc4b6' : p.luz); r(c, x, y + 15, 16, 1, p.j); }
  if (t === 3) for (let y = y0, j = 0; y < y1; y += 32, j++) for (let x = x0 - (j & 1) * 32, i = 0; x < x1; x += 64, i++) {
    r(c, x, y, 64, 32, (i + j) & 1 ? p.a : p.b); r(c, x, y, 64, 1, p.luz); r(c, x, y + 31, 64, 1, p.j); r(c, x + 63, y, 1, 32, p.j); for (const a of [4, 57]) for (const b of [4, 26]) r(c, x + a, y + b, 2, 2, p.j);
    if (azar(i, j, 6) > .72) for (let k = 0; k < 6; k++) { r(c, x + 17 + k * 5, y + 9, 3, 14, p.j); r(c, x + 17 + k * 5, y + 22, 3, 1, p.luz); } else if (azar(i, j, 7) > .6) for (let k = 0; k < 5; k++) r(c, x + 22 + k * 4, y + 12 + (k & 1) * 4, 3, 1, p.luz);
  }
  c.restore();
}
/** Alfombra, tablones o rejilla que va del centro a cada puerta, y su tapete. */
function camino(c: Pincel, m: Medidas, p: Paleta, t: number) {
  const g = 22, tira = (x: number, y: number, w: number, h: number, parado: boolean) => {
    const largo = parado ? h : w, L = (d: number, e: number, col: string) => parado ? r(c, x + d, y, e, h, col) : r(c, x, y + d, w, e, col), de = (i: number, d: number, a: number, b: number, col: string) => parado ? r(c, x + d, y + i, b, a, col) : r(c, x + i, y + d, a, b, col), n = g * 2;
    if (t === 0) { c.globalAlpha = .75; L(0, 2, p.filo); L(n - 2, 2, p.filo); c.globalAlpha = .22; L(2, n - 4, p.j); c.globalAlpha = .5; for (let i = 6; i < largo - 8; i += 26) for (let k = 0; k < 6; k++) { const q = parado ? k : 5 - k; de(i + q, n / 2 - 1 - k, 3, 1, p.filo); de(i + q, n / 2 + k, 3, 1, p.filo); } c.globalAlpha = 1; }
    if (t === 1) { L(0, n, p.viaS); L(1, 1, p.viaF); L(2, n - 4, p.via); L(5, 1, p.viaF); L(n - 6, 1, p.viaF); L(n - 2, 1, p.viaF); for (let i = 12; i < largo - 6; i += 26) for (let k = 0; k < 6; k++) { de(i - k, n / 2 - 6 + k, k * 2 + 1, 1, p.viaL); de(i - k, n / 2 + 5 - k, k * 2 + 1, 1, p.viaL); } }
    if (t === 2) { L(0, n, p.viaS); L(1, n - 2, p.via); L(3, 1, p.viaF); L(n - 4, 1, p.viaF); for (let i = 4; i < largo; i += 14) { de(i, 9, 6, 6, p.viaL); de(i + 7, n - 15, 6, 6, p.viaL); } }
    if (t === 3) { L(0, n, p.viaS); L(0, 2, p.viaF); L(n - 2, 2, p.viaF); for (let i = 0; i < largo; i += 6) { de(i, 4, 4, n - 8, p.via); de(i, 4, 1, n - 8, p.viaL); } L(n / 2 - 1, 2, p.viaS); }
  }, tapete = (x: number, y: number, w: number, h: number) => { const parado = w > h; r(c, x, y, w, h, INK); for (let i = 1; i < (parado ? w : h) - 1; i++) if ((i >> 2) & 1) { if (parado) r(c, x + i, y + 1, 1, h - 2, p.filo); else r(c, x + 1, y + i, w - 2, 1, p.filo); } };
  const { cx, cy } = m, yS = (m.H - 1) * T, xE = (m.W - 1) * T;
  if (m.N) tira(cx - g, T, g * 2, cy - T, true); if (m.S) tira(cx - g, cy, g * 2, yS - cy, true);
  if (m.O) tira(T, cy - g, cx - T + (m.E ? 0 : g), g * 2, false); if (m.E) tira(cx - (m.O ? 0 : g), cy - g, xE - cx + (m.O ? 0 : g), g * 2, false);
  if (m.N) tapete(cx - g, T + 4, g * 2, 9); if (m.S) tapete(cx - g, yS - 13, g * 2, 9); if (m.O) tapete(T + 4, cy - g, 9, g * 2); if (m.E) tapete(xE - 13, cy - g, 9, g * 2);
}
function pared(c: Pincel, m: Medidas, p: Paleta, t: number) {
  const x1 = (m.W - 1) * T, w = x1 - T; r(c, T, ARRIBA, w, 6 - ARRIBA, p.tapa); r(c, T, 3, w, 1, p.tapaL); r(c, T, 4, w, 1, INK); r(c, T, 5, w, 20, p.cara); r(c, T, 5, w, 1, p.caraL);
  if (t === 0) for (let x = T; x < x1; x += 8) { r(c, x, 6, 1, 18, p.caraS); r(c, x + 1, 6, 1, 18, p.caraL); }
  if (t === 1) for (let x = T; x < x1; x += 16) { r(c, x, 6, 1, 18, p.caraS); for (let y = 9; y < 23; y += 6) { r(c, x + 8, y, 1, 3, p.caraL); r(c, x + 7, y + 1, 3, 1, p.caraL); } } // tapiz con florecitas
  if (t === 2) for (let x = T; x < x1; x += 16) { r(c, x, 6, 1, 18, p.caraS); r(c, x + 3, 8, 10, 1, p.caraL); r(c, x + 3, 21, 10, 1, p.caraS); }
  if (t === 3) for (let x = T; x < x1; x += 32) { r(c, x, 5, 1, 20, p.caraS); r(c, x + 1, 5, 1, 20, p.caraL); for (const y of [8, 20]) for (const d of [4, 27]) { r(c, x + d, y, 2, 2, p.caraL); r(c, x + d + 1, y + 1, 1, 1, p.caraS); } }
  r(c, T, 24, w, 1, p.filo); r(c, T, 25, w, 5, p.zoc); for (let x = T + 3; x < x1; x += 16) r(c, x, 26, 10, 2, p.zocL); r(c, T, 30, w, 2, TINTA);
}
/** Todo lo quieto del vagón, con sus vecinos hasta MARGEN puntos alrededor. */
export function pintaVagon(c: Pincel, sala: DatosSala, especial: () => void) {
  const m = medidas(sala), t = sala.piso - 6, p = PALETAS[sala.piso], fin = m.ancho + MARGEN, alto = m.H * T + MARGEN;
  r(c, -MARGEN, -MARGEN, fin + MARGEN, alto + MARGEN, '#231c2e');
  if (!m.suelto) {
    if (!m.cola) vecino(c, [-MARGEN, m.y0, m.x0 - SEPARA + MARGEN, m.y1 - m.y0], p, false, sala.techo ? m.cy : undefined); vecino(c, [m.x1 + SEPARA, m.y0, fin - m.x1 - SEPARA, m.y1 - m.y0], p, false, sala.techo ? m.cy : undefined);
    if (m.N) vecino(c, [m.cx - MEDIO_COMP, -MARGEN, MEDIO_COMP * 2, MARGEN + m.y0], p, true); if (m.S) vecino(c, [m.cx - MEDIO_COMP, m.y1, MEDIO_COMP * 2, alto - m.y1], p, true);
  } else { if (m.N) vecino(c, [-MARGEN, -MARGEN, fin + MARGEN, MARGEN + m.y0], p); if (m.S) vecino(c, [-MARGEN, m.y1, fin + MARGEN, alto - m.y1], p); }
  if (sala.techo) { pintaAzotea(c, sala); return; }
  // Muros vistos desde arriba, con las esquinas del vagón.
  r(c, m.x0, m.y0, m.x1 - m.x0, m.y1 - m.y0, INK); r(c, m.x0 + 1, m.y0 + 1, m.x1 - m.x0 - 2, m.y1 - m.y0 - 2, p.tapaL); r(c, m.x0 + 2, m.y0 + 2, m.x1 - m.x0 - 4, m.y1 - m.y0 - 4, p.tapa);
  for (const [x, y] of [[m.x0, m.y0], [m.x1 - 5, m.y0], [m.x0, m.y1 - 5], [m.x1 - 5, m.y1 - 5]]) { r(c, x, y, 5, 5, INK); r(c, x + 1, y + 1, 3, 3, p.filo); }
  r(c, T - 1, T, 1, (m.H - 2) * T, INK); r(c, (m.W - 1) * T, T, 1, (m.H - 2) * T, INK); r(c, T - 1, (m.H - 1) * T, (m.W - 2) * T + 2, 1, INK);
  if (m.O) fuelle(c, m.x0 - SEPARA, m.cy, SEPARA + MURO); if (m.E) fuelle(c, m.x1 - MURO, m.cy, SEPARA + MURO);
  piso(c, m, p, t); camino(c, m, p, t); especial(); pared(c, m, p, t);
  // El balcón del último vagón: barandal y farol rojo.
  if (m.cola) { r(c, m.x0 - 15, m.y0 + 20, 16, m.y1 - m.y0 - 40, INK); r(c, m.x0 - 14, m.y0 + 21, 14, m.y1 - m.y0 - 42, '#5f3d30'); for (let y = m.y0 + 24; y < m.y1 - 24; y += 9) r(c, m.x0 - 13, y, 12, 6, '#7b5241'); r(c, m.x0 - 16, m.y0 + 19, 3, m.y1 - m.y0 - 38, INK); r(c, m.x0 - 15, m.y0 + 20, 1, m.y1 - m.y0 - 40, '#f0c052'); for (const y of [m.y0 + 26, m.y1 - 34]) { r(c, m.x0 - 20, y, 8, 8, INK); r(c, m.x0 - 19, y + 1, 6, 6, '#ff5a5f'); r(c, m.x0 - 18, y + 2, 2, 2, '#ffd0c8'); } }
}

/** Lo que corre a los lados del tren, visto desde arriba. `d` es la distancia al vagón. */
const afuera = (t: number, arriba: boolean) => una(`afuera${t}|${arriba}`, () => {
  const A = 512, L = MARGEN + 24, c = lienzo(A, L, true), Y = (d: number, h: number) => arriba ? L - d - h : d, q = (x: number, d: number, w: number, h: number, col: string) => { r(c, x, Y(d, h), w, h, col); if (x + w > A) r(c, x - A, Y(d, h), w, h, col); };
  q(0, 0, A, L, '#2a2233'); for (let i = 0; i < 620; i++) q(azar(i, 21) * A, azar(i, 22) * 52, 3 + azar(i, 23) * 9, 1, ['#3b3046', '#4a3c50', '#201a29', '#5d4c52'][i % 4]);
  for (let x = 0; x < A; x += 32) { q(x, 0, 14, 7, '#4b3029'); q(x, arriba ? 6 : 0, 14, 1, '#6b473a'); }
  q(0, 0, A, 3, '#17111f');
  const [campo, raya, brillo] = [['#241d33', '#30283f', '#3e3350'], ['#5b4626', '#6d5530', '#836839'], ['#14294a', '#21466f', '#4a93b5'], ['#33284a', '#40335a', '#574470']][t];
  q(0, 46, A, L, campo); for (let i = 0; i < 90; i++) q(azar(i, 31, t) * A, 44 + azar(i, 32) * 5, 8 + azar(i, 33) * 14, 4, campo);
  if (t === 0) for (let i = 0; i < 260; i++) q(azar(i, 41) * A, 50 + azar(i, 42) * (L - 50), 5 + azar(i, 43) * 16, 1, i % 3 ? raya : brillo);
  if (t === 0) for (let x = 40; x < A; x += 128) { q(x, 58, 3, 12, '#130c20'); q(x - 1, 56, 5, 4, '#ffc23a'); for (let k = 0; k < 4; k++) { c.globalAlpha = .07; q(x - 10 - k * 4, 52 - k * 2, 22 + k * 8, 16 + k * 5, '#ffc23a'); } c.globalAlpha = 1; }
  if (t === 1) for (let d = 50; d < L; d += 6) for (let x = 0; x < A; x += 4) { const n = azar(x, d, 51); if (n > .25) q(x, d + n * 3, 3, 2, n > .8 ? '#a3823f' : n > .5 ? brillo : raya); }
  if (t === 2) { for (let i = 0; i < 420; i++) q(azar(i, 61) * A, 56 + azar(i, 62) * (L - 56), 8 + azar(i, 63) * 22, 1 + (i % 3 ? 0 : 1), i % 4 ? raya : brillo); q(0, 44, A, 9, '#0b0c20'); q(0, 45, A, 1, '#33406e'); for (let x = 0; x < A; x += 64) { q(x, 40, 6, 17, '#0b0c20'); q(x + 1, 41, 1, 15, '#33406e'); q(x + 2, 47, 2, 2, '#7f8fc0'); } }
  if (t === 3) { for (let i = 0; i < 90; i++) { const x = azar(i, 71) * A, d = 54 + azar(i, 72) * (L - 60), n = 6 + azar(i, 73) * 14; q(x, d, n, 4, raya); q(x + 1, d, n - 3, 1, brillo); } for (let i = 0; i < 26; i++) { const x = azar(i, 74) * (A - 30) + 14, d = 66 + azar(i, 75) * (L - 90), R = 6 + azar(i, 76) * 5; disco(c, x + 2, Y(d, 0) + 3, R, '#1b1230'); disco(c, x, Y(d, 0), R, '#2a1840'); disco(c, x - 1, Y(d, 0) - 1, R * .6, '#3d2756'); } }
  return c.canvas;
});
/** La vía que queda atrás del último vagón y entre uno y otro. */
const riel = () => una('riel', () => { const c = lienzo(256, 352, true); r(c, 0, 0, 256, 352, '#2a2233'); for (let i = 0; i < 700; i++) r(c, azar(i, 81) * 256, azar(i, 82) * 352, 3 + azar(i, 83) * 9, 1, ['#3b3046', '#4a3c50', '#201a29', '#5d4c52'][i % 4]);
  for (let x = 0; x < 256; x += 32) { r(c, x, 40, 14, 262, '#4b3029'); r(c, x, 40, 1, 262, '#6b473a'); r(c, x + 13, 40, 1, 262, '#2f1d1c'); } for (const y of [88, 246]) { r(c, 0, y, 256, 8, INK); r(c, 0, y + 1, 256, 4, '#8388b0'); r(c, 0, y + 2, 256, 1, '#dfe4f2'); } return c.canvas; });
/** Los huecos por donde se ve el suelo de afuera. */
export function huecos(sala: DatosSala): { arriba: Caja[]; abajo: Caja[]; lados: Caja[] } {
  const m = medidas(sala), fin = m.ancho + MARGEN, alto = m.H * T + MARGEN, banda = (hay: boolean, y: number, h: number): Caja[] => !hay ? [[-MARGEN, y, fin + MARGEN, h]] : m.suelto ? [] : [[-MARGEN, y, m.cx - MEDIO_COMP + MARGEN, h], [m.cx + MEDIO_COMP, y, fin - m.cx - MEDIO_COMP, h]];
  const h = m.y1 - m.y0, col = (x: number, w: number, une: boolean): Caja[] => une ? [[x, m.y0, w, m.cy - FUELLE - m.y0], [x, m.cy + FUELLE, w, m.y1 - m.cy - FUELLE]] : [[x, m.y0, w, h]];
  const lados = m.suelto ? [...col(-MARGEN, m.x0 + MARGEN, false), ...col(m.x1, fin - m.x1, false)] : [...(m.cola ? col(-MARGEN, m.x0 - 20 + MARGEN, false) : col(m.x0 - SEPARA, SEPARA, m.O)), ...col(m.x1, SEPARA, m.E)];
  return { arriba: banda(m.N, -MARGEN, MARGEN + m.y0), abajo: banda(m.S, m.y1, alto - m.y1), lados };
}
/** Copia de una tira que se repite, solo en ese hueco. `sy` es desde dónde se toma. */
function tira(c: Pincel, img: HTMLCanvasElement, [x, y, w, h]: Caja, sy: number, off: number) {
  for (let X = x; X < x + w;) { const sx = (((X + off) % img.width) + img.width) % img.width, n = Math.min(img.width - sx, x + w - X); c.drawImage(img, sx, sy, n, h, X, y, n, h); X += n; }
}
/** Lo que se mueve: el suelo de afuera y el paisaje de las ventanas. `off` son los puntos que ya corrió el tren. */
export function pintaAfuera(c: Pincel, sala: DatosSala, ventanas: number[], off: number, negro = 0) {
  const t = sala.piso - 6, q = huecos(sala), L = MARGEN + 24, o = Math.round(off * 4);
  const [a, b] = [afuera(t, true), afuera(t, false)];
  // Desde el techo se ve el horizonte: arriba va el paisaje completo y no la orilla de la vía.
  if (sala.techo) { const w = sala.layout[0].length * T + 2 * MARGEN, alto = 96; c.save(); c.beginPath(); for (const k of q.arriba) c.rect(...k); c.clip(); r(c, -MARGEN, -MARGEN, w, MARGEN, CIELOS[t][0]); paisaje(c, -MARGEN, HORIZONTE - alto, w, alto, t, off * 3); c.restore(); } else for (const k of q.arriba) tira(c, a, k, L - k[3], o);
  for (const k of q.abajo) tira(c, b, k, 0, o); for (const k of q.lados) tira(c, riel(), k, k[1] - ARRIBA, o);
  if (negro > 0) { c.globalAlpha = negro; for (const k of [...q.arriba, ...q.abajo, ...q.lados]) r(c, ...k, '#07050f'); c.globalAlpha = 1; }
  if (!ventanas.length) return;
  const W = sala.layout[0].length * T; if (negro < 1) paisajeEn(c, ventanas.map(x => x + VIDRIO.x), VIDRIO.w, VIDRIO.y, VIDRIO.h, -5, W, 30, t, off * 3); if (negro <= 0) return;
  c.save(); c.beginPath(); for (const x of ventanas) c.rect(x + VIDRIO.x, VIDRIO.y, VIDRIO.w, VIDRIO.h); c.clip(); c.globalAlpha = negro; r(c, 0, 0, W, 30, '#07050f'); for (let x = -((off * 5) % 150); x < W; x += 150) r(c, x, 12, 26, 3, '#ffb84a'); c.restore();
}
/** Color de la luz que entra por la ventana. */
export const LUZ_VENTANA = CIELOS.map(f => f[5]);
