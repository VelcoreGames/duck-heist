// El banco (o la sucursal) cortado a la mitad: la calle de noche, la fachada y sus pisos con el elevador.
// Un solo dibujo para empezar el atraco, llegar a un piso y dejarlo limpio. Lo que no se mueve se
// pinta una vez y se guarda; en cada cuadro solo cambian las luces, el elevador y el pollito.
import { aspectoDe } from '../banda/banda';
import { GameState as S } from '../game/constants';
import { drawKawaiiDuck } from '../game/kawaiiDuck';
import { PALETAS } from '../game/sala/paletas';
import { ANCHO as MIDE, pintaPieza, type Pieza } from '../game/sala/pared';
import { azar, letras, r, TINTA, type Pincel } from '../game/sala/pincel';
import type { GameEngine } from '../game/types';
import { pintaCalle } from '../atraco/pintaFuga';
import { dibujaCorteTren } from '../tren/pinta/corte';
import { ALTO_FACHADA, pintaFachada } from '../sucursal/fachada';
import { donde, PISOS_SUCURSAL, seVeComo, SUCURSAL } from '../tren/tren';
import { enElTren, enLaSucursal, transcurrido } from './presenta';

/** Ancho del banco, en puntos del dibujo. */
export const ANCHO = 286;
const ALTO = 62, CIELO = 340, TIERRA = 620, FACHADA = 112, BAJO = 6, CUBO = ANCHO - 46;
const NOCHE = '#1d1026', PLANO = '#142c5e';
const FILAS: Pieza[][] = [
  ['luz', 'caja', 'cartel', 'caja', 'luz'], ['luz', 'monitores', 'camara', 'persiana', 'tablero'], ['luz', 'estante', 'costales', 'cortina', 'luz'],
  ['luz', 'horno', 'charolas', 'utensilios', 'luz'], ['luz', 'cajitas', 'reja', 'boveda', 'luz'], ['telon', 'vitrina', 'telon', 'retrato', 'telon'],
];
const PALOMITA = ['.........ooo', '........oggo', '.......oglgo', '.oo...oglgo.', 'oggo.oglgo..', 'oglgoglgo...', '.oglglgo....', '..oglgo.....', '...ogo......', '....o.......'];
const VERDE = { o: NOCHE, g: '#57c785', l: '#b5f0c8' };

const guardado = new Map<string, HTMLCanvasElement>();
function guarda(clave: string, w: number, h: number, pinta: (c: Pincel) => void) {
  let l = guardado.get(clave);
  if (!l) { if (guardado.size > 6) guardado.clear(); l = document.createElement('canvas'); l.width = w; l.height = h; const c = l.getContext('2d')!; c.imageSmoothingEnabled = false; pinta(c); guardado.set(clave, l); }
  return l;
}

/** Cielo, ciudad y tierra. La calle queda en el renglón CIELO. */
const paisaje = (w: number) => guarda(`noche${w}`, w, CIELO + TIERRA, c => {
  const s = CIELO; r(c, 0, 0, w, s, '#1d1640');
  ['#1d1640', '#241a4c', '#2e2058', '#3b2662', '#4d2d68', '#63356a'].forEach((q, i) => r(c, 0, s - 128 + i * 22, w, 23, q));
  // Sin estrellas en medio: ahí va el título.
  for (let i = 0; i < w / 5; i++) { const g = i % 5 ? 1 : 2, x = azar(i, 1) % w; if (Math.abs(x - w / 2) > 100) r(c, x, s - 300 + azar(i, 2) % 260, g, g, i % 3 ? '#8f7fc4' : '#fff3d8'); }
  for (let i = 0; i * 34 - 8 < w; i++) {
    const a = 22 + (i * 37) % 34, x = i * 34 - 8; r(c, x, s - a, 30, a, i % 2 ? '#2a1b4a' : '#33205a');
    for (let q = 0; q < 6; q++) if ((i * 7 + q * 5) % 4 === 0) r(c, x + 5 + (q % 3) * 8, s - a + 6 + (q >> 1) * 9, 3, 4, '#f2b45c');
  }
  r(c, 0, s, w, TIERRA, '#2b1626'); r(c, 0, s, w, 5, '#4a3550'); r(c, 0, s, w, 1, '#7a5f86'); r(c, 0, s + 5, w, 1, TINTA);
  for (let i = 0; i < w * .8; i++) r(c, azar(i, 5) % w, s + 10 + azar(i, 6) % (TIERRA - 14), 3 + i % 4, 2, i % 3 ? '#3a2032' : '#22101d');
});

