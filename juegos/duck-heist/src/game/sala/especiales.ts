// Lo que distingue a cada sala especial: su tapete o sus marcas en el piso (se pintan con el
// fondo) y los puestos donde se compra (furgón, café y mesitas, que se pintan en cada cuadro).
import { RoomType, TILE_SIZE as T } from '../constants';
import { PALETAS } from './paletas';
import { aro, disco, letras, marco, r, TINTA, type Pincel } from './pincel';
import type { DatosSala } from './suelo';

const ORO = '#f2c65a', ORO_LUZ = '#ffe79a';
interface Tela { base: string; dibujo: string; orilla: string }
/** Colores de los tapetes. Son tonos medios: encima van premios, precios y a veces una pelea. */
export const TELAS = {
  tienda: { base: '#2f7a5c', dibujo: '#3a8c6b', orilla: '#1f5a43' },
  premio: { base: '#6e2f49', dibujo: '#8f4763', orilla: '#4d1f33' },
  tesoro: { base: '#2c5a8f', dibujo: '#3d70a8', orilla: '#1d3f68' },
  secreto: { base: '#54407a', dibujo: '#6b5596', orilla: '#382a56' },
  evento: { base: '#5b4a80', dibujo: '#73619b', orilla: '#3d3059' },
} satisfies Record<string, Tela>;

/** Tapete rectangular con cenefa dorada y fleco a los lados. */
function tapete(c: Pincel, x: number, y: number, w: number, h: number, t: Tela) {
  c.globalAlpha = .25; r(c, x + 3, y + 5, w, h, TINTA); c.globalAlpha = 1;
  r(c, x - 1, y - 1, w + 2, h + 2, TINTA); r(c, x, y, w, h, t.base);
  for (let j = 0; j + 12 <= h; j += 16) for (let i = (j / 16 & 1) * 8; i + 6 <= w; i += 16) { r(c, x + i + 3, y + j + 6, 2, 4, t.dibujo); r(c, x + i + 2, y + j + 7, 4, 2, t.dibujo); }
  marco(c, x, y, w, h, 0, 2, t.orilla); marco(c, x, y, w, h, 4, 3, ORO); marco(c, x, y, w, h, 5, 1, ORO_LUZ); marco(c, x, y, w, h, 9, 1, t.orilla);
  for (let j = 1; j < h; j += 4) { r(c, x - 5, y + j, 4, 2, '#f7e6b8'); r(c, x + w + 1, y + j, 4, 2, '#f7e6b8'); }
}
/** Tapete redondo con dos vivos dorados. */
function redondo(c: Pincel, cx: number, cy: number, R: number, t: Tela) {
  c.globalAlpha = .25; disco(c, cx + 3, cy + 5, R, TINTA); c.globalAlpha = 1;
  disco(c, cx, cy, R + 1, TINTA); disco(c, cx, cy, R, t.base); aro(c, cx, cy, R, 2, t.orilla); aro(c, cx, cy, R - 4, 3, ORO); aro(c, cx, cy, R - 5, 1, ORO_LUZ); aro(c, cx, cy, R - 13, 1, t.dibujo);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; r(c, Math.round(cx + Math.cos(a) * (R - 10)) - 1, Math.round(cy + Math.sin(a) * (R - 10)) - 1, 2, 2, t.dibujo); }
}
/** Franja de advertencia en diagonal, acostada o parada. */
function advertencia(c: Pincel, x: number, y: number, w: number, h: number, claro: string, oscuro: string) {
  r(c, x, y, w, h, oscuro);
  const largo = Math.max(w, h), g = Math.min(w, h);
  for (let i = -g; i < largo; i += 16) for (let j = 0; j < g; j++) { const a = Math.max(0, i + j), b = Math.min(largo, i + j + 8); if (b > a) { if (w > h) r(c, x + a, y + j, b - a, 1, claro); else r(c, x + j, y + a, 1, b - a, claro); } }
}

const CON_MARCA = new Set<RoomType>([RoomType.SHOP, RoomType.ITEM, RoomType.TREASURE, RoomType.SECRET, RoomType.GUN_VAN, RoomType.CHALLENGE, RoomType.CHOICE, RoomType.EVENT, RoomType.BOSS, RoomType.SUBBOSS, RoomType.MINIBOSS]);
export const esEspecial = (tipo: RoomType) => CON_MARCA.has(tipo);

