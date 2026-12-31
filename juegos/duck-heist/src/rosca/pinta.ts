// Los dibujos de la Rosca: el aro de masa con azúcar y ate, sus rebanadas y el azúcar que sube del mueble donde se esconden,
// la olla de peltre con sus tres tamales y el estallido cuando sale el muñequito.
import { azar, disco, INK, lienzo, r, type Pincel } from '../tren/pinta/pluma';
import type { GameEngine, RoomContent } from '../game/types';
import { corona, filas, muneco, orilla } from './corona';
import { CAE, FIESTA, SALEN, type Olla } from './rosca';

const guardados = new Map<string, unknown>(), una = <X,>(k: string, f: () => X): X => { if (!guardados.has(k)) guardados.set(k, f()); return guardados.get(k) as X; };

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
const huacal = (c: Pincel, x: number, y: number, w: number, h: number) => {
  r(c, x - 1, y - 1, w + 2, h + 2, INK); r(c, x, y, w, h, '#6b3f26'); for (let j = 0; j < h; j += 9) { r(c, x, y + j, w, 7, '#b87a4a'); r(c, x, y + j, w, 1, '#dba468'); r(c, x, y + j + 6, w, 1, '#8a5632'); }
  for (const k of [3, w - 9]) { r(c, x + k, y, 6, h, '#a8683a'); r(c, x + k, y, 1, h, '#dba468'); }
};
/** La charola de la guarida sobre su huacal, con las rebanadas que lleves de `n` y la sombra de las que faltan. `(x, y)` es el centro del plato. */
export function pintaCharola(c: Pincel, x: number, y: number, van: number, n: number) {
  c.globalAlpha = .4; disco(c, x, y + 23, 32, '#0b0f1a', .3); c.globalAlpha = 1; huacal(c, x - 25, y + 5, 50, 19);
  disco(c, x, y + 3, 31, INK, .56); disco(c, x, y + 2, 29, '#e9edf6', .56); disco(c, x, y + 2, 25, '#b9c3d8', .55); disco(c, x, y + 2, 23, '#d6ddec', .55); const hay = (1 << van) - 1;
  if (van < n) { c.globalAlpha = .26; pintaRosca(c, x, y, 20, n, hay); c.globalAlpha = 1; } if (van) pintaRosca(c, x, y, 20, n, (1 << n) - 1 & ~hay);
}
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

