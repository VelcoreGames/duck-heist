// Los marcos de la interfaz, dibujados punto por punto: la hoja con orilla de pan, los botones y los mantelitos. Se ponen como variables de CSS al abrir.
import { hex, Lienzo, mezcla, R, TINTA, type Color, type Rampa } from '../pinta/lienzo.ts';
import { aLamina } from '../pinta/laminas.ts';
import { fijo } from '../motor/azar.ts';

const url = (l: Lienzo) => `url(${aLamina(l).toDataURL()})`;
/** Rectángulo con esquinas de píxel: `c` dice cuánto se muerde cada renglón de la esquina. */
function caja(f: Lienzo, x: number, y: number, w: number, h: number, c: number[], pon: (x: number, y: number) => Color) { for (let b = 0; b < h; b++) { const k = Math.min(b, h - 1 - b), m = c[k] ?? 0; for (let a = m; a < w - m; a++) f.p(x + a, y + b, pon(x + a, y + b)); } }

/** Un botón: orilla oscura, luz arriba, cuerpo y canto grueso abajo. Picado, se hunde. 16 × 16, corte de 5. */
function boton(K: Rampa, hundido = false) {
  const f = new Lienzo(16, 16), y0 = hundido ? 2 : 0, canto = hundido ? 1 : 3; caja(f, 0, y0, 16, 16 - y0, [2, 1], () => TINTA);
  caja(f, 1, y0 + 1, 14, 14 - y0, [1], (_x, y) => y >= 15 - canto ? K[1] : y === y0 + 1 ? K[hundido ? 2 : 4] : K[3]); f.caja(1, y0 + 2, 1, 13 - canto - y0, K[hundido ? 2 : 4]).caja(14, y0 + 2, 1, 13 - canto - y0, K[2]).caja(2, 14 - canto, 12, 1, K[2]); return f;
}
/** La hoja: pergamino en un marco de madera con esquineros de fierro. 32 × 32, corte de 9. */
function hoja(papel: Color, sombra: Color) {
  const f = new Lienzo(32, 32), W = R.madera, H = R.hierro; caja(f, 0, 0, 32, 32, [2, 1], () => TINTA);
  caja(f, 1, 1, 30, 30, [1], (x, y) => { const d = Math.min(x, y, 31 - x, 31 - y), luz = x + y < 31, k = Math.min(y, 31 - y) < Math.min(x, 31 - x) ? x : y, veta = fijo(k >> 2, d, 5) > .72 ? 1 : 0; return d < 2 ? W[luz ? 4 : 2] : d < 5 ? W[(luz ? 3 : 2) - veta] : d < 6 ? W[luz ? 1 : 3] : TINTA; });
  for (const [x, y, s, t] of [[1, 1, 1, 1], [30, 1, -1, 1], [1, 30, 1, -1], [30, 30, -1, -1]]) { for (let k = 0; k < 7; k++) for (let q = 0; q < 4; q++) { if (!k && !q) continue; f.p(x + k * s, y + q * t, H[q === 3 || k === 6 ? 0 : q === 0 && t > 0 ? 3 : 1]).p(x + q * s, y + k * t, H[q === 3 || k === 6 ? 0 : q === 0 && s > 0 ? 3 : 1]); } f.p(x + 2 * s, y + 2 * t, H[4]).p(x + 5 * s, y + t, H[3]).p(x + s, y + 5 * t, H[3]); }
  caja(f, 7, 7, 18, 18, [], (x, y) => y === 7 || x === 7 ? sombra : papel); return f;
}
/** La misma hoja para el celular acostado, donde cada renglón cuenta: un solo listón de madera y remaches en las esquinas. 20 × 20, corte de 5. */
function hojita(papel: Color, sombra: Color) {
  const f = new Lienzo(20, 20), W = R.madera, H = R.hierro; caja(f, 0, 0, 20, 20, [2, 1], () => TINTA); caja(f, 1, 1, 18, 18, [1], (x, y) => { const d = Math.min(x, y, 19 - x, 19 - y); return d < 2 ? W[x + y < 19 ? 4 : 2] : d < 3 ? W[x + y < 19 ? 2 : 3] : TINTA; });
  for (const [x, y] of [[1, 1], [16, 1], [1, 16], [16, 16]]) { f.caja(x, y, 3, 3, H[1]); f.p(x + 1, y + 1, H[4]).p(x + 1, y, H[3]).p(x, y + 1, H[3]); } f.p(1, 1, H[0]).p(18, 1, H[0]).p(1, 18, H[0]).p(18, 18, H[0]); caja(f, 4, 4, 12, 12, [], (x, y) => y === 4 || x === 4 ? sombra : papel); return f;
}
/** Placa oscura de lo que va encima del mundo. 12 × 12, corte de 4. */
function placa(c: Color, orilla: Color) { const f = new Lienzo(12, 12); caja(f, 0, 0, 12, 12, [2, 1], () => orilla); caja(f, 1, 1, 10, 10, [1], (_x, y) => y === 1 ? mezcla(c, hex('#ffffff'), .14) : c); return f; }
/** Hueco hundido: celdas, barras y campos para escribir. */
function hueco(fondo: Color, oscuro: Color, claro: Color) { const f = new Lienzo(12, 12); caja(f, 0, 0, 12, 12, [1], (x, y) => y < 1 || x < 1 ? oscuro : y > 10 || x > 10 ? claro : y === 1 || x === 1 ? mezcla(fondo, oscuro, .35) : fondo); return f; }
/** La tabla que va detrás de los títulos: duela oscura con veta. */
function duela() { const f = new Lienzo(32, 16), W = R.madera; for (let y = 0; y < 16; y++) for (let x = 0; x < 32; x++) { const k = y >> 3, u = y & 7, v = Math.sin(x * .39 + k * 4) + Math.sin(x * .2 * (k + 1) + u * 1.3); f.p(x, y, u === 7 ? W[0] : u === 0 ? W[2] : v > 1.35 ? mezcla(W[1], W[0], .5) : W[1]); } return f; }
/** Filo de abajo de la tabla: un cincho de fierro. */
function cincho() { const f = new Lienzo(8, 5); f.caja(0, 0, 8, 1, R.oro[1]).caja(0, 1, 8, 1, R.oro[3]).caja(0, 2, 8, 1, R.oro[0]).caja(0, 3, 8, 1, hex('#1c0f0a', 90)).caja(0, 4, 8, 1, hex('#1c0f0a', 40)); return f; }