/** Tapete o marcas del piso. Se pinta con el fondo, una vez por sala. */
export function pintaEspecial(c: Pincel, { layout, piso, tipo, cafe }: DatosSala) {
  const W = layout[0].length * T, H = layout.length * T, cx = W / 2, cy = H / 2, p = PALETAS[piso];
  switch (tipo) {
    case RoomType.SHOP: tapete(c, 3 * T, 3 * T, W - 6 * T, 6 * T, TELAS.tienda); break;
    case RoomType.ITEM: redondo(c, cx, cy, 62, TELAS.premio); break;
    case RoomType.TREASURE: redondo(c, cx, cy, 56, TELAS.tesoro); break;
    case RoomType.SECRET: tapete(c, cx - 80, cy - 78, 160, 124, TELAS.secreto); break;
    case RoomType.CHOICE: tapete(c, cx - 150, 124, 300, 88, TELAS.premio); break;
    case RoomType.EVENT:
      if (!cafe) { redondo(c, cx, 180, 54, TELAS.evento); break; }
      // Piso de cocina a cuadros bajo la barra y las mesitas.
      r(c, cx - 145, 142, 290, 122, TINTA); for (let y = 0; y < 10; y++) for (let x = 0; x < 24; x++) r(c, cx - 144 + x * 12, 143 + y * 12, 12, 12, (x + y) & 1 ? '#b9a88c' : '#8f6d58');
      break;
    case RoomType.GUN_VAN: { // cajón de carga: rayas, huellas de llanta y una mancha de aceite
      r(c, cx - 126, 72, 252, 104, '#4a5058'); r(c, cx - 126, 72, 252, 1, '#646b74');
      for (const s of [-1, 1]) { advertencia(c, cx + s * 126 - (s > 0 ? 6 : 0), 72, 6, 110, ORO, TINTA); for (const o of [0, 9]) for (let y = 176; y < H - T - 8; y += 5) { c.globalAlpha = .3; r(c, cx + s * 58 + o, y, 6, 3, TINTA); c.globalAlpha = 1; } }
      advertencia(c, cx - 126, 176, 252, 6, ORO, TINTA); c.globalAlpha = .35; disco(c, cx + 34, 252, 15, TINTA, .5); disco(c, cx + 50, 258, 7, TINTA, .5); c.globalAlpha = 1;
      break;
    }
    case RoomType.CHALLENGE: { // pista cercada con cinta de advertencia
      const x = T + 26, y = T + 24, w = W - 2 * x, h = H - 2 * y;
      for (const [a, b, l, g] of [[x, y, w, 5], [x, y + h - 5, w, 5], [x, y, 5, h], [x + w - 5, y, 5, h]]) advertencia(c, a, b, l, g, ORO, TINTA);
      aro(c, cx, cy, 34, 2, p.cen); r(c, cx - 1, cy - 44, 2, 20, p.cen); r(c, cx - 1, cy + 24, 2, 20, p.cen); r(c, cx - 44, cy - 1, 20, 2, p.cen); r(c, cx + 24, cy - 1, 20, 2, p.cen);
      break;
    }
    case RoomType.MINIBOSS: arena(c, cx, cy, 66, 0, p.cen, p.b); break;
    case RoomType.SUBBOSS: arena(c, cx, cy, 88, 6, p.cen, p.b); break;
    case RoomType.BOSS: arena(c, cx, cy, 116, 12, p.cen, p.b); break;
  }
}
/** Ruedo de jefe: aro grueso, picos hacia adentro y una corona al centro. */
function arena(c: Pincel, cx: number, cy: number, R: number, picos: number, color: string, fondo: string) {
  disco(c, cx, cy, R, fondo); aro(c, cx, cy, R, 5, color); aro(c, cx, cy, R - 9, 1, color);
  for (let i = 0; i < picos; i++) { const a = i / picos * Math.PI * 2; for (let d = 0; d < 14; d++) { const g = Math.max(1, Math.round((14 - d) / 3)), q = R - 9 - d; r(c, Math.round(cx + Math.cos(a) * q - g / 2), Math.round(cy + Math.sin(a) * q - g / 2), g, g, color); } }
  CORONA.forEach((f, j) => { for (let i = 0; i < f.length; i++) if (f[i] === 'a') r(c, cx - 22 + i * 4, cy - 14 + j * 4, 4, 4, color); });
}
const CORONA = ['a....a....a', 'aa..aaa..aa', 'aaaaaaaaaaa', 'aaaaaaaaaaa', '...........', 'aaaaaaaaaaa'];

