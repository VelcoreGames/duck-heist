// La fachada de la sucursal: un local de esquina con toldo, aparador, cajero y el cochinito de barro en lo alto.
// Es una sola para el plan y para las presentaciones de la partida: la pared va de `m - 92` a `m + 92` y la calle queda en `s`.
import { disco, r, TINTA, type Pincel } from '../game/sala/pincel';

/** Lo que mide de alto, con todo y el letrero redondo. */
export const ALTO_FACHADA = 88;
const PARED = '#c9566e', PARED_L = '#e2788b', PARED_S = '#97384f', ORO = '#f2c65a', ORO_L = '#ffe79a', BLANCO = '#fff3d8', VIDRIO = '#ffd98a', VIDRIO_L = '#fff0c0';
const PALETA_PUERCO: Record<string, string> = { k: TINTA, b: '#f08fb0', l: '#ffc0d3', s: '#c45f83', o: '#2b1626', w: '#fff3d8', r: '#e0455f', v: '#57a06a' };
const PUERCO = ['...kk......kk...', '..kbbk....kbbk..', '..kbsbkkkkbsbk..', '.kblbbbbbbbbbbk.', '.kllbbbkkbbbbbk.', 'kblbbbbbbbbbbbbk', 'kbbobbbbbbbbobbk', 'kbbobbkkkkbbobbk', 'kbrbbklllllkbrbk', 'kbbbbkloollkbbbk', '.kbbbkkllllkbbk.', '.kbbbbkkkkkbbbk.', '..kkbbbbbbbbkk..', '....kkkkkkkk....'];

function vecino(c: Pincel, x: number, s: number, w: number, h: number, color: string, orilla: string, n: number) {
  r(c, x, s - h, w, h, TINTA); r(c, x + 1, s - h + 1, w - 2, h - 1, color); r(c, x + 1, s - h + 1, w - 2, 3, orilla);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const q = (i + j + n) % 3; r(c, x + 6 + i * 16, s - h + 10 + j * 17, 9, 11, TINTA); r(c, x + 7 + i * 16, s - h + 11 + j * 17, 7, 9, q ? '#3b2a55' : VIDRIO); if (!q) r(c, x + 7 + i * 16, s - h + 15 + j * 17, 7, 1, '#c98f2e'); }
}
export function pintaFachada(c: Pincel, m: number, s: number, abierta: boolean) {
  const x = m - 92, w = 184, alto = 58, y = s - alto;
  vecino(c, x - 34, s, 38, 50, '#4a3a72', '#6a589c', 0); vecino(c, x + w - 4, s, 38, 44, '#3d4f74', '#5d739f', 1);
  // La pared con su remate y el letrero redondo.
  r(c, x, y, w, alto, TINTA); r(c, x + 2, y + 2, w - 4, alto - 2, PARED); r(c, x + 2, y + 2, w - 4, 2, PARED_L);
  for (let i = 0; i < 26; i++) r(c, x + 5 + (i * 43) % (w - 18), y + 18 + (i * 11) % 36, 7, 1, PARED_S);
  r(c, x - 4, y - 5, w + 8, 8, TINTA); r(c, x - 3, y - 4, w + 6, 6, ORO); r(c, x - 3, y - 4, w + 6, 2, ORO_L);
  disco(c, m, y - 9, 20, TINTA); disco(c, m, y - 9, 18, ORO); disco(c, m, y - 9, 15, '#2f4a82');
  PUERCO.forEach((f, j) => { for (let i = 0; i < f.length; i++) { const q = PALETA_PUERCO[f[i]]; if (q) r(c, m - 8 + i, y - 16 + j, 1, 1, q); } });
  // El letrero a los dos lados del cochinito.
  for (const a of [x + 6, x + w - 72]) { r(c, a, y + 4, 66, 15, TINTA); r(c, a + 1, y + 5, 64, 13, '#2f4a82'); }
  c.fillStyle = ORO_L; c.font = '15px "Jersey 15",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText('Sucursal', x + 39, y + 16); c.fillText('del Pan', x + w - 39, y + 16);
  // Dos aparadores con sus panes y, al final, el cajero.
  for (const a of [x + 8, x + w - 64]) { r(c, a, y + 30, 42, 20, TINTA); r(c, a + 1, y + 31, 40, 18, VIDRIO); r(c, a + 1, y + 31, 40, 3, VIDRIO_L); r(c, a + 21, y + 31, 1, 18, '#c98f2e'); r(c, a + 1, y + 44, 40, 5, '#b9774a'); for (let i = 0; i < 4; i++) { disco(c, a + 6 + i * 10, y + 43, 3, '#a9571f'); disco(c, a + 6 + i * 10, y + 42, 3, '#e0913e'); } r(c, a - 1, y + 50, 44, 3, TINTA); r(c, a, y + 50, 42, 2, BLANCO); }
  const k = x + w - 18; r(c, k, y + 28, 13, 24, TINTA); r(c, k + 1, y + 29, 11, 22, '#dfe6f4'); r(c, k + 2, y + 31, 9, 7, TINTA); r(c, k + 3, y + 32, 7, 5, '#57c785'); r(c, k + 3, y + 33, 4, 1, '#b5f0c8'); for (let i = 0; i < 6; i++) r(c, k + 3 + i % 3 * 3, y + 40 + (i / 3 | 0) * 3, 2, 2, '#7c8db0'); r(c, k + 3, y + 47, 7, 2, TINTA);
  // La puerta de vidrio.
  const p = m - 21; r(c, p, y + 20, 42, alto - 20, TINTA); r(c, p + 2, y + 22, 38, alto - 22, abierta ? '#ffcf7a' : '#5b74a8');
  if (abierta) { r(c, p + 2, y + 22, 38, 4, '#ffe9b0'); for (let i = 0; i < 20; i++) { c.globalAlpha = .2 * (1 - i / 20); r(c, m - 20 - i, s + 1 + (i >> 3), 40 + i * 2, 1, ORO_L); } c.globalAlpha = 1; }
  else { r(c, p + 2, y + 22, 38, 2, '#8fa8d4'); r(c, m - 1, y + 22, 2, alto - 22, TINTA); r(c, m - 5, y + 38, 2, 7, ORO); r(c, m + 3, y + 38, 2, 7, ORO); for (let i = 0; i < 7; i++) { r(c, p + 6 + i, y + 42 - i * 2, 2, 2, '#8fa8d4'); r(c, m + 6 + i, y + 42 - i * 2, 2, 2, '#8fa8d4'); } }
  // El toldo de rayas, de lado a lado de la puerta y los aparadores.
  for (const [a, b] of [[x + 5, 48], [m - 26, 52], [x + w - 67, 48]] as const) { r(c, a, y + 19, b, 10, TINTA); for (let i = 0; i < b - 2; i += 6) { const q = i / 6 % 2 ? BLANCO : '#e0455f', g = Math.min(6, b - 2 - i); r(c, a + 1 + i, y + 20, g, 7, q); r(c, a + 1 + i + 1, y + 27, g - 2, 2, q); } r(c, a + 1, y + 20, b - 2, 1, '#ffffff66'); }
}
