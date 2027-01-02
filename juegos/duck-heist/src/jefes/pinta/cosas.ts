// Las cosas que vuelan, caen o salen del piso en una pelea: lanza, misil, piedra, mano de masa, garra, silla, y las explosiones en cuadros.
// Cada una se dibuja una vez y se guarda.
import { mezcla, Pieza, R, type Color, type Fin, type Hoja } from '../taller';
import { disco, lienzo, TINTA, una, type Pincel } from '../../tren/pinta/pluma';

export const ROJO = '#c8324a', ROSA = '#ff6b7f', CREMA = '#fff3d8', ORO = '#ffc23a';
const hoja = (k: string, a: number, t: number, b: number, haz: (p: Pieza) => void, fin?: Fin): Hoja => una(`pelea:${k}`, () => { const p = new Pieza(a, t, b); haz(p); return p.fin(fin)!; }, 120);
/** La pega con su cero en (x, y). */
export const pega = (c: Pincel, h: Hoja, x: number, y: number) => c.drawImage(h.im, Math.round(x) + h.x, Math.round(y) + h.y);
/** Igual, pero girada. */
export const pegaGira = (c: Pincel, h: Hoja, x: number, y: number, a: number, sx = 1, sy = 1) => { c.save(); c.translate(Math.round(x), Math.round(y)); c.rotate(a); if (sx !== 1 || sy !== 1) c.scale(sx, sy); c.drawImage(h.im, h.x, h.y); c.restore(); };
/** Solo lo que asoma del piso: se recorta abajo de `y`. */
export const asoma = (c: Pincel, h: Hoja, x: number, y: number, sube: number) => { const baja = Math.round((1 - sube) * (h.h + h.y > 0 ? -h.y : h.h)), al = Math.min(h.h, -h.y - baja + 2); if (al > 0) c.drawImage(h.im, 0, 0, h.w, al, Math.round(x) + h.x, Math.round(y) + h.y + baja, h.w, al); };