// ---- la olla y los tamales
/** Verde, rojo y de dulce: claro, medio y oscuro. */
const SABOR = [['#a9e08a', '#5fae52', '#3d7f3c'], ['#ff8c97', '#e8455a', '#b42f4d'], ['#ffd3e2', '#ff9cc0', '#d96a98']];
export const tamal = (k: number): HTMLCanvasElement => una(`t${k}`, () => {
  // Abierto en su hoja: la masa con su salsa encima; el de dulce, con la masa rosa.
  const c = lienzo(26, 17), [a, s, b] = SABOR[k]; return orilla(filas(c, 2, 3, ['.h..................H.', '.hh....wwwwwwwww...HH.', '..hh.wwsssssssssm.Hd..', '..hrwwssaassssssbmrd..', '..hrwsssssssssssbmrd..', '...hwwsswwssswwsmmd...', '...hrwwwwwwwwwwmmrd...', '....hrHHrHHHrHHrHd....', '......ddddddddddd.....'], { h: '#fff3c9', H: '#ecd08c', d: '#b98f4a', r: '#cfae66', w: k === 2 ? '#ffd9e6' : '#fffaf0', m: k === 2 ? '#f0a9c4' : '#e9d3b4', a, s, b })).canvas as HTMLCanvasElement;
});
const cuerpo = () => una('olla', () => {
  const o = lienzo(46, 36); r(o, 5, 6, 36, 26, '#2f5fb8'); r(o, 6, 32, 34, 1, '#1f3f86'); r(o, 7, 4, 32, 3, '#4f82d6'); r(o, 5, 6, 3, 24, '#5f93e6'); r(o, 36, 6, 5, 26, '#234a96'); r(o, 5, 28, 36, 4, '#234a96'); r(o, 5, 5, 36, 2, '#f2f6ff');
  for (const k of [1, 41]) { r(o, k, 12, 4, 3, '#1f3f86'); r(o, k, 18, 4, 3, '#1f3f86'); r(o, k === 1 ? 1 : 43, 12, 2, 9, '#1f3f86'); } for (let i = 0; i < 46; i++) r(o, 6 + azar(i, 3) * 33, 9 + azar(i, 4) * 21, 1 + (azar(i, 5) > .7 ? 1 : 0), 1, '#dbe8ff'); return orilla(o).canvas as HTMLCanvasElement;
});
const tapa = () => una('tapa', () => { const o = lienzo(42, 12); disco(o, 21, 9, 18, '#3c6fc8', .3); r(o, 3, 9, 36, 2, '#f2f6ff'); r(o, 18, 1, 6, 3, '#f2f6ff'); r(o, 8, 5, 12, 1, '#7fa8f0'); return orilla(o).canvas as HTMLCanvasElement; });
/** Olla de peltre azul, de pie en `(x, y)`. `abierta` de 0 a 1. Con `t` en cero ni la tapa brinca ni se mueve el vapor; con -1 no hay vapor. */
export function pintaOlla(c: Pincel, x: number, y: number, abierta: number, t: number) {
  x = Math.round(x); y = Math.round(y); c.save(); const alfa = c.globalAlpha; c.globalAlpha = alfa * .28; disco(c, x, y - 1, 21, '#0b0f1a', .3); c.globalAlpha = alfa;
  // Abierta se asoman las hojas de los que quedan.
  if (abierta > .2) { r(c, x - 17, y - 34, 34, 6, '#3a2030'); [[-13, 1], [-6, 0], [1, 2], [8, 1], [-9, 2], [5, 0]].forEach(([k, s], i) => { const Y = y - 40 + (i > 3 ? 3 : 0) + (1 - abierta) * 8; r(c, x + k - 1, Y - 1, 8, 13, INK); r(c, x + k, Y, 6, 12, '#f1dc9c'); r(c, x + k, Y, 2, 12, '#fff3c9'); r(c, x + k, Y + 4, 6, 2, SABOR[s][1]); }); }
  c.drawImage(cuerpo(), x - 23, y - 34); const brinco = abierta || t < 1 ? 0 : Math.abs(Math.sin(t * .35)) * 1.6;
  c.drawImage(tapa(), Math.round(x + abierta * 27 - 21), Math.round(y - 43 - brinco + abierta * 33));
  if (t >= 0) for (let i = 0; i < (abierta ? 7 : 4); i++) { const v = ((t || 30) * .9 + i * 23) % 70; c.globalAlpha = alfa * (1 - v / 70) * .7; disco(c, x + Math.sin(v * .12 + i * 2) * 5 + (i % 3 - 1) * 8, y - 42 - v * .55, 2.5 + v * .06, '#fff7ea'); } c.restore();
}
const suave = (u: number) => u * u * (3 - 2 * u);
/** La olla con sus tamales. `encima`: solo la olla, para taparle los pies a quien está detrás. */
export function pintaOllaDeSala(c: Pincel, o: Olla, f: number, encima = false) {
  const a = o.abre ?? 0, u = o.abre === undefined ? 0 : suave(Math.min(1, a / 14)); pintaOlla(c, o.x, o.y + 12, u, f); if (encima || o.abre === undefined) return;
  // Los tres brincan de la olla a su lugar; al escoger uno, los otros dos se guardan.
  o.tres.forEach(([dx, dy], k) => {
    const s = Math.max(0, Math.min(1, (a - 10 - k * 4) / (SALEN - 18))), queda = o.tomado === undefined ? 1 : Math.max(0, 1 - (o.fue ?? 99) / 18); if (s <= 0 || !queda) return; const w = suave(s), x = o.x + dx * w, y = o.y + 6 + (dy + 4) * w - Math.sin(s * Math.PI) * 34, q = tamal(k);
    c.save(); c.globalAlpha *= queda; if (s === 1) { const al = c.globalAlpha; c.globalAlpha = al * .28; disco(c, x, y, 11, '#0b0f1a', .3); c.globalAlpha = al; } c.drawImage(q, Math.round(x - 13), Math.round(y - 15 - (o.tomado === k ? (1 - queda) * 14 : 0) - (s === 1 && f ? Math.abs(Math.sin(f * .06 + k)) * 1.5 : 0))); c.restore();
  });
}
/** El muñequito sale de la rebanada, sube y le cae la corona a quien le tocó. */
export function pintaFiesta(c: Pincel, p: GameEngine['player'], queda: number, quieto: boolean) {
  const t = FIESTA - queda, x = p.x + 7, y = p.y - 16; if (t > 74) return; c.save(); const alfa = c.globalAlpha, u = quieto ? 1 : Math.min(1, t / 16), fin = Math.max(0, (t - 58) / 16);
  const g = c.createRadialGradient(x, y - 16, 4, x, y - 16, 46); g.addColorStop(0, '#fff6d8'); g.addColorStop(1, '#ffd23f00'); c.globalAlpha = alfa * .6 * (1 - fin); c.fillStyle = g; c.fillRect(x - 46, y - 62, 92, 92);
  if (!quieto && t < 44) for (let i = 0; i < 18; i++) { const w = t / 44, a = i / 18 * VUELTA + azar(i, 1), v = 14 + azar(i, 2) * 30; c.globalAlpha = alfa * (1 - w * w); r(c, x + Math.cos(a) * v * w, y - 16 + Math.sin(a) * v * w * .7 + w * w * 16, 2 + i % 2, 2, ['#ffc23a', '#e8455a', '#5fae52', '#fff6e2', '#2f7fd0'][i % 5]); }
  c.globalAlpha = alfa * (1 - fin); c.drawImage(muneco(), Math.round(x - 8), Math.round(y - 8 - suave(u) * 20)); c.restore();
}
/** El muñequito tirado: se lo queda el primero que pase. */
export function pintaTirado(c: Pincel, x: number, y: number, f: number) {
  c.save(); const g = c.createRadialGradient(x, y, 2, x, y, 26); g.addColorStop(0, '#fff6d8cc'); g.addColorStop(1, '#ffd23f00'); c.fillStyle = g; c.fillRect(x - 26, y - 26, 52, 52); const a = c.globalAlpha; c.globalAlpha = a * .28; disco(c, x, y + 8, 8, '#0b0f1a', .3); c.globalAlpha = a;
  c.drawImage(muneco(), Math.round(x - 8), Math.round(y - 13 - (f ? Math.abs(Math.sin(f * .07)) * 3 : 0))); c.restore();
}
export { corona, muneco };

