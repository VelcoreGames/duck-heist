// La pared del fondo: qué cuelga en cada piso y cómo se mueve. Se pinta aparte del suelo porque
// tiene vida (cajeros, hornos, monitores) y se repinta ocho veces por segundo.
import { RoomType, TILE_DOOR, TILE_SIZE as T } from '../constants';
import { pintaCartelPared } from '../../sebusca/cartel';
import { PALETAS, type Paleta } from './paletas';
import { letras, r, TINTA, type Pincel } from './pincel';
import type { DatosSala } from './suelo';
import { PIEZAS_TREN } from '../../tren/pinta/piezas';

/** Colores, piso, cuadro, si hay alarma y número de la pieza en la pared (para que dos iguales no vayan a la par). */
interface Datos { p: Paleta; t: number; f: number; al: boolean; i: number }
type Pinta = (c: Pincel, x: number, q: Datos) => void;

const CAJERO = ['...ooooo...', '..owwwwwo..', '.ovvvvvvvo.', '.ogggggggo.', '.owkwwwkwo.', '.owwbbbwwo.', '..owbbbwo..', '.ottttttto.', 'otttytttto.'];
const PC = { o: TINTA, w: '#fff7ea', v: '#2f8f63', g: '#46b581', k: TINTA, b: '#f08c2e', t: '#7a4a86', y: '#ffd45e' };
const POLLO = ['..yyy..', '.yyyyy.', '.ykyky.', '.yybyy.', '..yyy..', '.rrrrr.'];
const PP = { y: '#ffcf3e', k: TINTA, b: '#ef8330', r: '#c8324a' };
const hogaza = (c: Pincel, x: number, y: number) => {
  r(c, x + 1, y, 9, 1, '#f4c67c'); r(c, x, y + 1, 11, 4, '#d9954a'); r(c, x + 1, y + 1, 8, 1, '#efb566'); r(c, x, y + 4, 11, 1, '#a9662c'); r(c, x + 3, y + 1, 1, 2, '#fbe2b0'); r(c, x + 6, y + 1, 1, 2, '#fbe2b0'); };
const baguet = (c: Pincel, x: number, y: number, w = 17) => {
  r(c, x + 1, y, w - 2, 1, '#f4c67c'); r(c, x, y + 1, w, 2, '#d9954a'); r(c, x + 1, y + 3, w - 2, 1, '#a9662c'); for (let i = 3; i < w - 2; i += 4) r(c, x + i, y + 1, 1, 1, '#fbe2b0'); };
const concha = (c: Pincel, x: number, y: number, col: string, l: string) => { r(c, x + 1, y, 5, 1, l); r(c, x, y + 1, 7, 2, col); r(c, x + 2, y + 1, 1, 2, l); r(c, x + 4, y + 1, 1, 2, l); r(c, x, y + 3, 7, 1, '#a9662c'); };
/** Lámpara de pared. Con alarma se pone roja y parpadea, menos en el último piso. */
function lampara(c: Pincel, cx: number, y: number, { p, t, f, al, i }: Datos) {
  const roja = al && t !== 5 && Math.floor(f / 14 + i) % 2 === 0;
  r(c, cx - 5, y - 1, 10, 3, TINTA); r(c, cx - 4, y, 8, 1, p.filo); r(c, cx - 4, y + 2, 8, 6, TINTA);
  r(c, cx - 3, y + 2, 6, 5, roja ? '#ff5a5f' : '#fff3c4'); r(c, cx - 2, y + 3, 4, 2, '#fffdf0');
}
const CIFRAS = ['.#.##..#..#.###', '##...#.#.#..###', '##...#.#...###.', '#.##.####..#..#', '####..##...###.', '.###..####.####'];

