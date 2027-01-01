// El fondo del inicio: la banda en una azotea, de noche, con el Banco del Pan enfrente.
// Lo quieto se pinta una vez por tamaño; en cada cuadro solo van los reflectores, las estrellas y la luz de la antena.
import { drawItemIcon } from '../../game/itemArt';
import { aro, disco, r, TINTA, type Pincel } from '../../game/sala/pincel';
import { guardada, suerte } from './telon';

/** Cuántos puntos mide el piso de la azotea, desde la orilla de abajo. Ahí se para la banda. */
export const PISO = 38;
const PRETIL = 20, PIES = 31;
/** Ancho del banco y sus cuatro azules, de la luz a la sombra. */
const ANCHO = 152, AZUL = ['#eef2ff', '#b9c5f0', '#8492cf', '#525d9e'], LETRERO = 'BANCO DEL PAN';

// ---- Pinceles de este dibujo
/** En qué orden se prenden los puntos de cada cuadro de cuatro por cuatro. */
const PUNTOS = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], orden = (x: number, y: number) => (PUNTOS[(y & 3) * 4 + (x & 3)] + .5) / 16;
/** De un color al que sigue, con puntos cada vez más juntos. De arriba abajo, o de izquierda a derecha si es `deLado`. */
function trama(c: Pincel, x0: number, y0: number, w: number, h: number, colores: string[], deLado = false) {
  const n = colores.length - 1, largo = deLado ? w : h, ancho = deLado ? h : w;
  // Renglón por renglón: primero su color entero y encima los puntos del que sigue. Así cuesta casi la mitad que punto por punto.
  for (let j = 0; j < largo; j++) {
    const p = Math.min(n - .001, j / largo * n), k = Math.floor(p), va = p - k; if (deLado) r(c, x0 + j, y0, 1, h, colores[k]); else r(c, x0, y0 + j, w, 1, colores[k]);
    c.fillStyle = colores[k + 1]; for (let i = 0; i < ancho; i++) if (deLado) { if (va > orden(j, i)) c.fillRect(x0 + j, y0 + i, 1, 1); } else if (va > orden(i, j)) c.fillRect(x0 + i, y0 + j, 1, 1);
  }
}
/** Un solo color que va cubriendo: `de` y `a` dicen cuánto tapa arriba y abajo, de 0 a 1. */
function vela(c: Pincel, x0: number, y0: number, w: number, h: number, color: string, de: number, a: number) {
  c.fillStyle = color; for (let j = 0; j < h; j++) { const p = de + (a - de) * j / h; for (let i = 0; i < w; i++) if (p > orden(i, j)) c.fillRect(x0 + i, y0 + j, 1, 1); }
}
/** Resplandor alrededor de un punto. */
function resplandor(c: Pincel, cx: number, cy: number, R: number, color: string, fuerza: number, achata = 1) {
  const alto = Math.round(R * achata); c.fillStyle = color;
  for (let j = -alto; j <= alto; j++) for (let i = -R; i <= R; i++) if ((1 - Math.hypot(i, j / achata) / R) * fuerza > orden(cx + i, cy + j)) c.fillRect(cx + i, cy + j, 1, 1);
}
function raya(c: Pincel, x0: number, y0: number, x1: number, y1: number, color: string, g = 1) {
  const n = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  for (let i = 0; i <= n; i++) r(c, Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), g, g, color);
}
/** Triángulo de luz desde `(x, y)`, renglón por renglón. */
function rayo(c: Pincel, x: number, y: number, angulo: number, abre: number, color: string) {
  const izq = 1 / Math.tan(angulo - abre), der = 1 / Math.tan(angulo + abre);
  for (let j = y; j >= 0; j--) { const a = Math.round(x + (j - y) * izq) - 1, b = Math.round(x + (j - y) * der) + 2; r(c, Math.min(a, b), j, Math.abs(b - a), 1, color); }
}
function brillo(c: Pincel, x: number, y: number, k: number) { const n = k > .66 ? 3 : k > .33 ? 2 : 1; r(c, x - n + 1, y, n * 2 - 1, 1, '#fff9dc'); r(c, x, y - n + 1, 1, n * 2 - 1, '#fff9dc'); }
const LETRA: Record<string, string> = { A: '.##.|#..#|####|#..#|#..#', B: '###.|#..#|###.|#..#|###.', C: '.###|#...|#...|#...|.###', D: '###.|#..#|#..#|#..#|###.', E: '####|#...|###.|#...|####', L: '#...|#...|#...|#...|####', N: '#..#|##.#|#.##|#..#|#..#', O: '.##.|#..#|#..#|#..#|.##.', P: '###.|#..#|###.|#...|#...', ' ': '..|..|..|..|..' };
/** Letras de dos puntos de grueso, centradas en `cx`. */
function rotulo(c: Pincel, cx: number, y: number, texto: string, color: string) {
  let x = cx - [...texto].reduce((n, l) => n + LETRA[l].indexOf('|') * 2 + 2, -2) / 2;
  for (const l of texto) { const filas = LETRA[l].split('|'); filas.forEach((fila, j) => { for (let i = 0; i < fila.length; i++) if (fila[i] === '#') r(c, x + i * 2, y + j * 2, 2, 2, color); }); x += filas[0].length * 2 + 2; }
}