const FIERRO = R('#a9b4cf', '#1b1740', '#ffffff'), MADERA = R('#8a5a3a'), RO = R('#d23a4a'), OR = R('#f0b83c'), NE = R('#3a3654'), MASA = R('#6a4230', '#1a0a18', '#ffcf8a');
/** Lanza de punta hacia abajo; la punta queda en el cero. */
export const lanza = (c: Color = '#c8324a') => hoja(`lanza:${c}`, 12, -84, 4, p => { p.c(0, -76, 1.8, 0, -14, 1.8, MADERA); p.p([[-5, -20], [5, -20], [3.5, -8], [0, 3], [-3.5, -8]], FIERRO, { m: 'metal', bisel: 2 }); p.q(-6, -23, 12, 4, OR, { m: 'metal' }); p.p([[1, -74], [11, -70], [5, -63], [10, -55], [1, -58]], R(c)); p.e(0, -78, 3, 3, OR, { m: 'metal' }); });
/** La lanza de un muro: parada y con la punta hacia arriba. */
export const pica = (c: Color = '#c8324a') => hoja(`pica:${c}`, 9, -46, 3, p => { p.c(0, -32, 1.8, 0, 0, 1.8, MADERA); p.p([[-4, -28], [4, -28], [3, -38], [0, -45], [-3, -38]], FIERRO, { m: 'metal', bisel: 2 }); p.q(-5, -29, 10, 3, OR, { m: 'metal' }); p.p([[1, -27], [8, -25], [4, -20], [1, -19]], R(c)); });
export const misil = (c: Color = '#d23a4a') => hoja(`misil:${c}`, 12, -40, 4, p => { p.p([[-9, -38], [-4, -28], [-4, -20], [-9, -26]], R(c), { m: 'brillo' }); p.p([[9, -38], [4, -28], [4, -20], [9, -26]], R(c), { m: 'brillo' }); p.c(0, -30, 5.5, 0, -10, 6, R('#e8e4f0', '#1b1740'), { m: 'brillo' }); p.e(0, -6, 5.6, 8, R(c), { m: 'brillo' }); p.q(-6, -22, 12, 3, NE); p.e(0, -15, 2, 2, NE); });
/** Hay tres piedras; cualquier número da una, también si cae fuera de la sala. */
export const piedra = (i: number) => { const n = (i % 3 + 3) % 3; return hoja(`piedra:${n}`, 15, -24, 3, p => { const q = [[[-11, -3], [-13, -11], [-5, -21], [6, -20], [13, -9], [9, 0], [-3, 2]], [[-10, 0], [-12, -9], [-6, -17], [3, -22], [12, -14], [11, -2], [1, 2]], [[-7, 1], [-9, -7], [-2, -13], [7, -10], [8, -1]]][n] as [number, number][]; p.p(q, R('#8b829c', '#1b1030', '#fff0d8'), { m: 'mate', bisel: 4, curva: .6 }); p.l(-3, -17, 1, -9, '#453a58').l(1, -9, -4, -4, '#453a58'); }); };
/** Una moneda de canto a canto: `n` dice qué tan de lado va. */
export const moneda = (n: number) => hoja(`moneda:${n}`, 13, -13, 13, p => { const a = [1, .72, .34, .72][n]; p.e(0, 0, 10.5 * a, 10.5, OR, { m: 'metal' }); if (a > .5) p.e(0, 0, 7 * a, 7, R('#e09a2e'), { m: 'metal', luz: .12 }).e(0, 0, 3.4 * a, 2.2, OR, { m: 'metal' }); });
/** La mano de masa que sale del piso, con su brasa adentro. */
export const mano = (c: Color = '#ff8a3d') => hoja(`mano:${c}`, 20, -40, 4, p => {
  p.c(0, 3, 8, 0, -14, 9, MASA); for (const [x, y, X, Y] of [[-7, -18, -14, -30], [-3, -20, -5, -36], [3, -20, 4, -37], [7, -18, 12, -31]] as const) { p.c(x, y, 4, X, Y, 2.6, MASA); p.p([[X - 2.4, Y + 1], [X + 2.4, Y + 1], [X + (X > 0 ? 1.5 : -1.5), Y - 6]], R('#f4e6c8')); } p.c(-7, -10, 4, -15, -16, 3, MASA); p.e(0, -15, 9.5, 8.5, MASA);
  for (const l of [[-5, -18, -1, -13], [-1, -13, -4, -7], [-1, -13, 5, -12], [5, -12, 6, -17], [-1, -6, 2, 1]]) p.l(l[0], l[1], l[2], l[3], c, 1.4); p.l(-4, -17, -1, -13, '#ffe27a').l(0, -13, 4, -12, '#ffe27a');
});
/** La garra, abierta hacia la derecha. */
export const garra = () => hoja('garra', 26, -16, 16, p => { p.e(0, 0, 8, 8, NE, { m: 'metal' }); for (const s of [-1, 1]) { p.c(2, 5 * s, 3.6, 12, 12 * s, 3.2, FIERRO, { m: 'metal' }); p.p([[10, 14 * s], [15, 11 * s], [24, 3 * s], [17, 5 * s]], FIERRO, { m: 'metal' }); } p.e(0, 0, 4, 4, OR, { m: 'metal' }); });
export const eslabon = () => hoja('eslabon', 6, -4, 4, p => { p.e(0, 0, 4.5, 3, FIERRO, { m: 'metal' }); p.borra((x, y) => (x / 2.4) ** 2 + (y / 1.1) ** 2 < 1); });
/** La silla plegable, vista de frente y centrada. */
export const silla = () => hoja('silla', 15, -15, 15, p => { const A = R('#aeb8d2', '#1b1740', '#ffffff'); for (const a of [-7, 7]) p.c(a, 12, 1.6, a * .9, -12, 1.6, A, { m: 'metal' }); p.c(-7, -12, 1.6, 7, -12, 1.6, A, { m: 'metal' }); p.p([[-7, -11], [7, -11], [7, -4], [-7, -4]], RO, { m: 'brillo' }); p.p([[-9, 0], [9, 0], [8, 5], [-8, 5]], RO, { m: 'brillo' }); p.c(-6, 9, 1, 6, 9, 1, A, { m: 'metal' }); });