const PIEZAS = {
  luz: { ancho: 1, pinta: (c, x, q) => {
    if (q.t === 2 || q.t === 3) { r(c, x + 15, 5, 2, 6, TINTA); lampara(c, x + 16, 11, q); } else { r(c, x + 10, 5, 12, 25, q.p.caraS); r(c, x + 11, 5, 9, 25, q.p.caraL); r(c, x + 13, 6, 1, 22, q.p.cara); r(c, x + 17, 6, 1, 22, q.p.cara); lampara(c, x + 16, 10, q); }
  } },
  camara: { ancho: 1, pinta: (c, x, { f }) => {
    r(c, x + 9, 9, 3, 7, TINTA); r(c, x + 11, 11, 13, 7, TINTA); r(c, x + 12, 12, 11, 5, '#dfe6ea'); r(c, x + 12, 15, 11, 2, '#9fb0b8'); r(c, x + 22, 12, 3, 5, '#24324a');
    r(c, x + 14, 13, 2, 2, (f >> 4) % 2 ? '#ff4d57' : '#7a2430');
  } },
  reloj: { ancho: 1, pinta: (c, x, { p }) => {
    c.fillStyle = TINTA; c.beginPath(); c.arc(x + 16, 15.5, 9, 0, 7); c.fill(); c.fillStyle = p.filo; c.beginPath(); c.arc(x + 16, 15.5, 8, 0, 7); c.fill(); c.fillStyle = '#fffaf0';
    c.beginPath(); c.arc(x + 16, 15.5, 6, 0, 7); c.fill(); r(c, x + 15, 11, 1, 5, TINTA); r(c, x + 16, 15, 4, 1, TINTA);
  } },
  caja: { ancho: 2, pinta: (c, x, { p, f, al, i }) => {
    r(c, x + 7, 5, 50, 22, TINTA); r(c, x + 8, 6, 48, 20, p.filo); r(c, x + 8, 6, 48, 1, '#ffe6a0'); r(c, x + 10, 8, 44, 15, al ? '#8a7048' : '#ffe2a0');
    r(c, x + 10, 8, 44, 3, al ? '#6e5836' : '#f2c878'); r(c, x + 13, 12, 7, 6, '#c08a4a'); r(c, x + 14, 13, 5, 1, '#fff7ea'); r(c, x + 14, 15, 4, 1, '#fff7ea');
    r(c, x + 45, 11, 6, 8, '#a86a3c'); hogaza(c, x + 43, 17); if (!al) letras(c, x + 26, 12 + ((f >> 5) + i) % 2, CAJERO, PC);
    else { r(c, x + 10, 8, 44, 9, '#9aa4c2'); for (let j = 9; j < 17; j += 2) r(c, x + 10, j, 44, 1, '#77819f'); r(c, x + 10, 16, 44, 1, TINTA); if ((f + i * 40) % 160 < 130) { r(c, x + 27, 18, 11, 5, '#fff7ea'); r(c, x + 29, 19, 2, 3, TINTA); r(c, x + 34, 19, 2, 3, TINTA); } }
    for (const b of [22, 41]) r(c, x + b, 8, 1, 15, '#c98f2e'); r(c, x + 4, 22, 56, 6, TINTA); r(c, x + 5, 23, 54, 2, '#d49a5e'); r(c, x + 5, 25, 54, 2, '#8f5a35');
  } },
  cartel: { ancho: 2, pinta: (c, x, { p }) => {
    r(c, x + 12, 6, 40, 20, TINTA); r(c, x + 13, 7, 38, 18, p.filo); r(c, x + 15, 9, 34, 14, '#c8324a'); r(c, x + 15, 9, 34, 2, '#dd5468'); hogaza(c, x + 27, 13);
    r(c, x + 20, 20, 24, 1, '#fff3d8'); r(c, x + 18, 14, 5, 1, '#fff3d8'); r(c, x + 42, 14, 5, 1, '#fff3d8');
  } },
  monitores: { ancho: 2, pinta: (c, x, { f, al }) => {
    r(c, x + 5, 5, 54, 22, TINTA); r(c, x + 6, 6, 52, 20, '#2b3a44');
    for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) { const X = x + 8 + a * 17, Y = 7 + b * 9, n = (a + b * 3 + (f >> 6)) % 5; r(c, X, Y, 15, 8, TINTA); r(c, X + 1, Y + 1, 13, 6, al ? ((f >> 3) + a) % 2 ? '#a3203a' : '#6e1730' : '#2f7f86'); if (al) { r(c, X + 7, Y + 2, 1, 3, '#ffe9d0'); r(c, X + 7, Y + 6, 1, 1, '#ffe9d0'); } else if (n === 0) letras(c, X + 4, Y + 1, POLLO, PP); else { r(c, X + 2, Y + 5, 11, 1, '#57b8b8'); r(c, X + 3 + n * 2, Y + 3, 3, 2, '#8fe0da'); } }
  } },
  tablero: { ancho: 2, pinta: (c, x) => {
    r(c, x + 6, 5, 52, 22, TINTA); r(c, x + 7, 6, 50, 20, '#8a5632'); r(c, x + 9, 8, 46, 16, '#c99762'); r(c, x + 12, 8, 13, 16, '#fff3d8'); r(c, x + 14, 9, 9, 1, '#c8324a');
    letras(c, x + 15, 12, POLLO, PP); r(c, x + 14, 20, 9, 1, TINTA); r(c, x + 14, 22, 6, 1, '#a98b6b'); r(c, x + 30, 9, 9, 7, '#dff1f0'); r(c, x + 31, 11, 6, 1, '#57878c');
    r(c, x + 42, 13, 10, 8, '#ffe08a'); r(c, x + 43, 15, 7, 1, '#a9791f'); r(c, x + 43, 17, 5, 1, '#a9791f'); for (let q = 0; q < 14; q++) r(c, x + 25 + q, 13 - (q >> 2), 1, 1, '#c8324a');
    r(c, x + 18, 7, 2, 2, '#c8324a'); r(c, x + 34, 8, 2, 2, '#234e9c'); r(c, x + 46, 12, 2, 2, '#c8324a');
  } },
  persiana: { ancho: 2, pinta: (c, x, { f, al }) => {
    r(c, x + 7, 5, 50, 21, TINTA); r(c, x + 8, 6, 48, 19, '#dfe6ea'); r(c, x + 10, 8, 44, 15, al ? '#3a4d58' : '#bfeaf2');
    if (!al) { const m = (f >> 2) % 90; letras(c, x + 6 + Math.min(44, m), 12, CAJERO.slice(0, 9), { ...PC, v: '#234e9c', g: '#2f62b8' }); }
    for (let j = 9; j < 23; j += 3) r(c, x + 10, j, 44, 1, '#f4fbfb'); r(c, x + 31, 8, 2, 15, '#dfe6ea'); r(c, x + 5, 25, 54, 2, TINTA); r(c, x + 6, 25, 52, 1, '#a9bcc2');
  } },
  estante: { ancho: 2, pinta: (c, x) => {
    r(c, x + 4, 4, 56, 26, TINTA); r(c, x + 5, 5, 54, 24, '#7a4a30'); r(c, x + 7, 6, 50, 9, '#4a2b20'); r(c, x + 7, 17, 50, 10, '#4a2b20'); r(c, x + 5, 15, 54, 2, '#b87a4a');
    r(c, x + 5, 27, 54, 2, '#b87a4a'); hogaza(c, x + 9, 10); hogaza(c, x + 21, 10); hogaza(c, x + 33, 10); baguet(c, x + 41, 7, 15); baguet(c, x + 42, 11, 14); baguet(c, x + 9, 19);
    baguet(c, x + 9, 23); baguet(c, x + 27, 23); hogaza(c, x + 30, 18); hogaza(c, x + 45, 22);
  } },
  costales: { ancho: 2, pinta: (c, x) => {
    const s = (X: number, Y: number) => { r(c, X, Y + 1, 18, 9, TINTA); r(c, X + 1, Y, 16, 11, TINTA); r(c, X + 1, Y + 1, 16, 9, '#efe0bd'); r(c, X + 1, Y + 1, 16, 2, '#fff6e0'); r(c, X + 1, Y + 8, 16, 2, '#c9b38a'); r(c, X + 6, Y + 4, 6, 3, '#c8324a'); r(c, X + 2, Y + 3, 1, 5, '#d8c49c'); };
    s(x + 5, 20); s(x + 23, 20); s(x + 41, 20); s(x + 14, 11); s(x + 32, 11);
  } },
  cortina: { ancho: 2, pinta: (c, x) => {
    r(c, x + 6, 4, 52, 26, TINTA); r(c, x + 7, 5, 50, 24, '#97a3b5'); for (let j = 6; j < 25; j += 3) { r(c, x + 7, j, 50, 1, '#c3ccd8'); r(c, x + 7, j + 2, 50, 1, '#6e7a8e'); }
    for (let q = 0; q < 50; q++) { const am = ((q >> 2) & 1) === 0; r(c, x + 7 + q, 25, 1, 4, am ? '#f2c234' : TINTA); } r(c, x + 27, 21, 10, 2, TINTA);
  } },
  horno: { ancho: 2, pinta: (c, x, { f }) => {
    const v = (f >> 3) % 3; r(c, x + 5, 4, 54, 26, TINTA); r(c, x + 6, 5, 52, 24, '#b0604a');
    for (let j = 0; j < 5; j++) for (let q = 0; q < 7; q++) r(c, x + 6 + q * 8 + (j & 1) * 4 - (q === 6 && (j & 1) ? 4 : 0), 5 + j * 5, 7, 4, (q + j) % 3 ? '#c4745a' : '#a4533f');
    r(c, x + 15, 9, 34, 19, TINTA); r(c, x + 18, 7, 28, 3, TINTA); r(c, x + 17, 11, 30, 15, '#5a1a18'); r(c, x + 17, 19, 30, 7, '#d9531e'); r(c, x + 17, 22, 30, 4, '#ff9a2e');
    for (let q = 0; q < 6; q++) { const h = 3 + (q * 5 + v * 3) % 6; r(c, x + 18 + q * 5, 22 - h, 3, h, '#ff9a2e'); r(c, x + 19 + q * 5, 23 - (h >> 1), 1, h >> 1, '#ffe27a'); }
    hogaza(c, x + 20, 20); hogaza(c, x + 33, 20); r(c, x + 13, 26, 38, 3, TINTA); r(c, x + 14, 27, 36, 1, '#8d94a8');
  } },
  utensilios: { ancho: 2, pinta: (c, x) => {
    r(c, x + 5, 8, 54, 2, TINTA); r(c, x + 6, 8, 52, 1, '#c3ccd8'); r(c, x + 11, 10, 1, 4, TINTA); c.fillStyle = TINTA; c.beginPath(); c.arc(x + 11.5, 18, 6, 0, 7); c.fill();
    c.fillStyle = '#5d6780'; c.beginPath(); c.arc(x + 11.5, 18, 5, 0, 7); c.fill(); r(c, x + 9, 15, 3, 1, '#97a3b5'); r(c, x + 23, 10, 2, 9, '#d49a5e'); r(c, x + 21, 18, 6, 6, TINTA);
    r(c, x + 22, 18, 4, 5, '#c3ccd8'); r(c, x + 33, 10, 2, 5, TINTA); r(c, x + 31, 15, 6, 9, '#c3ccd8'); r(c, x + 33, 15, 2, 9, '#7a3b32'); r(c, x + 44, 10, 2, 3, '#8f5a35');
    r(c, x + 42, 13, 6, 12, TINTA); r(c, x + 43, 13, 4, 11, '#d49a5e'); r(c, x + 43, 13, 1, 11, '#efb566'); r(c, x + 44, 25, 2, 2, '#8f5a35'); r(c, x + 53, 10, 1, 9, TINTA);
    r(c, x + 51, 18, 5, 5, '#e0a13c');
  } },
  charolas: { ancho: 2, pinta: (c, x) => {
    r(c, x + 5, 4, 54, 26, TINTA); r(c, x + 6, 5, 52, 24, '#97a3b5'); r(c, x + 8, 6, 48, 9, '#3a2a35'); r(c, x + 8, 17, 48, 10, '#3a2a35'); r(c, x + 6, 15, 52, 2, '#dfe6ea');
    r(c, x + 6, 27, 52, 2, '#dfe6ea');
    for (let q = 0; q < 5; q++) { const a = [['#ef8fa8', '#ffc6d2'], ['#f2cd5a', '#ffeaa0'], ['#8f5a3c', '#b98058']][q % 3], b = [['#f2cd5a', '#ffeaa0'], ['#8f5a3c', '#b98058'], ['#ef8fa8', '#ffc6d2']][q % 3]; concha(c, x + 10 + q * 9, 11, a[0], a[1]); concha(c, x + 10 + q * 9, 23, b[0], b[1]); }
  } },
  cajitas: { ancho: 2, pinta: (c, x, { i }) => {
    r(c, x + 4, 4, 56, 26, TINTA);
    for (let a = 0; a < 6; a++) for (let b = 0; b < 3; b++) { const X = x + 5 + a * 9, Y = 5 + b * 8, ab = (a * 7 + b * 5 + i) % 11 === 0; r(c, X, Y, 9, 8, TINTA); r(c, X, Y, 8, 7, ab ? '#2a2145' : '#8f96bd'); if (ab) { r(c, X + 1, Y + 3, 6, 3, '#f2b93a'); r(c, X + 1, Y + 3, 6, 1, '#ffe79a'); } else { r(c, X, Y, 8, 1, '#b9bfdf'); r(c, X, Y + 6, 8, 1, '#666d96'); r(c, X + 3, Y + 3, 2, 2, '#f2c65a'); } }
  } },
  boveda: { ancho: 2, pinta: (c, x, { f }) => {
    const cx = x + 32, cy = 17; const cir = (R: number, col: string) => { c.fillStyle = col; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.fill(); }; r(c, x + 12, 4, 40, 26, TINTA);
    r(c, x + 13, 5, 38, 24, '#6b6496'); cir(12.4, TINTA); cir(11.4, '#aab0d0'); cir(9, '#7f86ad'); cir(8, '#c5cae4'); cir(5, TINTA); cir(4, '#f2c65a'); const a = f * .01;
    for (let q = 0; q < 4; q++) { const w = a + q * Math.PI / 2; for (let d = 3; d < 8; d++) r(c, Math.round(cx + Math.cos(w) * d), Math.round(cy + Math.sin(w) * d), 1, 1, '#a9791f'); }
    for (let q = 0; q < 8; q++) { const w = q * Math.PI / 4 + .4; r(c, Math.round(cx + Math.cos(w) * 10) - 1, Math.round(cy + Math.sin(w) * 10) - 1, 2, 2, '#5a5f86'); }
  } },
  reja: { ancho: 1, pinta: (c, x) => {
    r(c, x + 3, 5, 26, 25, TINTA); r(c, x + 4, 6, 24, 23, '#2a2145');
    for (const [a, b] of [[6, 24], [14, 24], [10, 20]]) { r(c, x + a, b, 9, 4, '#e0a12c'); r(c, x + a + 1, b, 7, 1, '#ffe79a'); r(c, x + a, b + 3, 9, 1, '#a06c14'); }
    for (let q = 6; q < 28; q += 5) { r(c, x + q, 6, 2, 23, '#aab0d0'); r(c, x + q + 1, 6, 1, 23, '#6d739b'); } r(c, x + 4, 14, 24, 1, '#aab0d0');
  } },
  telon: { ancho: 1, pinta: (c, x) => {
    r(c, x + 5, 4, 22, 26, TINTA); r(c, x + 6, 5, 20, 24, '#8f2340'); for (let q = 7; q < 26; q += 4) { r(c, x + q, 5, 2, 24, '#b83a58'); r(c, x + q + 2, 5, 1, 24, '#641630'); }
    r(c, x + 4, 4, 24, 3, '#a9791f'); r(c, x + 4, 4, 24, 1, '#ffd45e'); r(c, x + 5, 19, 22, 2, '#ffd45e'); r(c, x + 15, 21, 2, 4, '#ffd45e');
  } },
  vitrina: { ancho: 2, pinta: (c, x, { f, i }) => {
    const g = .5 + .5 * Math.sin(f * .05 + i); r(c, x + 6, 4, 52, 26, TINTA); r(c, x + 7, 5, 50, 24, '#ffd45e'); r(c, x + 9, 7, 46, 17, '#3f58a8'); c.globalAlpha = .35 + g * .3;
    r(c, x + 16, 8, 32, 15, '#ffe79a'); c.globalAlpha = 1; r(c, x + 21, 12, 22, 1, '#fff2b8'); r(c, x + 19, 13, 26, 6, '#ffc93a'); r(c, x + 20, 13, 22, 2, '#ffe88a');
    r(c, x + 19, 18, 26, 1, '#b97a14'); for (let q = 23; q < 43; q += 5) r(c, x + q, 13, 2, 3, '#fff7d6'); r(c, x + 15, 19, 34, 3, '#8f2340'); r(c, x + 15, 19, 34, 1, '#b83a58');
    r(c, x + 11, 8, 2, 9, '#c9dcff'); r(c, x + 14, 8, 1, 5, '#c9dcff'); r(c, x + 7, 24, 50, 5, '#a9791f'); r(c, x + 7, 24, 50, 1, '#ffe79a');
  } },
  retrato: { ancho: 2, pinta: (c, x) => {
    r(c, x + 14, 4, 36, 26, TINTA); r(c, x + 15, 5, 34, 24, '#ffd45e'); r(c, x + 15, 27, 34, 2, '#a9791f'); r(c, x + 18, 8, 28, 18, '#5a1a34'); r(c, x + 24, 13, 16, 13, '#ffcf3e');
    r(c, x + 26, 11, 12, 2, '#ffcf3e'); r(c, x + 25, 6, 14, 5, TINTA); r(c, x + 22, 10, 20, 2, TINTA); r(c, x + 25, 9, 14, 1, '#c8324a'); r(c, x + 27, 15, 3, 1, TINTA);
    r(c, x + 34, 15, 3, 1, TINTA); r(c, x + 28, 16, 2, 2, TINTA); r(c, x + 34, 16, 2, 2, TINTA); r(c, x + 29, 19, 6, 3, '#ef8330');
  } },
  elevador: { ancho: 1, pinta: (c, x, { p, t }) => {
    r(c, x + 3, 5, 26, 27, TINTA); r(c, x + 4, 6, 24, 26, p.filo); r(c, x + 6, 14, 20, 18, TINTA); r(c, x + 7, 15, 8, 17, '#c3ccd8'); r(c, x + 17, 15, 8, 17, '#c3ccd8');
    r(c, x + 7, 15, 2, 17, '#e6ecf4'); r(c, x + 17, 15, 2, 17, '#e6ecf4'); r(c, x + 14, 15, 1, 17, '#8d94a8'); r(c, x + 24, 15, 1, 17, '#8d94a8');
    r(c, x + 11, 6, 10, 8, TINTA); for (let k = 0; k < 15; k++) if (CIFRAS[t][k] === '#') r(c, x + 14 + k % 3, 8 + Math.floor(k / 3), 1, 1, '#ffd45e');
  } },
  ...PIEZAS_TREN,
} satisfies Record<string, { ancho: number; pinta: Pinta }>;

