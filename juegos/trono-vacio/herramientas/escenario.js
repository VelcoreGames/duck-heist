// Arma las imágenes de Trono Vacío (iconos, cartel y la del enlace) con los mismos dibujos del juego. Lo abre imagenes.mjs en un navegador.
import { MUNDOS } from '/js/reglas.js';
import { dibujaBicho, lienzoBicho } from '/js/bichos.js';
import { AMBIENTES, Mundo } from '/js/mundo.js';
import { logo } from '/js/marcos.js';
import { Pix, brasa, plano, ponLuz, pinta, BAYER } from '/js/pixel.js';

const lienzo = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const METAL = { tex: 'metal' }, PIEDRA = { tex: 'piedra' };
const imagen = async (url) => { const i = new Image(); i.src = url; await i.decode(); return i; };

/** Un rey. niebla: qué tanto se pierde en lo oscuro; sus ojos siguen prendidos. */
function rey(i, esc, { niebla = 0, t = 0.4, nc = [9, 6, 11] } = {}) { ponLuz(AMBIENTES[i].luz); const id = MUNDOS[i].jefe, P = lienzoBicho(id, esc); dibujaBicho(P, id, i, t, 0, 0); P.suelta(); return { c: P.lienzo(niebla ? { niebla, nc } : null), ox: P.ox, oy: P.oy }; }

/** El trono sin dueño, con la corona en el asiento. */
function trono(esc, luz = 4) {
  ponLuz(AMBIENTES[luz].luz); const P = new Pix(Math.ceil(170 * esc), Math.ceil(236 * esc), esc, 85 * esc, 218 * esc), F = '#4b4754', O = '#a87c34', R = '#7a1822';
  P.f([[-74, -16], [-70, 0], [70, 0], [74, -16]], '#3c3842', PIEDRA); P.f([[-58, 0], [-55, 13], [55, 13], [58, 0]], '#45404b', PIEDRA);
  // respaldo: puntas de lanza alrededor de un paño rojo
  P.par((p) => { p.f([[30, 40], [31, 158], [37, 190], [43, 158], [44, 40]], F, METAL); p.f([[16, 120], [17, 172], [23, 200], [29, 168], [30, 120]], F, METAL); p.r(29, 148, 16, 5, O, METAL); });
  P.f([[-33, 46], [-33, 148], [-17, 176], [0, 184], [17, 176], [33, 148], [33, 46]], F, { ...METAL, v: 10 }); P.f([[-9, 178], [0, 212], [9, 178], [0, 168]], F, METAL); P.f([[-25, 52], [-25, 142], [-12, 164], [0, 169], [12, 164], [25, 142], [25, 52]], R, { tex: 'tela', v: 8 });
  for (const [x, a, b] of [[-14, 60, 148], [-4, 58, 160], [6, 60, 158], [16, 60, 144]]) P.u([[x, a], [x + 1, (a + b) / 2], [x, b]], 1.1);
  // la calavera que lo cuida
  P.f([[-9, 150], [-11, 160], [-7, 169], [0, 171], [7, 169], [11, 160], [9, 150], [5, 148], [4, 142], [-4, 142], [-5, 148]], '#a89a7a', { s: 1, tex: 'hueso' }); P.par((p) => p.e(4.4, 157, 2.8, 3, plano('#0a070c'))); P.par((p) => p.d(4.4, 157, brasa('#ff7a2a'), 1.8)); for (const q of [-2, 0, 2]) P.u([[q, 147], [q, 143]], 0.9);
  // asiento, brazos y frente
  P.r(-44, 12, 88, 32, F, { ...PIEDRA, v: 6 }); P.f([[-15, 13], [-15, 27], [0, 39], [15, 27], [15, 13]], plano('#08060b')); P.par((p) => p.f([[24, 15], [24, 28], [31, 37], [38, 28], [38, 15]], plano('#08060b')));
  P.f([[-41, 44], [-35, 60], [35, 60], [41, 44]], R, { tex: 'tela', v: 7 }); P.r(-46, 40, 92, 6, O, METAL);
  P.par((p) => { p.r(38, 44, 10, 36, F, METAL); p.f([[28, 76], [30, 86], [52, 84], [54, 74], [46, 72]], F, METAL); p.e(51, 79, 7, 7, O, METAL); p.d(51, 79, brasa('#ff7a2a'), 3); });
  // la corona
  P.f([[-17, 58], [-19, 78], [-11, 69], [-8, 84], [-3, 71], [0, 90], [3, 71], [8, 84], [11, 69], [19, 78], [17, 58], [0, 55]], '#d8a040', { ...METAL, v: 5 }); P.f([[-17, 57], [-17, 64], [0, 61], [17, 64], [17, 57], [0, 54]], '#b87f2c', METAL); P.f([[-3, 59.5], [0, 64], [3, 59.5], [0, 55.5]], brasa('#ff3a30'));
  return { c: P.lienzo(), ox: P.ox, oy: P.oy };
}
const pon = (x, q, px, py) => x.drawImage(q.c, Math.round(px - q.ox), Math.round(py - q.oy));