// ---- Puestos -------------------------------------------------------------------------------
export type Puesto = 'van' | 'cafe' | 'shop';
const MESITA: Record<Puesto, [string, string, string, string]> = { // luz, tapa, cara, sombra
  shop: ['#8ff0c0', '#3fa37a', '#2a6e54', '#1c4d3b'], cafe: ['#ffe0ad', '#d49a5e', '#9a6238', '#6d4226'], van: ['#ffd18a', '#8d94a8', '#5d6780', '#3d4560'],
};
/** Mesita con el artículo en venta: `x`, `y` son su centro. */
export function pintaPuesto(c: Pincel, x: number, y: number, clase: Puesto) {
  const [luz, tapa, cara, sombra] = MESITA[clase]; x = Math.round(x); y = Math.round(y);
  c.globalAlpha = .28; disco(c, x, y + 20, 23, TINTA, .24); c.globalAlpha = 1;
  r(c, x - 21, y + 6, 42, 15, TINTA); r(c, x - 20, y + 5, 40, 17, TINTA); r(c, x - 20, y + 6, 40, 6, tapa); r(c, x - 19, y + 6, 38, 1, luz); r(c, x - 18, y + 13, 36, 7, cara); r(c, x - 18, y + 18, 36, 2, sombra);
  r(c, x - 11, y + 14, 22, 3, sombra); r(c, x - 10, y + 14, 20, 1, luz);
}
/** Furgón de armas con la puerta abierta. `cx` = centro de la sala. */
export function pintaFurgon(c: Pincel, cx: number, f: number) {
  const x = Math.round(cx) - 97, y = 80;
  c.globalAlpha = .3; disco(c, x + 92, y + 82, 104, TINTA, .13); c.globalAlpha = 1;
  r(c, x, y + 2, 172, 68, TINTA); r(c, x + 2, y, 122, 70, TINTA); r(c, x + 122, y + 8, 56, 62, TINTA);
  r(c, x + 2, y + 2, 120, 64, '#3d4a78'); r(c, x + 2, y + 2, 120, 4, '#6476ad'); r(c, x + 2, y + 58, 120, 8, '#2c365a'); r(c, x + 124, y + 10, 52, 56, '#3d4a78'); r(c, x + 124, y + 10, 52, 3, '#6476ad'); r(c, x + 124, y + 58, 52, 8, '#2c365a');
  r(c, x + 134, y + 16, 38, 21, TINTA); r(c, x + 135, y + 17, 36, 19, '#8fd0e0'); for (let i = 0; i < 10; i++) r(c, x + 140 + i, y + 34 - i, 5, 1, '#c9eef4');
  r(c, x + 128, y + 42, 7, 2, TINTA); r(c, x + 172, y + 46, 5, 7, '#ffe79a'); r(c, x + 172, y + 53, 5, 3, '#c8324a');
  // Interior con luz tibia, repisas y armas colgadas.
  r(c, x + 12, y + 9, 92, 50, TINTA); r(c, x + 14, y + 11, 88, 46, '#6a4530'); r(c, x + 14, y + 11, 88, 5, '#4a2e22');
  c.globalAlpha = .22 + .06 * Math.sin(f * .05); r(c, x + 22, y + 16, 72, 40, '#ffb45a'); c.globalAlpha = 1;
  for (const fila of [0, 1]) { r(c, x + 16, y + 31 + fila * 18, 84, 3, '#c98a52'); r(c, x + 16, y + 34 + fila * 18, 84, 1, '#4a2e22'); for (let i = 0; i < 4; i++) letras(c, x + 20 + i * 20, y + 21 + fila * 18, (i + fila) % 2 ? ARMA : ESCOPETA, ACERO); }
  r(c, x + 56, y + 9, 4, 3, '#fff3c4');
  // Toldo, letrero y llantas.
  for (let i = 0; i < 12; i++) { const claro = i % 2 === 0; r(c, x + 8 + i * 8, y + 5, 8, 7, claro ? '#ffc23a' : '#c8324a'); r(c, x + 9 + i * 8, y + 12, 6, 2, claro ? '#d98a1e' : '#8f2036'); }
  for (const q of [30, 148]) { disco(c, x + q, y + 70, 14, TINTA); disco(c, x + q, y + 70, 11, '#3a3550'); disco(c, x + q, y + 70, 6, '#aab0d0'); disco(c, x + q, y + 70, 2, TINTA); }
}
const ACERO = { o: TINTA, a: '#c3ccd8', m: '#d49a5e' };
const ARMA = ['ooooooooo....', 'oaaaaaaaoooo.', 'oaaaaaaaaaao.', 'oooomoooooo..', '...omo.......', '...ooo.......'];
const ESCOPETA = ['.............', 'ooooooooooooo', 'ommoaaaaaaaao', 'ommooooooooo.', 'ooo..........', '.............'];