function fachada(c: Pincel, s: number, abierta: boolean) {
  const m = ANCHO / 2;
  r(c, 20, s - 84, ANCHO - 40, 84, TINTA); r(c, 22, s - 82, ANCHO - 44, 82, '#5b74a8'); r(c, 22, s - 82, ANCHO - 44, 4, '#8fa8d4');
  for (let i = 0; i < 34; i++) r(c, 26 + (i * 41) % (ANCHO - 60), s - 74 + (i * 17) % 66, 9, 1, '#4c6394');
  for (let i = 0; i < 26; i++) { r(c, m - 80 + i * 3, s - 84 - i, 160 - i * 6, 1, TINTA); if (i < 24) r(c, m - 76 + i * 3, s - 84 - i, 152 - i * 6, 1, i < 2 ? '#f2c65a' : '#7d97c8'); }
  r(c, m - 12, s - 102, 24, 9, '#d9954a'); r(c, m - 9, s - 104, 18, 3, '#f4c67c'); for (const q of [-6, 0, 6]) r(c, m + q, s - 102, 1, 4, '#fbe2b0');
  r(c, 14, s - 88, ANCHO - 28, 8, TINTA); r(c, 16, s - 87, ANCHO - 32, 5, '#f2c65a'); r(c, 16, s - 87, ANCHO - 32, 1, '#ffe79a');
  for (let i = 0; i < 6; i++) { const x = i < 3 ? 32 + i * 28 : ANCHO - 44 - (i - 3) * 28; r(c, x - 1, s - 78, 14, 78, TINTA); r(c, x, s - 77, 12, 77, '#c4d0e2'); r(c, x + 1, s - 77, 3, 77, '#eef3fa'); r(c, x + 9, s - 77, 3, 77, '#94a5c0'); }
  for (const x of [47, 75, ANCHO - 58, ANCHO - 86]) { r(c, x, s - 60, 11, 26, TINTA); r(c, x + 1, s - 59, 9, 24, '#ffd98a'); r(c, x + 5, s - 59, 1, 24, '#c98f2e'); r(c, x + 1, s - 48, 9, 1, '#c98f2e'); }
  r(c, m - 23, s - 50, 46, 50, TINTA); r(c, m - 21, s - 48, 42, 48, abierta ? '#ffcf7a' : '#7a3b32');
  if (!abierta) { r(c, m - 1, s - 48, 2, 48, TINTA); r(c, m - 5, s - 24, 2, 5, '#f2c65a'); r(c, m + 3, s - 24, 2, 5, '#f2c65a'); return; }
  for (let i = 0; i < 24; i++) { c.globalAlpha = .2 * (1 - i / 24); r(c, m - 22 - i, s + 1 + (i >> 3), 44 + i * 2, 1, '#ffe79a'); } c.globalAlpha = 1;
}
function piezas(c: Pincel, n: number, f: number) { let x = 0; FILAS[n].forEach((k, i) => { pintaPieza(c, k, x, n, f, false, i); x += MIDE[k] * 32; }); }
const recorta = (c: Pincel, y: number, pinta: () => void) => { c.save(); c.beginPath(); c.rect(4, y + 3, ANCHO - 58, 33); c.clip(); c.translate(6, y + 5); pinta(); c.restore(); };

