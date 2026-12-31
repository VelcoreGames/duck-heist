// Los dibujos de la Rosca: el aro de masa con azúcar y ate, sus rebanadas y el azúcar que sube del mueble donde se esconden.
import { azar, disco, INK, lienzo, r, type Pincel } from '../tren/pinta/pluma';
import type { RoomContent } from '../game/types';
import { CAE } from './rosca';

const guardados = new Map<string, unknown>(), una = <X,>(k: string, f: () => X): X => { if (!guardados.has(k)) guardados.set(k, f()); return guardados.get(k) as X; };
/** Orilla oscura alrededor de lo ya pintado. */
export function orilla(c: Pincel) {
  const { width: w, height: h } = c.canvas, im = c.getImageData(0, 0, w, h), d = im.data, lleno = new Uint8Array(w * h), t = [1, 3, 5].map(i => parseInt(INK.slice(i, i + 2), 16));
  for (let i = 0; i < w * h; i++) lleno[i] = d[i * 4 + 3] ? 1 : 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (lleno[i] || !(x && lleno[i - 1] || x < w - 1 && lleno[i + 1] || y && lleno[i - w] || y < h - 1 && lleno[i + w])) continue; d.set([...t, 255], i * 4); }
  c.putImageData(im, 0, 0); return c;
}

const MASA = ['#ffd58a', '#eda551', '#c9762f', '#8f4b20'], MIGA = ['#fff2cf', '#f6dba4', '#dbb374'], VUELTA = Math.PI * 2, ACHATA = .58;
/** Las tiras de encima: azúcar, ate rojo, verde y amarillo. */
const TIRAS = [['#fffaf0', '#fdeedd', '#e4c9ac', '#b89a7c'], ['#ff8c97', '#e8455a', '#b42f4d', '#7d1f38'], ['#a9e08a', '#5fae52', '#3d7f3c', '#2a5a2c'], ['#fff0a3', '#ffc23a', '#d98a24', '#96601c']], ORDEN = [0, 1, 0, 2, 0, 1, 0, 3, 0, 1, 0, 2];
interface Pieza { img: HTMLCanvasElement; cx: number; cy: number }
/** El aro en perspectiva, de `n` rebanadas. `faltan` lleva un bit por cada una que ya no está. */
export const rosca = (R: number, n: number, faltan = 0): Pieza => una(`r${R}|${n}|${faltan}`, () => {
  const rm = R * .655, g = R * .345, w = R * 2 + 6, h = Math.ceil(R * ACHATA * 2 + g * 1.5) + 6, cx = R + 3, cy = Math.ceil(R * ACHATA + g * 1.2) + 3, c = lienzo(w, h), z = new Float32Array(w * h).fill(-1e9), hay = (i: number) => !(faltan >> ((i + n) % n) & 1), A0 = VUELTA / 4 - VUELTA / n / 2;
  const pon = (rad: number, th: number, alto: number, prof: number, col: string) => { const X = Math.floor(cx + rad * Math.cos(th)), Y = Math.floor(cy + rad * Math.sin(th) * ACHATA - alto), i = Y * w + X; if (X < 0 || Y < 0 || X >= w || Y >= h || prof <= z[i]) return; z[i] = prof; r(c, X, Y, 1, 1, col); };
  for (let th = 0; th < VUELTA; th += .42 / R) {
    const a = ((th - A0) % VUELTA + VUELTA) % VUELTA, i = Math.floor(a / VUELTA * n); if (!hay(i)) continue; const u = a / VUELTA * n - i, tira = Math.abs(u - .5) < .17, tipo = ORDEN[i % (n === 12 ? 12 : 8)];
    for (let f = -.12 * Math.PI; f < 1.12 * Math.PI; f += .5 / g) {
      const nz = Math.sin(f), luz = Math.cos(f) * Math.cos(th) * -.42 + Math.cos(f) * Math.sin(th) * .12 + nz * .86, q = luz > .8 ? 0 : luz > .42 ? 1 : luz > .02 ? 2 : 3;
      let col = (tira && nz > -.05 ? TIRAS[tipo] : MASA)[q]; if (!tira && nz > .45 && azar(Math.round(th * R * .5), Math.round(f * 5), n) > .86) col = '#fff6e2'; if ((u < .035 || u > .965) && R > 20) col = MASA[Math.min(3, q + 1)];
      const rad = rm + g * Math.cos(f); pon(rad, th, g * .95 * nz, rad * Math.sin(th) * .8 + g * nz * .6, col);
    }
  }
  // La miga, donde ya falta la de al lado.
  for (let i = 0; i < n; i++) if (hay(i)) for (const [lado, dir] of [[i, -1], [i + 1, 1]]) if (!hay(i + dir)) {
    const th = A0 + lado * VUELTA / n; for (let q = 0; q <= g; q += .45) for (let f = -.1 * Math.PI; f < 1.1 * Math.PI; f += .45 / Math.max(1, q)) { const rad = rm + q * Math.cos(f), nz = Math.sin(f), k = q / g; pon(rad, th, q * .95 * nz, rad * Math.sin(th) * .8 + q * nz * .6 + .4, k > .84 ? MASA[2] : MIGA[azar(Math.round(q * 2), Math.round(f * 9), i) > .8 ? 2 : k > .6 ? 1 : 0]); }
  }
  return { img: orilla(c).canvas as HTMLCanvasElement, cx, cy };
});
export const pintaRosca = (c: Pincel, x: number, y: number, R: number, n: number, faltan = 0) => { const q = rosca(R, n, faltan); c.drawImage(q.img, Math.round(x) - q.cx, Math.round(y) - q.cy); };
/** Una sola rebanada, recortada. */
export const rebanada = (R = 24, i = 1): HTMLCanvasElement => una(`s${R}|${i}`, () => {
  const q = rosca(R, 8, 255 & ~(1 << i)), { width: w, height: h } = q.img, d = q.img.getContext('2d')!.getImageData(0, 0, w, h).data; let a = w, b = h, e = 0, f = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3]) { a = Math.min(a, x); e = Math.max(e, x); b = Math.min(b, y); f = Math.max(f, y); }
  const l = lienzo(e - a + 1, f - b + 1); l.drawImage(q.img, -a, -b); return l.canvas as HTMLCanvasElement;
});
/** De pie en `(x, y)`: el centro de su base. */
export const pintaRebanada = (c: Pincel, x: number, y: number, R = 24, i = 1) => { const q = rebanada(R, i); c.drawImage(q, Math.round(x - q.width / 2), Math.round(y - q.height)); };
/** Azúcar que sube. Con `t` quieta se queda en el aire. */
export function azucar(c: Pincel, x: number, y: number, t: number, n = 9) {
  c.save(); const alfa = c.globalAlpha;
  for (let i = 0; i < n; i++) {
    const v = (t * .7 + i * 11) % 60, X = x + Math.sin(v * .1 + i * 1.9) * 9 + (azar(i) - .5) * 12, Y = y - v * .6; c.globalAlpha = alfa * Math.min(1, v / 10) * (1 - v / 60);
    if (i % 3 === 0) { r(c, X - 1, Y, 3, 1, '#fff6d8'); r(c, X, Y - 1, 1, 3, '#fff6d8'); } else r(c, X, Y, 1, 1, i % 2 ? '#ffffff' : '#ffd58a');
  }
  c.restore();
}