/** Barra de café con cafetera, pan en vitrina y el menú escrito con gis. `vendedor` se pinta detrás de la barra. */
export function pintaCafe(c: Pincel, cx: number, f: number, vendedor: () => void) {
  const x = Math.round(cx) - 110, y = 78;
  c.globalAlpha = .28; r(c, x + 3, y + 66, 220, 6, TINTA); c.globalAlpha = 1;
  r(c, x + 10, y - 4, 70, 32, TINTA); r(c, x + 12, y - 2, 66, 28, '#d49a5e'); r(c, x + 14, y, 62, 24, '#2f4a44'); r(c, x + 20, y + 4, 26, 2, ORO); for (const [j, w] of [[10, 44], [15, 34], [20, 40]]) { r(c, x + 20, y + j, w, 1, '#e8efe6'); r(c, x + 68, y + j, 4, 1, ORO); }
  // Cafetera.
  r(c, x + 158, y - 8, 46, 38, TINTA); r(c, x + 160, y - 6, 42, 34, '#c8324a'); r(c, x + 160, y - 6, 42, 3, '#ec6a7d'); r(c, x + 164, y + 1, 34, 7, '#dfe6ea'); r(c, x + 164, y + 7, 34, 1, '#9fb0b8'); r(c, x + 166, y + 12, 30, 14, '#5a1a28');
  for (const q of [172, 186]) { r(c, x + q, y + 12, 4, 4, '#c3ccd8'); r(c, x + q - 1, y + 20, 6, 6, '#fff7ea'); }
  for (let i = 0; i < 3; i++) { const t = (f * .02 + i / 3) % 1; c.globalAlpha = .5 * (1 - t); r(c, x + 178 + Math.round(Math.sin(f * .05 + i * 2) * 3), y - 12 - Math.round(t * 16), 4, 4, '#fff7ea'); }
  c.globalAlpha = 1; vendedor();
  // Barra.
  r(c, x, y + 28, 220, 40, TINTA); r(c, x + 2, y + 30, 216, 7, '#efb566'); r(c, x + 2, y + 30, 216, 2, '#ffe0ad'); r(c, x + 2, y + 37, 216, 29, '#8f5a35'); r(c, x + 2, y + 62, 216, 4, '#6d4226');
  for (let i = 0; i < 8; i++) { r(c, x + 8 + i * 26, y + 41, 22, 18, '#6d4226'); r(c, x + 9 + i * 26, y + 42, 20, 16, '#a86a3c'); r(c, x + 9 + i * 26, y + 42, 20, 1, '#c98a52'); }
  // Campana de vidrio con pan.
  r(c, x + 92, y + 27, 34, 3, '#dfe6ea'); r(c, x + 95, y + 18, 28, 9, '#bfe3ea'); r(c, x + 97, y + 15, 24, 3, '#dff4f7'); r(c, x + 107, y + 12, 4, 3, ORO); r(c, x + 99, y + 21, 9, 5, '#d9954a'); r(c, x + 99, y + 21, 9, 1, '#f4c67c'); r(c, x + 110, y + 21, 9, 5, '#ef8fa8'); r(c, x + 110, y + 21, 9, 1, '#ffc6d2');
}

/** Cuarteadura que delata una pared falsa: `x`, `y` son la esquina de su baldosa. */
export function pintaGrieta(c: Pincel, x: number, y: number) {
  const trazo = [[15, 6], [14, 8], [12, 10], [13, 12], [15, 14], [17, 16], [16, 18], [14, 20], [13, 22], [15, 24], [16, 26]];
  for (const [a, b] of trazo) { r(c, x + a + 1, y + b, 2, 2, '#fff3d8'); r(c, x + a, y + b, 2, 2, TINTA); }
  for (const [a, b] of [[10, 9], [8, 8], [19, 17], [21, 18], [11, 23], [9, 24]]) r(c, x + a, y + b, 2, 1, TINTA);
  r(c, x + 21, y + 27, 3, 2, ORO); r(c, x + 21, y + 27, 2, 1, ORO_LUZ);
}