/** Los pisos que tiene cada lugar, por el piso del banco al que se parecen. */
const COMO_BANCO = [0, 1, 2, 3, 4, 5], COMO_SUCURSAL = PISOS_SUCURSAL.map((_, i) => seVeComo(SUCURSAL + i));
/** La fachada y los pisos con la luz prendida. La calle queda en el renglón FACHADA. */
const edificio = (abierta: boolean, suc: boolean) => guarda(`${suc ? 'sucursal' : 'banco'}${abierta}`, ANCHO, FACHADA + BAJO + ALTO * (suc ? 3 : 6), c => {
  const pisos = suc ? COMO_SUCURSAL : COMO_BANCO; if (suc) pintaFachada(c, ANCHO / 2, FACHADA, abierta); else fachada(c, FACHADA, abierta);
  for (let n = 0; n < pisos.length; n++) {
    const y = FACHADA + BAJO + n * ALTO, p = PALETAS[pisos[n]], alto = ALTO + (n ? 3 : -3) - (n === pisos.length - 1 ? 3 : 0), Y = y + (n ? -3 : 3);
    r(c, 0, y, ANCHO, ALTO, TINTA); r(c, 4, y + 3, ANCHO - 8, ALTO - 6, p.cara); r(c, 4, y + 3, ANCHO - 8, 2, p.caraL); recorta(c, y, () => piezas(c, pisos[n], 0));
    r(c, 4, y + 36, ANCHO - 8, 1, p.filo); r(c, 4, y + 37, ANCHO - 8, 9, p.zoc); for (let q = 8; q < ANCHO - 12; q += 16) r(c, q, y + 39, 11, 5, p.zocL); r(c, 4, y + 46, ANCHO - 8, 1, TINTA);
    r(c, 4, y + 47, ANCHO - 8, 12, p.a); r(c, 4, y + 47, ANCHO - 8, 1, p.luz); for (let q = 4; q < ANCHO - 4; q += 24) r(c, q, y + 48, 1, 11, p.j);
    r(c, CUBO - 2, Y, 44, alto, TINTA); r(c, CUBO, Y, 40, alto, '#3a2a4c'); r(c, CUBO + 6, Y, 1, alto, '#6b5a86'); r(c, CUBO + 33, Y, 1, alto, '#6b5a86');
  }
});

/** Dónde queda el banco en esta ventana. Los letreros van a su izquierda, o arriba en la calle. */
export interface Encuadre { esc: number; w: number; h: number; ficha: number; piso: number; calle: number }
export function encuadre(w: number, h: number, u: number, amplio: boolean, movil: boolean, notch = 0): Encuadre {
  const paso = movil ? .25 : .5, ficha = (amplio ? 372 : 262) * u + notch, cabe = Math.min(h / (amplio ? 240 : 222), (w - ficha + 10 * u) / (ANCHO + 20));
  const esc = Math.max(1, Math.floor(cabe / paso + .001) * paso), izq = Math.max(0, (w - ficha - (ANCHO + 20) * esc) / 2), W = Math.ceil(w / esc), H = Math.ceil(h / esc);
  return { esc, w: W, h: H, ficha: izq, piso: Math.min(W - ANCHO - 1, Math.ceil((izq + ficha) / esc)), calle: Math.round((W - ANCHO) / 2) };
}

const entre = (v: number) => Math.max(0, Math.min(1, v)), suave = (v: number) => { const t = entre(v); return t * t * (3 - 2 * t); };

