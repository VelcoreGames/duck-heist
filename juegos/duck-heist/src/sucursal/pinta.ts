// La bolsa de los ahorros: en su pedestal cuando cae el Cochinito, y en la cabeza del pollito cuando sale a la calle.
import { Pieza, R, type Hoja } from '../jefes/taller';
import { una, type Pincel } from '../tren/pinta/pluma';

const YUTE = R('#c9975c', '#2a1230', '#fff0cf'), CUERDA = R('#8a5a3a', '#1d0c20'), ORO = R('#ffc648'), HUNDE = R('#e0962a'), ROSA = R('#f08aa8', '#3a0f3c', '#fff0f4'), BR = { m: 'brillo' } as const, ME = { m: 'metal' } as const;
/** El costal, con su parche de cochinito y las monedas que no cupieron. El cero queda en medio de su base. */
const bolsa = (z: number): Hoja => una(`ahorros:${z}`, () => {
  const p = new Pieza(26, -50, 4, z); for (const [x, y] of [[-9, -37], [8, -38], [-2, -42], [3, -35]]) p.e(x, y, 6.4, 6, ORO, ME).e(x, y, 3.8, 3.5, HUNDE, { ...ME, luz: .15 });
  p.p([[-12, -36], [12, -36], [9, -28], [-9, -28]], YUTE, { bisel: 2 }); p.e(0, -14, 19, 15.4, YUTE).e(-9, -6, 10, 7.6, YUTE).e(10, -6, 10, 7.6, YUTE); p.c(-9, -28, 2.6, 9, -28, 2.6, CUERDA).e(-11, -25, 2.4, 3.6, CUERDA); for (const [x, y] of [[-14, -20], [13, -19], [15, -10], [-16, -9]]) p.l(x, y, x + 3, y + 2, YUTE[1]);
  p.e(0, -13, 9.6, 8.4, ROSA, BR); for (const s of [-1, 1]) p.p([[s * 8, -18], [s * 7.4, -24], [s * 2.6, -20]], ROSA, { ...BR, bisel: 1 }); p.e(0, -11, 4.6, 3.3, R('#ffb9c9', '#3a0f3c'), BR); for (const s of [-1, 1]) { p.raya(s * 1.6 - .5, -11.5, '#6a2444').raya(s * 1.6 - .5, -10.5, '#6a2444'); p.raya(s * 4.6 - .5, -15.5, '#2b1030').raya(s * 4.6 - .5, -14.5, '#2b1030'); } return p.fin({ canto: '#ffe6b0', fuerza: .4 })!;
}, 8);
const pega = (c: Pincel, h: Hoja, x: number, y: number) => c.drawImage(h.im, Math.round(x) + h.x, Math.round(y) + h.y);
/** Sobre el pedestal, flotando tantito y con sus destellos. */
export function pintaAhorros(c: Pincel, x: number, y: number, f: number) {
  const Y = y + 14 + Math.sin(f * .05) * 2; c.imageSmoothingEnabled = false; pega(c, bolsa(1), x, Y); c.fillStyle = '#fffbe0';
  [[-30, -30], [31, -22], [-26, 4], [27, 8], [4, -46]].forEach(([a, b], i) => { const r = f ? 1 + (Math.floor(f / 10) + i) % 3 : 2; c.fillRect(Math.round(x + a - r), Math.round(Y + b), r * 2 + 1, 1); c.fillRect(Math.round(x + a), Math.round(Y + b - r), 1, r * 2 + 1); });
}
/** Chica, para cargarla en la cabeza. */
export const pintaBolsita = (c: Pincel, x: number, y: number) => pega(c, bolsa(.5), x, y);