/** El paisaje de un mundo, sin monstruo ni manos. W y H en pixeles del juego. */
function paisaje(i, W, H, cerca = 0.9) { const M = new Mundo(lienzo(1, 1)); M.ajusta(W, H, H); M.pon(i, cerca); M.v = 3.1; M.t = 1.3; M.sucio = true; M.precarga(); return M; }

/** El cartel del catálogo: los cinco reyes detrás del trono vacío. 220 × 320 */
export async function cartel() {
  const W = 220, H = 320, M = paisaje(4, W, H), x = M.x; M.dibuja();
  for (const [i, px, py, e, n] of [[0, 34, 222, 0.62, 0.3], [3, 186, 222, 0.62, 0.3], [1, 66, 232, 0.66, 0.16], [2, 156, 232, 0.66, 0.16], [4, 110, 236, 0.8, 0]]) { M.sombra(px, py, 30 * e); pon(x, rey(i, e, { niebla: n }), px, py); }
  M.halo(110, 226, 120, '#c8501a', 0.55); const T = trono(0.74); M.sombra(110, 306, 62); pon(x, T, 110, 300); M.pintaAire(); x.drawImage(await imagen(logo()), 35, 6); return M.c;
}
/** La imagen que sale al compartir el enlace: el nombre en medio, porque algunas apps la recortan en cuadrado. 400 × 210 */
export async function enlace() {
  const W = 400, H = 210, M = paisaje(4, W, H), x = M.x; M.dibuja();
  for (const [i, px, py, e, n] of [[3, 104, 186, 0.66, 0.2], [1, 296, 186, 0.66, 0.2], [0, 46, 214, 0.86, 0], [2, 352, 214, 0.86, 0]]) { M.sombra(px, py, 34 * e); pon(x, rey(i, e, { niebla: n }), px, py); }
  M.halo(200, 168, 90, '#c8501a', 0.5); const T = trono(0.5); M.sombra(200, 202, 42); pon(x, T, 200, 200); M.pintaAire(); x.drawImage(await imagen(logo()), 125, 3); return M.c;
}
/** El icono: el Rey Quemado con la corona en llamas. n: cuadros por lado. ve: cuánto del rey se ve, más grande deja más aire alrededor. */
export function icono(n, { ve = 80, frente = false, fondo = false } = {}) {
  const c = lienzo(n, n), x = c.getContext('2d'); if (!frente) { const d = new ImageData(n, n), b = new Uint32Array(d.data.buffer), G = [[20, 7, 12], [46, 12, 14], [92, 24, 16], [150, 46, 18], [206, 88, 24]]; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = Math.hypot(i - n / 2 + 0.5, (j - n * 0.4) * 0.92) / (n * 0.62), k = Math.max(0, Math.min(4, Math.round((1 - q) * 4.4 + (BAYER[(j & 3) * 4 + (i & 3)]) * 0.9))); b[j * n + i] = pinta(...G[k]); } x.putImageData(d, 0, 0); } if (fondo) return c;
  const esc = n / ve; pon(x, rey(4, esc, { t: 0.55 }), n / 2, n * 0.5 + 163 * esc); return c;
}
/** La portada de la página: el trono vacío del lado derecho y los reyes perdiéndose en lo oscuro. 640 × 360 */
export function portada() {
  const W = 640, H = 360, M = paisaje(4, W, H, 0.7), x = M.x; M.dibuja(); M.halo(452, 236, 210, '#c8501a', 0.5);
  for (const [i, px, py, e, n] of [[3, 300, 262, 0.84, 0.34], [1, 606, 262, 0.84, 0.34], [0, 362, 282, 0.98, 0.16], [2, 544, 282, 0.98, 0.16]]) { M.sombra(px, py, 34 * e); pon(x, rey(i, e, { niebla: n }), px, py); }
  const T = trono(1.16); M.sombra(453, 348, 96); pon(x, T, 453, 340); M.pintaAire(); return M.c;
}
/** Un rey en su casa, para la galería de la página. 200 × 250 */
export function retrato(i) { const W = 200, H = 250, M = paisaje(i, W, H, 0.55), x = M.x, e = 1.12; M.dibuja(); M.sombra(100, 232, 48); pon(x, rey(i, e, { t: 0.5 }), 100, 232); M.pintaAire(); return M.c; }
export const nombre = async (una) => { const i = await imagen(logo(una)), c = lienzo(i.width, i.height); c.getContext('2d').drawImage(i, 0, 0); return c; };
export { trono, rey };