/** Lo que hay de la rosca en la sala. `corre`: cuánto se corrió su mueble con un frenón. */
export function pintaDeSala(c: Pincel, s: RoomContent, f: number, corre: (x: number, y: number) => number, van: number) {
  const q = s.rebanada; if (!q || q.en === 'espera') return;
  if (q.en === 'mueble') {
    // Un calorcito dorado alrededor del mueble, para que el azúcar se note también en los pisos claros.
    const x = q.x + corre(q.x, q.y), g = c.createRadialGradient(x, q.y - 6, 3, x, q.y - 6, 30); g.addColorStop(0, '#ffd23f'); g.addColorStop(1, '#ffd23f00'); c.save(); c.globalAlpha *= .3 + (f ? Math.sin(f * .06) * .07 : 0); c.fillStyle = g; c.fillRect(x - 30, q.y - 36, 60, 60); c.restore();
    azucar(c, x, q.y - 8, f || 37, 14); return;
  }
  // Brinca del mueble y luego respira en el piso, con su sombra.
  const u = Math.min(1, (q.cae ?? 99) / CAE), y = q.y + 8 - Math.sin(u * Math.PI) * 22 - (u === 1 && f ? Math.abs(Math.sin(f * .07)) * 2 : 0);
  c.save(); c.globalAlpha *= .3; disco(c, q.x, q.y + 8, 9, '#0b0f1a', .36); c.restore(); pintaRebanada(c, q.x, y, 24, van % 4 * 2 + 1); azucar(c, q.x, q.y - 4, f || 37, 5);
}
