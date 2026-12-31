// Lo que pasa por la ventana: ciudad de noche, trigales, puente sobre el agua y sierra al amanecer, uno por tramo.
// Son tiras ya pintadas que solo se mueven: cuestan dos o tres copias por cuadro.
import { azar, disco, INK, lienzo, r, una, type Pincel } from './pluma';

export const CIELOS = [['#2a1a4a', '#43245f', '#6a2f6b', '#9a4462', '#cc6658', '#eb965c'], ['#12123a', '#19194c', '#242660', '#323678', '#454a90', '#5f64a8'], ['#0c1030', '#111a44', '#182a5c', '#224074', '#2d598a', '#3a759c'], ['#2b2350', '#4d3169', '#7d4478', '#b86078', '#ec8e72', '#ffcf8a']];
const ANCHO = 640;
export const tira = (tipo: number, h: number) => una(`tira${tipo}|${h}`, () => {
  const k = h / 130, lejos = lienzo(ANCHO, h), cerca = lienzo(ANCHO, h);
  if (tipo === 0) {
    for (const [c, col, luz, m, s] of [[lejos, '#42204f', '#d98a4e', .62, 1], [cerca, '#241236', '#ffc23a', .4, 2]] as const) for (let x = 0, i = 0; x < ANCHO; i++) {
      const w = Math.round((14 + azar(i, s) * 22) * Math.max(.6, k)), H = Math.round(h * m * (.45 + azar(i, s, 1) * .55)); r(c, x, h - H, Math.min(w, ANCHO - x), H, col); if (azar(i, s, 2) > .7) r(c, x + w / 2, h - H - 6 * k, 1, 6 * k, col);
      for (let y = h - H + 4; y < h - 3; y += 6) for (let a = x + 3; a < x + w - 3; a += 5) if (azar(a, y, s) > .62) r(c, a, y, 2, 3, luz); x += w + (s === 2 ? Math.round(azar(i, 9) * 16) : 0); }
  }
  if (tipo === 1) {
    for (let x = 0; x < ANCHO; x++) { const a = x / ANCHO * Math.PI * 2, H = h * (.34 + .08 * Math.sin(a * 2) + .05 * Math.sin(a * 5 + 1)); r(lejos, x, h - H, 1, H, '#2b2a5e'); r(lejos, x, h - H, 1, 1, '#54559a');
      const J = h * (.2 + .04 * Math.sin(a * 3 + 2)); r(cerca, x, h - J, 1, J, x % 4 < 2 ? '#8d6a34' : '#7a5a2c'); r(cerca, x, h - J - 2 - azar(x) * 3, 1, 4, '#d9a748'); if (x % 3 === 0) r(cerca, x, h - J + 5 + azar(x, 3) * J, 1, 3, '#b98a3c'); }
    const mx = 210, my = h * .62; r(lejos, mx - 5 * k, my - 26 * k, 10 * k, 40 * k, '#1c1b44'); r(lejos, mx - 7 * k, my - 30 * k, 14 * k, 5 * k, '#1c1b44'); for (let i = -20; i <= 20; i++) { r(lejos, mx + i * k, my - 26 * k + i * k * .7, 2, 2, '#1c1b44'); r(lejos, mx - i * k * .7, my - 26 * k + i * k, 2, 2, '#1c1b44'); } r(lejos, mx - 1, my - 14 * k, 3, 4, '#ffc23a');
  }
  if (tipo === 2) {
    const m = h * .4; r(lejos, 0, h - m, ANCHO, m, '#173f63'); r(lejos, 0, h - m, ANCHO, 1, '#5fa6c4'); for (let i = 0; i < 150; i++) r(lejos, azar(i) * ANCHO, h - m + 3 + azar(i, 1) * m, 4 + azar(i, 2) * 12, 1, azar(i, 3) > .5 ? '#2f6d92' : '#1f5379');
    for (let y = h - m + 2; y < h; y += 3) r(lejos, 316 - azar(y) * 12, y, 10 + azar(y, 1) * 20, 1, '#cfe6e4'); // la luna en el agua
    for (let x = 0; x < ANCHO; x += 80) { r(cerca, x, h * .2, 5, h, '#0b0c20'); for (let i = 0; i < 80; i++) { const y = h * .24 + (h * .62) * i / 80; r(cerca, x + i, y, 2, 3, '#0b0c20'); r(cerca, x + 79 - i, y, 2, 3, '#0b0c20'); } } r(cerca, 0, h * .18, ANCHO, 5 * Math.max(.6, k), '#0b0c20'); r(cerca, 0, h * .18, ANCHO, 1, '#33406e'); r(cerca, 0, h * .84, ANCHO, h, '#0b0c20');
  }
  if (tipo === 3) {
    for (let i = 0; i < 9; i++) { const cx = i * ANCHO / 9 + 30, H = h * (.42 + azar(i, 5) * .3), B = H * 1.15; for (let y = 0; y < H; y++) { const w = B * y / H, q = Math.round(azar(y >> 2, i) * 3); for (const d of [0, -ANCHO, ANCHO]) { r(lejos, cx - w + d, h - H + y, w * 2, 1, '#6b3f6c'); r(lejos, cx + d + q, h - H + y, w - q, 1, '#54305c'); if (y < H * .26 + q) r(lejos, cx - w + d, h - H + y, w * 1.2, 1, '#ffd9c4'); } } }
    for (let i = 0; i < 46; i++) { const x = azar(i, 7) * ANCHO, H = (18 + azar(i, 8) * 22) * Math.max(.6, k), y0 = h - H; for (let y = 0; y < H; y++) r(cerca, x - (y % 7) * .7 - y * .14, y0 + y, (y % 7) * 1.4 + y * .28 + 1, 1, '#2a1840'); } r(cerca, 0, h - 5 * k, ANCHO, 5 * k, '#2a1840');
  }
  return [lejos.canvas, cerca.canvas];
});
export const cielo = (tipo: number, w: number, h: number) => una(`cielo${tipo}|${w}|${h}`, () => {
  const c = lienzo(w, h, true), f = CIELOS[tipo], p = h / 6; f.forEach((col, i) => { r(c, 0, i * p, w, p + 1, col); if (i) for (let x = 0; x < w; x += 2) r(c, x + i % 2, i * p - 1, 1, 1, col); });
  for (let i = 0; i < w / 6; i++) r(c, azar(i, 1, tipo) * w, azar(i, 2, tipo) * h * .55, 1, 1, i % 3 ? '#fff3d866' : '#fff3d8');
  return c.canvas;
});
/** Una tira que se repite y se mueve. */
export const corre = (c: Pincel, img: HTMLCanvasElement, x: number, y: number, w: number, off: number) => { let o = ((Math.round(off) % img.width) + img.width) % img.width; for (let X = -o; X < w; X += img.width) c.drawImage(img, x + X, y); };
/** El paisaje de un tramo en ese hueco. `off` son los puntos que ya corrió el tren. */
export function paisaje(c: Pincel, x: number, y: number, w: number, h: number, tipo: number, off: number, luna = true) {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.drawImage(cielo(tipo, w, h), x, y);
  if (luna && h > 60) { const R = Math.min(16, h * .075), lx = x + w * .84, ly = y + h * (tipo === 2 ? .3 : .2); disco(c, lx, ly, R, tipo === 3 ? '#ffe9b0' : '#fff3d8'); if (tipo !== 3) disco(c, lx + R * .5, ly - R * .25, R * .85, CIELOS[tipo][1]); }
  const [a, b] = tira(tipo, h); corre(c, a, x, y, w, off * .12); corre(c, b, x, y, w, off * .4); c.restore();
}
/** El mismo paisaje, pero solo en unos huecos de ancho `ancho` a partir de cada `xs`: se copia nada más lo que se ve. Mide `w` por `h` y empieza en (0, y); los huecos van de `y0`, con alto `alto`. */
export function paisajeEn(c: Pincel, xs: number[], ancho: number, y0: number, alto: number, y: number, w: number, h: number, tipo: number, off: number) {
  const [a, b] = tira(tipo, h), sy = y0 - y, ce = cielo(tipo, w, h);
  for (const x of xs) { c.drawImage(ce, x, sy, ancho, alto, x, y0, ancho, alto);
    for (const [img, o] of [[a, off * .12], [b, off * .4]] as const) for (let X = 0; X < ancho;) { const sx = (((x + X + Math.round(o)) % ANCHO) + ANCHO) % ANCHO, n = Math.min(ANCHO - sx, ancho - X); c.drawImage(img, sx, sy, n, alto, x + X, y0, n, alto); X += n; } }
}
/** Lo que se ve pasar junto a las ruedas. */
export const vias = () => una('vias', () => { const c = lienzo(256, 30); r(c, 0, 0, 256, 30, '#2a2233'); for (let i = 0; i < 260; i++) r(c, azar(i, 21) * 256, azar(i, 22) * 30, 3 + azar(i, 23) * 9, 1, ['#3b3046', '#4a3c50', '#201a29', '#5d4c52'][i % 4]); for (let x = 0; x < 256; x += 32) { r(c, x, 0, 14, 7, '#4b3029'); r(c, x, 0, 14, 1, '#6b473a'); } return c.canvas; });
export function rieles(c: Pincel, W: number, y: number, off: number) { r(c, 0, y, W, 60, '#231a30'); for (let x = -((Math.round(off) % 14) + 14) % 14; x < W; x += 14) { r(c, x, y + 3, 9, 3, '#5d3c30'); r(c, x, y + 3, 9, 1, '#83584a'); } r(c, 0, y, W, 3, INK); r(c, 0, y, W, 1, '#c8cbe6'); const f = una('lastre', () => { const q = lienzo(256, 40); for (let i = 0; i < 300; i++) r(q, azar(i, 31) * 256, azar(i, 32) * 40, 2 + azar(i, 33) * 5, 1, ['#3a2d48', '#4a3a55', '#2e2340'][i % 3]); return q.canvas; }); corre(c, f, 0, y + 7, W, off * 1.15); }
export const postes = (c: Pincel, W: number, y: number, off: number, h: number) => { const q = 190; for (let x = -((off % q) + q) % q; x < W + 60; x += q) { r(c, x, y - h, 4, h, '#130c20'); r(c, x - 9, y - h + 5, 22, 3, '#130c20'); r(c, x - 9, y - h + 2, 2, 4, '#130c20'); r(c, x + 11, y - h + 2, 2, 4, '#130c20'); } c.globalAlpha = .7; for (let x = 0; x < W; x += 3) { const u = (((x + off) % q) + q) % q / q, d = 4 * 9 * u * (1 - u); r(c, x, y - h + 3 + d, 3, 1, '#130c20'); } c.globalAlpha = 1; };