export type Pieza = keyof typeof PIEZAS;
export const ANCHO = Object.fromEntries(Object.entries(PIEZAS).map(([k, v]) => [k, v.ancho])) as Record<Pieza, number>;
/** Orden de cada piso, del centro hacia afuera. */
const ORDEN: Pieza[][] = [
  ['luz', 'caja', 'luz', 'caja', 'luz', 'cartel', 'luz', 'caja', 'luz', 'caja', 'luz'],
  ['luz', 'monitores', 'camara', 'persiana', 'luz', 'tablero', 'luz', 'monitores', 'camara', 'persiana', 'luz'],
  ['luz', 'estante', 'luz', 'costales', 'cortina', 'luz', 'estante', 'luz', 'costales', 'luz'],
  ['luz', 'horno', 'luz', 'charolas', 'utensilios', 'luz', 'horno', 'luz', 'charolas', 'luz'],
  ['luz', 'cajitas', 'reja', 'boveda', 'luz', 'cajitas', 'reja', 'cajitas', 'luz', 'boveda', 'reja'],
  ['telon', 'vitrina', 'telon', 'retrato', 'telon', 'vitrina', 'telon', 'retrato', 'telon', 'vitrina', 'telon'],
  // Los cuatro tramos del tren: ventanas, y entre una y otra lo suyo.
  ['luz', 'ventana', 'repisa', 'ventana', 'luz', 'ventana', 'repisa', 'ventana', 'luz', 'ventana'],
  ['luz', 'ventana', 'portaequipaje', 'ventana', 'luz', 'ventana', 'portaequipaje', 'ventana', 'luz', 'ventana'],
  ['luz', 'ventana', 'platos', 'ventana', 'luz', 'ventana', 'platos', 'ventana', 'luz', 'ventana'],
  ['luz', 'ventana', 'manometro', 'ventana', 'luz', 'tuberia', 'manometro', 'ventana', 'luz', 'ventana'],
];
const CENTRO: Pieza[] = ['reloj', 'camara', 'luz', 'reloj', 'luz', 'luz', 'luz', 'reloj', 'reloj', 'manometro'];
const DE_JEFE = new Set<RoomType>([RoomType.BOSS, RoomType.SUBBOSS, RoomType.MINIBOSS]);