// ---- Lo que no se mueve
/** Una fila de edificios. `luces`: los dos colores de sus ventanas; `cuantas`, de 0 a 1, las que están apagadas. */
function edificios(c: Pincel, w: number, base: number, alto: number, semilla: number, color: string, filo: string, luces: [string, string]) {
  for (let x = -4, i = 0; x < w; i++) {
    const a = 12 + Math.floor(suerte(i, semilla) * 15), h = Math.round(alto * (.45 + suerte(i, semilla + 1) * .55)), techo = suerte(i, semilla + 2);
    r(c, x, base - h, a, h, color); r(c, x, base - h, a, 1, filo); r(c, x, base - h, 1, h, filo);
    if (techo > .62) r(c, x + (a >> 1), base - h - 7, 1, 7, color); else if (techo < .22) { r(c, x + 3, base - h - 4, 6, 4, color); r(c, x + 3, base - h - 4, 6, 1, filo); }
    for (let y = base - h + 4; y < base - 2; y += 5) for (let m = x + 3; m < x + a - 2; m += 4) if (suerte(m, y) > .52) r(c, m, y, 2, 2, luces[suerte(y, m) > .3 ? 0 : 1]);
    x += a + Math.floor(suerte(i, semilla + 3) * 2);
  }
}
function iglesia(c: Pincel, x: number, base: number) {
  const y = base - 62; r(c, x, y, 22, 62, '#33225f'); disco(c, x + 11, y, 11, '#33225f'); r(c, x + 10, y - 20, 2, 10, '#33225f'); r(c, x + 8, y - 17, 6, 1, '#33225f');
  for (let i = 0; i < 11; i++) r(c, x + 1 + i, y - Math.round(Math.sqrt(121 - (11 - i) ** 2)), 1, 2, '#6a4a9a');
  for (const d of [4, 13]) { r(c, x + d, y + 10, 5, 9, '#ffb45a'); r(c, x + d + 1, y + 9, 3, 1, '#ffb45a'); }
}
/** El Banco del Pan, alumbrado desde abajo. `y`: dónde termina, detrás del pretil. */
function banco(c: Pincel, cx: number, y: number) {
  const x = cx - ANCHO / 2, [luz, claro, medio, sombra] = AZUL;
  for (let j = 0; j < 28; j++) {
    const m = Math.round((ANCHO / 2 + 5) * (j + 1) / 28), fila = y - 103 + j; r(c, cx - m, fila, m * 2, 1, j ? claro : luz); if (j > 3) r(c, cx - m + 5, fila, Math.max(0, m * 2 - 10), 1, sombra);
    r(c, cx - m, fila, 2, 1, luz); r(c, cx + m - 2, fila, 2, 1, medio);
  }
  r(c, x - 6, y - 75, ANCHO + 12, 3, luz); r(c, x - 6, y - 72, ANCHO + 12, 1, medio);
  r(c, x, y - 71, ANCHO, 16, claro); vela(c, x, y - 71, ANCHO, 16, luz, .1, .9); r(c, x, y - 55, ANCHO, 2, sombra); rotulo(c, cx, y - 68, LETRERO, '#27306e');
  drawItemIcon(c, cx - 12, y - 99, 'el_pan_dorado', 24);
  r(c, x + 3, y - 53, ANCHO - 6, 53, '#262a66'); vela(c, x + 3, y - 40, ANCHO - 6, 40, '#5a3f8e', 0, 1);
  for (let i = 0; i < 8; i++) {
    const X = Math.round(x + 4 + i * (ANCHO - 20) / 7); r(c, X - 1, y - 53, 14, 3, claro); trama(c, X, y - 50, 12, 50, [claro, luz, claro, medio, sombra], true);
    for (const k of [3, 7]) r(c, X + k, y - 49, 1, 49, medio); vela(c, X, y - 22, 12, 22, '#ffe3a8', 0, .85);
    if (i < 7 && i !== 3) { const v = X + 14; r(c, v, y - 42, 4, 22, '#ffc95a'); r(c, v, y - 42, 4, 1, '#fff0b8'); r(c, v, y - 32, 4, 1, '#8a4a3a'); }
  }
}
function suelo(c: Pincel, w: number, h: number, cx: number, y: number) {
  r(c, 0, y, w, PRETIL, '#4b3a74'); r(c, 0, y - 2, w, 4, '#8f7fc4'); r(c, 0, y - 2, w, 1, '#c9bdf2'); r(c, 0, y + 2, w, 1, '#2a1d4c'); vela(c, 0, y + 8, w, 12, '#2f2355', 0, .9);
  for (let x = 14; x < w; x += 37) { r(c, x, y + 3, 1, 17, '#3a2b60'); r(c, x + 1, y + 3, 1, 17, '#5b4a88'); }
  const piso = y + PRETIL; trama(c, 0, piso, w, h - piso, ['#8a3f66', '#74365f', '#5b2b55', '#3f1f45', '#2a1636']); r(c, 0, piso, w, 1, '#b65a7c');
  for (let j = piso + 9, k = 9; j < h; j += k, k += 4) r(c, 0, j, w, 1, '#4f2550');
  for (let i = -Math.ceil(w / 64) - 1; i <= Math.ceil(w / 64) + 1; i++) raya(c, cx + i * 32, piso + 1, cx + i * 58, h, '#4f2550');
  c.save(); c.beginPath(); c.rect(0, piso + 1, w, h); c.clip(); resplandor(c, cx, h - PIES + 2, 74, '#a9527a', .7, .26); c.restore();
}
/** El tinaco sobre su base de ladrillo, con su tubo. */
function tinaco(c: Pincel, x: number, y: number) {
  r(c, x + 2, y - 15, 44, 15, '#6b4a72'); for (let j = 0; j < 15; j += 5) for (let i = (j % 2) * 5; i < 44; i += 11) r(c, x + 2 + i, y - 15 + j, Math.min(10, 44 - i), 4, '#8a5a78');
  r(c, x, y - 18, 48, 4, '#9a8fd0'); r(c, x, y - 18, 48, 1, '#cfc8f5'); r(c, x, y - 14, 48, 1, '#2a1d4c');
  trama(c, x + 4, y - 62, 40, 44, ['#2b2a55', '#4b4f92', '#34366e', '#1b1a3e', '#100e28', '#0c0a20', '#1e1c48'], true); for (const k of [53, 43, 33, 24]) { r(c, x + 3, y - k, 42, 2, '#15133a'); r(c, x + 6, y - k, 12, 1, '#6a70c0'); }
  for (let j = 0; j < 9; j++) { const m = Math.round(20 - j * 1.9); r(c, x + 24 - m, y - 63 - j, m * 2, 1, j ? '#26254f' : '#12102e'); r(c, x + 24 - m, y - 63 - j, Math.round(m * .7), 1, '#5259a6'); }
  r(c, x + 18, y - 75, 12, 4, '#1b1a3e'); r(c, x + 18, y - 75, 12, 1, '#7a82d8'); r(c, x + 46, y - 24, 3, 24, '#c98a5a'); r(c, x + 46, y - 24, 1, 24, '#f0bc84'); r(c, x + 43, y - 24, 6, 3, '#c98a5a');
}
function antena(c: Pincel, x: number, pretil: number) {
  r(c, x, pretil - 46, 2, 60, '#b9c5f0'); r(c, x + 1, pretil - 46, 1, 60, '#525d9e');
  for (const [dy, a] of [[44, 13], [38, 17], [32, 21], [26, 25]]) for (const [k, color] of [[0, '#dfe6ff'], [1, '#525d9e']] as const) r(c, x - (a >> 1), pretil - dy + k, a + 2, 1, color);
  for (const d of [20, -18]) raya(c, x + 1, pretil - 18, x + d, pretil + PRETIL, '#525d9e');
}
/** La caja de madera con la cuerda y el gancho. */
function caja(c: Pincel, x: number, y: number) {
  r(c, x - 1, y - 21, 42, 22, TINTA); r(c, x, y - 20, 40, 20, '#9a5a3c'); for (let j = 0; j < 3; j++) { r(c, x, y - 20 + j * 7, 40, 1, '#d08a54'); r(c, x, y - 15 + j * 7, 40, 1, '#5f3230'); } r(c, x, y - 20, 3, 20, '#c07a4a'); r(c, x + 37, y - 20, 3, 20, '#6b3a34');
  aro(c, x + 12, y - 27, 8, 3, '#e8d3a0', .8); aro(c, x + 12, y - 25, 8, 2, '#a88a5a', .8); raya(c, x + 19, y - 24, x + 27, y - 8, '#e8d3a0', 2);
  r(c, x + 24, y - 8, 8, 2, '#dfe6ff'); r(c, x + 24, y - 11, 2, 4, '#dfe6ff'); r(c, x + 30, y - 11, 2, 4, '#dfe6ff');
}