/** Una explosión en nueve cuadros, del destello al humo. */
export const truena = (R0: number, n: number, pal: 'fuego' | 'morado' = 'fuego') => una(`truena:${R0}:${n}:${pal}`, () => {
  const L = Math.ceil(R0 * 1.25) + 3, c = lienzo(L * 2, L * 2), [n1, n2, n3, h1, h2] = pal === 'fuego' ? ['#ffe27a', '#ff9a3d', '#d8402c', '#5b4a66', '#3c3150'] : ['#ffd0ff', '#c46bff', '#6a2aa8', '#4a3566', '#2c1f45'], u = n / 8;
  const gajos = (r: number, m: number, color: string, gira: number, des = 0) => { for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + gira, k = .8 + ((i * 37) % 11) / 26; disco(c, L + Math.cos(a) * r * k, L + Math.sin(a) * r * k - des, m * k, color); } };
  if (n === 0) { disco(c, L, L, R0 * .62, TINTA); disco(c, L, L, R0 * .56, '#ffffff'); return c.canvas; }
  if (u < .62) { const g = .35 + u * .75, m = R0 * (.52 - u * .2); gajos(R0 * g * .62, m + 2, TINTA, u); disco(c, L, L, R0 * g * .8 + 1, TINTA); gajos(R0 * g * .62, m, u > .4 ? h1 : n3, u); disco(c, L, L, R0 * g * .8, n3); gajos(R0 * g * .5, m * .72, n2, u + .4); disco(c, L, L, R0 * (.6 - u * .5), n1); if (u < .3) disco(c, L, L, R0 * .34, '#ffffff'); if (u > .36) { c.globalCompositeOperation = 'destination-out'; disco(c, L, L, R0 * (u - .3) * 1.5, '#000'); } return c.canvas; }
  const s = (u - .62) / .38; gajos(R0 * (.72 + s * .2), R0 * (.3 - s * .22), TINTA, u, s * 8); gajos(R0 * (.72 + s * .2), R0 * (.3 - s * .22) - 1.4, s > .5 ? h2 : h1, u, s * 8); return c.canvas;
}, 120);
export const pegaTruena = (c: Pincel, x: number, y: number, R0: number, u: number, pal?: 'fuego' | 'morado') => { if (u >= 1) return; const i = truena(Math.round(R0), Math.min(8, Math.floor(u * 9)), pal); c.drawImage(i, Math.round(x - i.width / 2), Math.round(y - i.height / 2)); };
/** Una bolita de polvo o humo: nace, se infla y se deshace. */
export const bola = (color: Color, n: number) => una(`bola:${color}:${n}`, () => { const m = [3, 5, 7, 7, 5, 3][n], c = lienzo(18, 18), o = mezcla(color, '#150b1c', .55); disco(c, 9, 9, m + 1, o); disco(c, 9, 9, m, color); if (m > 3) { disco(c, 8, 7, m * .55, mezcla(color, '#ffffff', .5)); } if (n > 3) { c.globalCompositeOperation = 'destination-out'; disco(c, 10, 10, m * .6, '#000'); } return c.canvas; }, 120);
export const pegaBola = (c: Pincel, x: number, y: number, color: Color, u: number, g = 1) => { const i = bola(color, Math.max(0, Math.min(5, Math.floor(u * 6)))), L = 18 * g; c.drawImage(i, Math.round(x - L / 2), Math.round(y - L / 2), Math.round(L), Math.round(L)); };