/** El cartel de Se busca toma el lugar de la primera pieza grande a la derecha del elevador. */
const cartelEn = ({ tipo, busca }: Pick<DatosSala, 'tipo' | 'busca'>) => !!busca && tipo === RoomType.START;
/** Dónde hay ventanas del tren: por ahí se ve pasar el paisaje. */
export const ventanasDe = (sala: DatosSala) => sala.piso > 5 ? reparto(sala).filter(q => q.pieza === 'ventana').map(q => q.x) : [];
/** Qué va en la pared y dónde. En las esquinas de arriba quedan libres los corazones y el mapa. */
export function reparto({ layout, piso, tipo, busca, techo, escalera }: DatosSala) {
  const W = layout[0].length, c = (W - 1) / 2, sale: { pieza: Pieza; x: number; n: number }[] = []; let n = 0, a = 1; if (techo) return sale;
  // Contra un jefe el centro se queda libre: ahí va su barra.
  if (layout[0][c] !== TILE_DOOR && !DE_JEFE.has(tipo) && !escalera) sale.push({ pieza: tipo === RoomType.START ? piso > 5 ? 'placa' : 'elevador' : CENTRO[piso], x: c * T, n: 9 });
  for (const pieza of ORDEN[piso]) {
    const w = ANCHO[pieza]; if (a + w > c - 1) break;
    if (!(cartelEn({ tipo, busca }) && n === 2)) sale.push({ pieza, x: (c + a) * T, n });
    if (c - a - w + 1 >= 4) sale.push({ pieza, x: (c - a - w + 1) * T, n: n + 1 });
    a += w; n += 2;
  }
  return sale;
}
export const pintaPieza = (c: Pincel, pieza: Pieza, x: number, piso: number, f: number, alarma: boolean, n: number) => (PIEZAS[pieza].pinta as Pinta)(c, x, { p: PALETAS[piso], t: piso, f, al: alarma, i: n });
/** Lo que cuelga de la pared, en su estado de este cuadro. */
export function pintaPared(c: Pincel, sala: DatosSala, f: number, alarma: boolean) { for (const q of reparto(sala)) pintaPieza(c, q.pieza, q.x, sala.piso, f, alarma, q.n); if (cartelEn(sala)) pintaCartelPared(c, ((sala.layout[0].length - 1) / 2 + 2) * T, sala.busca!.nivel, sala.busca!.aspecto); }