/** `sinCaja`: en los días de la Rosca ese lugar es de la charola, que trae su propio huacal. */
export function pintaAzotea(c: Pincel, w: number, h: number, t: number, sinCaja = false) {
  const cx = Math.round(w / 2), pretil = h - PISO - PRETIL, antenaX = w - 24;
  // En pantallas altas sobra cielo: crecen los edificios del fondo y la luna baja un poco.
  const sobra = Math.max(0, h - 250), lejos = Math.round(64 + sobra * .5);
  c.drawImage(guardada(`azotea|${w}|${h}|${sinCaja}`, w, h, q => {
    trama(q, 0, 0, w, pretil, ['#0b0a2b', '#12103f', '#1d1858', '#33206f', '#57297f', '#8a3885', '#c2507f']);
    for (let i = 0; i < w * .28; i++) r(q, Math.round(suerte(i, 1) * w), Math.round(suerte(i, 2) * (pretil - 63)), 1, 1, i % 4 ? '#8f8fd6' : '#fff3d8');
    resplandor(q, cx, pretil - 40, 118, '#7a4a9e', .5, .78);
    const lx = w - 30, ly = h > 210 ? 66 + Math.round(sobra * .2) : 36; resplandor(q, lx, ly, 44, '#4a3b9a', .55); disco(q, lx, ly, 19, '#f5e6c4'); disco(q, lx - 2, ly - 2, 16, '#fff6dd'); for (const [x, y, R] of [[-6, -5, 4], [6, 4, 5], [-3, 8, 3], [7, -8, 2]]) disco(q, lx + x, ly + y, R, '#ecd6ac');
    edificios(q, w, pretil, lejos, 11, '#4a2a78', '#61368a', ['#a65a94', '#7d4590']); iglesia(q, 12, pretil); edificios(q, w, pretil, 42, 31, '#251a50', '#3a2a6c', ['#ffc95a', '#ff8f5a']);
    banco(q, cx, pretil); suelo(q, w, h, cx, pretil); tinaco(q, 5, pretil + PRETIL + 4); antena(q, antenaX, pretil); if (!sinCaja) caja(q, w - 50, pretil + PRETIL + 4);
  }), 0, 0);
  for (let i = 0; i < 9; i++) if (Math.sin(t * .6 + i * 2.1) > .2) brillo(c, Math.round(suerte(i, 71) * w), Math.round(suerte(i, 72) * (pretil - 69)), Math.abs(Math.sin(t * 1.4 + i)));
  for (const lado of [-1, 1]) {
    const x = cx + lado * 70, y = pretil - 77, angulo = -Math.PI / 2 + lado * .5 + Math.sin(t * .5 + lado) * .42;
    for (const [abre, color] of [[.14, '#cfdcff14'], [.085, '#dfe8ff1c'], [.035, '#ffffff22']] as const) rayo(c, x, y, angulo, abre, color);
    r(c, x - 4, y - 1, 8, 4, '#27306e'); r(c, x - 3, y - 3, 6, 3, '#ffffff');
  }
  if (Math.sin(t * 3) > 0) { disco(c, antenaX + 1, pretil - 47, 5, '#ff4a5a44'); r(c, antenaX, pretil - 48, 2, 2, '#ff6a7a'); }
}