export function ponMarcos() {
  const s = document.documentElement.style, v = (k: string, l: Lienzo) => s.setProperty(`--m-${k}`, url(l));
  for (const [k, K] of [['oro', R.oro], ['pan', ['#8f6f45', '#b3915f', '#d9c296', '#f3e6c8', '#fffaea'].map(c => hex(c)) as Rampa], ['madera', ['#1d0f0a', '#3a2117', '#553324', '#6d4430', '#94644a'].map(c => hex(c)) as Rampa], ['rojo', R.rojo], ['hoja', R.hoja], ['mar', R.verdeagua], ['noche', R.noche], ['gris', [hex('#6b5f63'), hex('#8b7f7e'), hex('#a89c95'), hex('#c2b7aa'), hex('#d6ccbd')]]] as [string, Rampa][]) { v(k, boton(K)); v(`${k}2`, boton(K, true)); }
  v('papel', hoja(hex('#e9dcbf'), hex('#c8b48c'))); v('papelito', hojita(hex('#e9dcbf'), hex('#c8b48c'))); v('placa', placa(hex('#241a15', 232), hex('#120b08', 232))); v('tarjeta', placa(hex('#f4ebd6'), hex('#b89a6c'))); v('elegida', placa(hex('#f6e7b4'), hex('#a9762a'))); v('apagada', placa(hex('#d9cba9'), hex('#b9a67c'))); v('hondo', hueco(hex('#3b271d'), hex('#150c08'), hex('#6d4a35')));
  v('hueco', hueco(hex('#d8c59c'), hex('#8f6f45'), hex('#f4ebd6'))); v('campo', hueco(hex('#f8f1df'), hex('#84623a'), hex('#d8c59c'))); v('barra', hueco(hex('#1a120e'), hex('#0b0706'), hex('#4d4037')));
  v('mantel', duela()); v('picos', cincho());
}