/** Lo que hay de la rosca en la sala. `corre`: cuánto se corrió su mueble con un frenón. */
export function pintaDeSala(c: Pincel, s: RoomContent, f: number, corre: (x: number, y: number) => number, van: number) {
  if (s.olla) pintaOllaDeSala(c, s.olla, f); const q = s.rebanada; if (!q || q.en === 'espera') return;
  if (q.en === 'mueble') {
    // Un calorcito dorado alrededor del mueble, para que el azúcar se note también en los pisos claros.
    const x = q.x + corre(q.x, q.y), g = c.createRadialGradient(x, q.y - 6, 3, x, q.y - 6, 30); g.addColorStop(0, '#ffd23f'); g.addColorStop(1, '#ffd23f00'); c.save(); c.globalAlpha *= .3 + (f ? Math.sin(f * .06) * .07 : 0); c.fillStyle = g; c.fillRect(x - 30, q.y - 36, 60, 60); c.restore();
    azucar(c, x, q.y - 8, f || 37, 14); return;
  }
  // Brinca del mueble y luego respira en el piso, con su sombra.
  const u = Math.min(1, (q.cae ?? 99) / CAE), y = q.y + 8 - Math.sin(u * Math.PI) * 22 - (u === 1 && f ? Math.abs(Math.sin(f * .07)) * 2 : 0);
  c.save(); c.globalAlpha *= .3; disco(c, q.x, q.y + 8, 9, '#0b0f1a', .36); c.restore(); pintaRebanada(c, q.x, y, 24, van % 4 * 2 + 1); azucar(c, q.x, q.y - 4, f || 37, 5);
}