/** Pinta el momento de ahora y devuelve dónde quedó el banco: izquierda, arriba, derecha y abajo, en puntos del lienzo. */
export function dibujaCorte(c: Pincel, e: GameEngine, q: Encuadre, quieto: boolean): [number, number, number, number] {
  if (enElTren(e)) return dibujaCorteTren(c, e, q, quieto);
  const t = quieto ? 1e4 : transcurrido(e), f = quieto ? 0 : e.frame, suc = enLaSucursal(e), pisos = suc ? COMO_SUCURSAL : COMO_BANCO, n = donde(e.map.floorIndex).n - 1, sale = e.state === S.FLOOR_CLEAR && !!e.fuga?.fuera, enCalle = e.state === S.HEIST_INTRO || sale, limpio = e.state === S.FLOOR_CLEAR && !sale;
  const deCalle = Math.round(q.h * .78), dePiso = (p: number) => q.h / 2 - (BAJO + p * ALTO + ALTO / 2);
  // El elevador baja y la vista baja con él. Al primer piso se llega desde la calle.
  const baja = enCalle ? 0 : limpio ? 1 : suave(t / 42), desde = n ? dePiso(n - 1) : deCalle;
  const s = Math.round(enCalle ? deCalle : desde + (dePiso(n) - desde) * baja), x = Math.round(enCalle ? q.calle : n ? q.piso : q.calle + (q.piso - q.calle) * baja);
  const luz = enCalle ? 0 : limpio ? 1 - entre((t - 6) / 14) : entre((t - 34) / 10), piso = enCalle ? -1 : n;
  r(c, 0, 0, q.w, q.h, s > q.h / 2 ? '#1d1640' : '#2b1626'); c.drawImage(paisaje(q.w), 0, s - CIELO);
  c.save(); c.translate(x, s); c.drawImage(edificio(enCalle, suc), 0, -FACHADA);
  if (piso >= 0 && luz > 0 && !quieto) recorta(c, BAJO + piso * ALTO, () => { r(c, -2, 0, ANCHO, 31, PALETAS[pisos[piso]].cara); piezas(c, pisos[piso], f); });
  for (let k = 0; k < pisos.length; k++) {
    const y = BAJO + k * ALTO, falta = k > piso, pasado = k < piso || limpio && k === piso, a = k === piso ? 1 - luz : 1; if (s + y > q.h || s + y + ALTO < 0) continue;
    if (a > 0) { c.globalAlpha = a * (pasado ? .55 : .74); r(c, 4, y + 3, ANCHO - 52, ALTO - 6, pasado ? NOCHE : PLANO); }
    if (falta || !pasado && a > 0) { c.globalAlpha = .5 * a; for (let g = 0; g < ANCHO - 56; g += 8) { r(c, 4 + g, y + 3, 4, 1, '#7fa4e6'); r(c, 4 + g, y + ALTO - 4, 4, 1, '#7fa4e6'); } }
    c.globalAlpha = 1;
    // La palomita sale de golpe, más grande, y se asienta. En los que ya pasaste se queda.
    const sale = k < piso ? 1 : pasado ? entre((t - 12) / 9) : 0; if (sale > 0) { const g = k < piso ? 1 : Math.round((3.4 - 1.4 * sale) * 2) / 2; c.save(); c.translate(Math.round((ANCHO - 52) / 2 - 6 * g), y + 31 - 5 * g); c.scale(g, g); letras(c, 0, 0, PALOMITA, VERDE); c.restore(); }
  }
  const pollo = (px: number, py: number, pose: 'down' | 'right' | 'up', moving: boolean) => drawKawaiiDuck(c, px, py, f, pose, { face: 'open', moving, aspecto: aspectoDe(e) });
  if (!enCalle) {
    const y = BAJO + 12 + Math.round((n - 1 + baja) * ALTO); c.save(); c.beginPath(); c.rect(CUBO, BAJO + 3, 40, ALTO * pisos.length); c.clip();
    r(c, CUBO + 19, BAJO, 2, y - BAJO, '#a99ac4'); r(c, CUBO + 1, y, 38, 47, TINTA); r(c, CUBO + 3, y + 2, 34, 43, '#ffe2a0'); r(c, CUBO + 3, y + 2, 34, 3, '#fff6d8'); r(c, CUBO + 3, y + 41, 34, 4, '#c98f2e');
    pollo(CUBO + 5, y + 11, 'down', false); for (let g = 0; g < 5; g++) r(c, CUBO + 6 + g * 7, y + 34, 1, 8, '#a9791f'); r(c, CUBO + 3, y + 33, 34, 1, '#a9791f'); c.restore();
  } else if (sale) pintaCalle(c, e, ANCHO, x, t, quieto, (px, py, pose, anda) => pollo(px, py, pose, anda));
  else { const anda = entre(t / 92); pollo(Math.round(-34 + anda * (ANCHO / 2 + 20)), -28, anda < 1 ? 'right' : 'up', anda < 1); }
  c.restore();
  return [x, enCalle ? s - (suc ? ALTO_FACHADA + 2 : 104) : 0, x + ANCHO, q.h];
}
