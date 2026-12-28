// Las muestras de la pantalla de la banda: una escena corta por compañero, con los mismos dibujos de la partida.
// Cada una depende solo del segundo `t`, así que se puede detener en cualquier punto y siempre sale igual.
import { RoomType, TILE_DOOR } from '../game/constants';
import { pintaBala } from '../game/balas';
import { drawHeldWeapon } from '../game/heldWeapons';
import { drawItemIcon } from '../game/itemArt';
import { drawKawaiiDuck, type KawaiiDuckPose } from '../game/kawaiiDuck';
import { drawKawaiiEnemy } from '../game/kawaiiEnemies';
import { drawKawaiiExtra } from '../game/kawaiiProps';
import { drawKawaiiDoor } from '../game/kawaiiRoom';
import { mueble } from '../game/sala/muebles';
import { pintaPared } from '../game/sala/pared';
import { pintaFondo } from '../game/sala/suelo';
import { drawBankKey } from '../game/sprites';
import { compa, type Quien } from './banda';
import { pintaJaula } from './pintaBanda';

type C = CanvasRenderingContext2D;
export const MUESTRA_W = 384, MUESTRA_H = 216;
/** Cuántos segundos dura cada una antes de volver a empezar. */
export const DURA: Record<Quien, number> = { pollito: 6, radio: 7.4, bolillo: 6.6, tupper: 9, ganzua: 7 };
/** El momento que mejor la explica: el que se queda cuando pediste menos movimiento. */
export const QUIETA: Record<Quien, number> = { pollito: 3.85, radio: 4.45, bolillo: 3.6, tupper: 2.6, ganzua: 2.9 };
const TINTA = '#1d1026', ORO = '#ffc23a', CLARO = '#ffe08a';

// ---- cuentas
const lim = (k: number) => Math.max(0, Math.min(1, k)), L = (a: number, b: number, k: number) => a + (b - a) * lim(k);
/** Qué tan avanzado va `t` entre `a` y `b`. */
const en = (t: number, a: number, b: number) => (t - a) / (b - a), dentro = (t: number, a: number, b: number) => t >= a && t < b;
const S = (k: number) => { k = lim(k); return k * k * (3 - 2 * k); }, va = (k: number) => k > 0 && k < 1;

// ---- dibujos. (x, y) es siempre donde pisa.
const caja = (c: C, f: string, x: number, y: number, w: number, h: number) => { c.fillStyle = f; c.fillRect(Math.round(x), Math.round(y), w, h); };
const sombra = (c: C, x: number, y: number, r: number) => { c.fillStyle = 'rgba(29,16,38,.33)'; c.beginPath(); c.ellipse(Math.round(x), Math.round(y) - 1, r, 3, 0, 0, 7); c.fill(); };
function pato(c: C, aspecto: string, pose: KawaiiDuckPose, x: number, y: number, t = 0, anda = false, alfa = 1) {
  c.save(); c.globalAlpha = alfa; sombra(c, x, y, 9); drawKawaiiDuck(c, Math.round(x) - 15, Math.round(y) - 30, t * 37.2, pose, { moving: anda, aspecto }); c.restore();
}
/** Los guardias entran por la derecha y miran a la izquierda. */
function guardia(c: C, id: string, x: number, y: number, t: number, o: { apagado?: boolean; dir?: number } = {}) {
  sombra(c, x, y, 10); drawKawaiiEnemy(c, id, Math.round(x) - 16, Math.round(y) - 32, 32, t * 30 + 2, false, o.dir ?? -1, { moving: true, apagada: o.apagado });
}
const arma = (c: C, id: string, x: number, y: number) => { c.save(); c.translate(Math.round(x + 6), Math.round(y - 9)); drawHeldWeapon(c, id); c.restore(); };
const bala = (c: C, tipo: string, x: number, y: number, g = 0) => { c.save(); c.translate(Math.round(x), Math.round(y)); if (g) c.rotate(g); pintaBala(c, tipo, 0); c.restore(); };
const cosa = (c: C, id: string, x: number, y: number, s = 1) => drawItemIcon(c, Math.round(x - 12 * s), Math.round(y - 12 * s), id, 24 * s);
const estrellas = (c: C, x: number, y: number, t: number) => { for (let i = 0; i < 3; i++) { const a = t * 6 + i * 2.1, X = Math.round(x + Math.cos(a) * 11), Y = Math.round(y + Math.sin(a) * 4); caja(c, CLARO, X - 1, Y, 3, 1); caja(c, CLARO, X, Y - 1, 1, 3); } };
const puf = (c: C, x: number, y: number, k: number) => { if (!va(k)) return; for (let i = 0; i < 8; i++) { const a = i * .785, r = 4 + k * 18, s = Math.round(4 * (1 - k)) + 1; caja(c, i % 2 ? '#fff3d8' : ORO, x + Math.cos(a) * r, y + Math.sin(a) * r * .8, s, s); } };
const aro = (c: C, x: number, y: number, r: number, color: string, alfa: number) => { if (alfa <= 0 || r <= 0) return; c.save(); c.globalAlpha = alfa; c.strokeStyle = color; c.lineWidth = 3; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.restore(); };
const COR = ['.xx.xx.', 'xrrxrrx', 'xrlrrrx', 'xrrrrrx', '.xrrrx.', '..xrx..', '...x...'];
/** Cuántos corazones le quedan, abajo a la izquierda. */
const vidas = (c: C, n: number, m: number) => { caja(c, 'rgba(29,16,38,.73)', 6, 190, m * 16 + 8, 20); for (let i = 0; i < m; i++) COR.forEach((f, j) => [...f].forEach((q, k) => { if (q !== '.') caja(c, q === 'x' ? TINTA : i >= n ? '#6b4a5e' : q === 'l' ? '#ffd0d6' : '#f04a63', 10 + i * 16 + k * 2, 193 + j * 2, 2, 2); })); };

// ---- el salón de cada piso, pintado una sola vez
const PLANOS: number[][][] = [[[1, 1, 16], [9, 1, 16]], [[1, 0, 8], [2, 0, 8], [11, 0, 12], [10, 0, 16]], [[1, 0, 0], [2, 0, 0], [11, 0, 8], [10, 0, 4]], [[1, 0, 0], [2, 0, 0], [11, 0, 18], [10, 0, 2]], [[1, 0, 9], [2, 0, 3], [10, 0, 4]]];
const salones = new Map<number, HTMLCanvasElement>();
function fondo(c: C, piso: number) {
  let l = salones.get(piso);
  if (!l) {
    const w = 17, layout: number[][] = Array.from({ length: 11 }, (_, y) => Array.from({ length: w }, (_, x) => !x || !y || x === w - 1 || y === 10 ? 1 : 0)); if (piso === 4) layout[0][8] = TILE_DOOR;
    l = document.createElement('canvas'); l.width = MUESTRA_W * 2; l.height = MUESTRA_H * 2; const q = l.getContext('2d')!, sala = { layout, piso, semilla: 5, tipo: RoomType.COMBAT };
    q.imageSmoothingEnabled = false; q.setTransform(2, 0, 0, 2, -160, 0); pintaFondo(q, sala); pintaPared(q, sala, 0, false); q.setTransform(2, 0, 0, 2, 0, 0); q.imageSmoothingEnabled = false;
    for (const [x, y, f] of PLANOS[piso]) { const m = mueble(piso, f, 0); if (m) q.drawImage(m, x * 32 - 16 + ((32 - m.width) / 2 | 0), y * 32 + 38 + 32 - m.height); }
    salones.set(piso, l);
  }
  c.imageSmoothingEnabled = false; c.drawImage(l, 0, 0, MUESTRA_W, MUESTRA_H);
}

// ---- una escena por compañero. Cada una regresa lo que está pasando.
const ESCENA: Record<Quien, (c: C, t: number, yo: string) => string> = {
  pollito(c, t, yo) {
    fondo(c, 0); const x = t < 1 ? L(40, 110, en(t, 0, 1)) : t < 2.2 ? 110 : L(110, 190, S(en(t, 2.2, 2.55))), ola = en(t, 3.6, 4.3), cerca = Math.min(1, t / 3.4), gx = ola > 0 ? L(262, 335, S(ola)) : 300 - cerca * 38, gx2 = ola > 0 ? L(250, 320, S(ola)) : 310 - cerca * 60;
    for (const [y, d] of [[118, 0], [130, .18]]) { const k = en(t, 1.5 + d, 2.9 + d); if (va(k)) bala(c, 'enemy_bullet', L(gx - 14, 30, k), y); }
    guardia(c, 'policia_pato', gx, 130, t); guardia(c, 'policia_pato', gx2, 170, t);
    if (dentro(t, 2.2, 2.6)) for (let i = 1; i < 4; i++) pato(c, yo, 'right', x - i * 16, 140, 0, false, .35 - i * .08);
    pato(c, yo, 'right', x, 140, t, t < 1); arma(c, 'quack_blaster', x, 140);
    if (va(ola)) aro(c, x, 126, 10 + ola * 95, CLARO, 1 - ola);
    if (t > 4.6) for (let i = 0; i < 3; i++) { const k = en(t, 4.6 + i * .3, 5.1 + i * .3); if (va(k)) bala(c, 'cuac', L(x + 22, gx - 10, k), 126); }
    vidas(c, 5, 5); return t < 2.2 ? 'Camina, apunta y dispara como siempre.' : t < 3.4 ? 'Esquiva las balas rodando.' : 'Con el cuac de emergencia empuja a todos.';
  },
  radio(c, t, yo) {
    fondo(c, 1); const x = L(36, 104, en(t, 0, 1.2)), y = 140, o = en(t, 1.7, 2.5), sin = (d: number) => t > 1.7 + d * .8 && t < 6.9, cam = sin(.75), dr = sin(.5), tor = sin(.95);
    if (!cam) { c.save(); c.globalAlpha = .28 + .08 * Math.sin(t * 6); c.fillStyle = '#ff5a4a'; c.beginPath(); c.moveTo(296, 88); c.lineTo(180, 60 + Math.sin(t * 1.5) * 14); c.lineTo(180, 132 + Math.sin(t * 1.5) * 14); c.fill(); c.restore(); }
    guardia(c, 'camara_movil', 306, 104, t, { apagado: cam }); guardia(c, 'toaster_turret', 342, 150, t, { apagado: tor }); guardia(c, 'dron_policial', 214, dr ? L(96, 122, S(en(t, 2.1, 2.5))) : 96 + Math.sin(t * 4) * 3, t, { apagado: dr });
    for (const [on, X, Y] of [[cam, 306, 64], [dr, 214, 86], [tor, 342, 112]] as const) if (on) { caja(c, TINTA, X - 7, Y - 7, 14, 13); for (const [a, b, w] of [[1, -5, 3], [-1, -3, 3], [-3, -1, 6], [0, 1, 3], [-1, 3, 2]]) caja(c, CLARO, X + a, Y + b, w, 2); }
    const gx = L(330, 240, en(t, 2.4, 5)); if (t < 5.2) guardia(c, 'policia_pato', gx, 176, t); puf(c, 240, 160, en(t, 5.2, 5.7));
    pato(c, yo, 'right', x, y, t, t < 1.2); arma(c, 'homing_crumbs', x, y);
    if (va(o)) for (const q of [0, .18, .36]) aro(c, x - 4, y - 30, (o - q) * 270, '#8ff0ff', o > q ? 1 - o : 0);
    if (dentro(t, 2.4, 6.9)) {
      const mx = x + 34 + Math.sin(t * 2) * 6, my = 92 + Math.sin(t * 5) * 3; cosa(c, 'crumb_drone', mx, my);
      for (let i = 0; i < 5; i++) { const k = en(t, 2.8 + i * .48, 3.2 + i * .48); if (va(k)) bala(c, 'cuac', L(mx + 6, gx - 6, k), L(my, 160, k)); }
      for (let i = 0; i < 6; i++) { const k = en(t, 2.7 + i * .4, 3.4 + i * .4); if (va(k)) bala(c, 'alada', L(x + 20, gx - 8, k), L(y - 14, 160, k) - Math.sin(k * 3.1) * 26 * (i % 2 ? 1 : -.4), .3); }
    }
    vidas(c, 5, 5); return t < 1.7 ? 'Cámara, dron y torreta la están viendo.' : t < 2.7 ? 'Manda la señal…' : '…y todo lo que lleva enchufe se apaga cinco segundos.';
  },
  bolillo(c, t, yo) {
    fondo(c, 2); const r = en(t, 1.7, 2.35), x = t < 1.2 ? L(44, 84, en(t, 0, 1.2)) : t < 1.7 ? 84 - 3 * Math.sin(t * 50) : L(84, 270, S(r)), y = 142;
    [[190, 128, -1], [218, 146, 1], [244, 136, -1]].forEach(([x0, y0, lado], i) => {
      const k = en(t, 1.7 + .65 * (.36 + i * .13), 2.15 + .65 * (.36 + i * .13)), X = k > 0 ? L(x0, x0 + 60 + i * 14, S(k)) : x0 + 30 - Math.min(1, t / 1.7) * 30, Y = (k > 0 ? L(y0, y0 + lado * 30, S(k)) : y0) - (va(k) ? Math.sin(k * 3.14) * 26 : 0);
      if (t > 4.6) return puf(c, X, Y - 14, en(t, 4.6, 5.1));
      if (k <= 0) return guardia(c, 'policia_pato', X, Y, t);
      c.save(); c.translate(Math.round(X), Math.round(Y - 10)); c.rotate(Math.min(1, k) * 1.4); drawKawaiiEnemy(c, 'policia_pato', -16, -22, 32, 0, false, -1, { moving: false }); c.restore(); if (k >= 1) estrellas(c, X + 8, Y - 24, t);
    });
    if (r > 0 && r < 1.3) for (let i = 0; i < 6; i++) caja(c, `rgba(255,243,216,${.7 - i * .1})`, x - 16 - i * 9, y - 4 - i % 3 * 5, 4, 4);
    if (va(r)) for (let i = 1; i < 3; i++) pato(c, yo, 'right', x - i * 15, y, 0, false, .25);
    pato(c, yo, 'right', x, y, va(r) ? t * 2 : t, t < 1.2 || va(r)); if (!va(r)) arma(c, 'breadcrumb_shotgun', x + 3, y);
    if (dentro(t, 4.4, 4.75)) for (let i = -4; i < 5; i++) bala(c, 'migaja', x + 26 + (t - 4.4) * 190 - Math.abs(i) * 2 - i * i % 3 * 4, y - 13 + i * (1 + (t - 4.4) * 34) + Math.abs(i) % 2 * 3);
    vidas(c, 6, 6); return t < 1.2 ? 'Tres guardias en fila.' : t < 1.75 ? 'Toma vuelo…' : t < 4.3 ? '…y los tumba. Se quedan viendo estrellas.' : 'Tiempo de sobra para rematar.';
  },
  tupper(c, t, yo) {
    fondo(c, 3); const hp = t < 3.4 ? 7 : t < 5.1 ? Math.max(1, 7 - Math.floor((t - 3.4) / .27) - 1) : t < 6.1 ? 1 : t < 6.3 ? 2 : 3, x = L(44, 200, en(t, 0, 2.6)), y = 142, comida = [['croissant', 118, 1.15], ['sandwich', 172, 2.05]] as const;
    const guarda = (t > 1.6 ? 1 : 0) + (t > 2.5 ? 1 : 0) - (t > 5.9 ? 1 : 0), come = dentro(t, 5.3, 6.5);
    comida.forEach(([id, X, t0], i) => { const k = en(t, t0, t0 + .45); if (k < 1) cosa(c, id, k > 0 ? L(X, 336, S(k)) : X, k > 0 ? L(128, 200, S(k)) - Math.sin(k * 3.14) * 40 : 128 + Math.sin(t * 4 + i) * 2, .8); });
    if (t > 2.9) {
      ([[296, 110, 'evil_croissant'], [312, 168, 'policia_pato']] as const).forEach(([X, Y, id], i) => { const m = 7.4 + i * .5; if (t < m) guardia(c, id, L(X + 70, X, en(t, 2.9, 3.4)), Y, t); else puf(c, X, Y - 14, en(t, m, m + .5)); });
      for (let i = 0; i < 7; i++) { const k = en(t, 3.1 + i * .27, 3.5 + i * .27); if (va(k)) bala(c, 'enemy_bullet', L(290, x + 8, k), L(i % 2 ? 98 : 154, y - 14, k)); }
    }
    if (!(dentro(t, 3.4, 5.1) && Math.floor(t * 14) % 2)) { pato(c, yo, come ? 'down' : 'right', x, y, t, t < 2.6); if (!come) arma(c, 'bread_boomerang', x, y); }
    if (dentro(t, 5.3, 6)) { const k = en(t, 5.3, 5.9); cosa(c, 'croissant', L(336, x, S(k)), L(200, y - 24, S(k)) - Math.sin(k * 3.14) * 50, .8); }
    if (dentro(t, 5.95, 6.7)) { const k = en(t, 5.95, 6.7); aro(c, x, y - 16, 8 + k * 22, '#9df07a', 1 - k); for (let i = 0; i < 4; i++) { const X = Math.round(x - 15 + i * 10), Y = Math.round(y - 20 - k * 22 - i % 2 * 6); caja(c, '#9df07a', X - 2, Y, 5, 1); caja(c, '#9df07a', X, Y - 2, 1, 5); } }
    if (t > 6.8) for (const [m, X, Y] of [[7.4, 296, 96], [7.9, 312, 154]]) { const k = en(t, m - .45, m + .3); if (va(k)) bala(c, 'bumeran', k < .6 ? L(x + 14, X, k / .6) : L(X, x + 14, (k - .6) / .4), k < .6 ? L(y - 14, Y, k / .6) : L(Y, y - 14, (k - .6) / .4), t * 18); }
    vidas(c, hp, 7); caja(c, 'rgba(29,16,38,.73)', 264, 184, 112, 28); cosa(c, 'grandma_container', 280, 198, .75);
    for (let i = 0; i < 3; i++) { c.strokeStyle = '#8fd8d8'; c.lineWidth = 1; c.strokeRect(298.5 + i * 25, 187.5, 21, 21); if (i < guarda) cosa(c, t > 5.9 ? 'sandwich' : comida[i][0], 309 + i * 25, 198, .62); }
    return t < 2.7 ? 'Tiene la vida llena, así que guarda la comida.' : t < 5.2 ? 'Más tarde, la cosa se pone fea.' : t < 6.8 ? 'Con un corazón, se come una sola.' : 'Y sigue peleando.';
  },
  ganzua(c, t, yo) {
    fondo(c, 4); const abierta = t > 3.3, anda = t < 1.8, contento = dentro(t, 3.7, 4.8), x = L(60, 192, en(t, 0, 1.8)), y = anda ? L(176, 72, en(t, 0, 1.8)) : L(72, 40, en(t, 4.9, 5.6)), alfa = 1 - lim(en(t, 5.3, 5.7));
    drawKawaiiDoor(c, 176, 0, 'N', 'gold', !abierta, abierta ? 1 : 0, 0, 4);
    if (abierta) { const k = lim(en(t, 3.3, 3.9)), g = c.createLinearGradient(0, 26, 0, 120); c.save(); c.globalAlpha = .55 * k; g.addColorStop(0, '#ffe08a'); g.addColorStop(1, '#ffe08a00'); c.fillStyle = g; c.beginPath(); c.moveTo(178, 28); c.lineTo(206, 28); c.lineTo(236, 120); c.lineTo(148, 120); c.fill(); c.restore(); puf(c, 192, 20, en(t, 3.3, 3.9)); }
    if (alfa > 0) pato(c, yo, anda ? 'down-right' : contento ? 'down' : 'up', x, y - (dentro(t, 3.7, 4.2) ? Math.abs(Math.sin((t - 3.7) * 12)) * 6 : 0), t, anda || t > 4.9, alfa);
    if (dentro(t, 2, 3.3)) { caja(c, TINTA, 170, 84, 44, 7); caja(c, ORO, 171, 85, Math.round(42 * en(t, 2, 3.3)), 5); if (Math.floor(t * 12) % 2) { caja(c, '#ffffff', 196 + Math.round(Math.sin(t * 30) * 4), 22, 2, 2); caja(c, '#ffffff', 186, 18 + Math.round(Math.cos(t * 22) * 4), 2, 2); } }
    if (t > 5.7) { const k = S(en(t, 5.7, 6.2)); caja(c, `rgba(29,16,38,${.8 * k})`, 0, 0, MUESTRA_W, MUESTRA_H); if (k > .6) { c.save(); c.translate(150, 108); c.scale(1.4, 1.4); drawKawaiiExtra(c, 'chest_open', -16, -16); c.restore(); cosa(c, 'golden_crumb', 200, 108, 1.4); cosa(c, 'torta', 246, 108, 1.4); } }
    vidas(c, 4, 4); caja(c, 'rgba(29,16,38,.73)', 318, 188, 58, 22); drawBankKey(c, 326, 191, 0, 16, false); c.fillStyle = '#fff3d8'; c.font = '22px "Jersey 15",sans-serif'; c.fillText('0', 354, 206);
    return t < 1.9 ? 'Una sala cerrada y cero llaves.' : t < 3.4 ? 'Saca la ganzúa…' : t < 5.6 ? '…y listo. Una gratis en cada piso.' : 'Lo de adentro es tuyo.';
  },
};

const medida = (c: C) => { const k = c.canvas.width / MUESTRA_W; c.setTransform(k, 0, 0, k, 0, 0); };
/** Pinta la muestra en todo el lienzo y regresa lo que está pasando. `aspecto`: cómo anda vestido el pollito. */
export function pintaMuestra(c: C, id: Quien, t: number, quieto: boolean, aspecto = 'robber'): string {
  c.save(); medida(c); const dice = ESCENA[id](c, quieto ? QUIETA[id] : t % DURA[id], id === 'pollito' ? aspecto : id); c.restore(); return dice;
}

// ---- quien sigue en su celda
const siluetas = new Map<Quien, HTMLCanvasElement>();
/** Su figura en un solo color, a cuatro puntos por píxel, en una celda de 36×44 (el sombrero se asoma arriba). */
export function silueta(id: Quien): HTMLCanvasElement {
  let l = siluetas.get(id); if (l) return l;
  l = document.createElement('canvas'); l.width = 144; l.height = 176; const q = l.getContext('2d', { willReadFrequently: true })!; q.setTransform(4, 0, 0, 4, 0, 0); drawKawaiiDuck(q, 3, 11, 0, 'down', { aspecto: id });
  const d = q.getImageData(0, 0, 144, 176); for (let i = 0; i < d.data.length; i += 4) { const on = d.data[i + 3] > 127; d.data[i] = 112; d.data[i + 1] = 88; d.data[i + 2] = 150; d.data[i + 3] = on ? 255 : 0; } q.putImageData(d, 0, 0);
  siluetas.set(id, l); return l;
}
/** El piso donde está, con su jaula y los guardias que lo cuidan. */
export function pintaPreso(c: C, id: Quien, t: number, quieto: boolean): string {
  const f = quieto ? 0 : t, x = 192, y = 142; c.save(); medida(c); fondo(c, compa(id).piso ?? 0);
  pintaJaula(c, { x, y, quien: id, abierta: 0 }, f * 60, quieto, false, () => c.drawImage(silueta(id), x - 18, y - 46, 36, 44));
  for (const [lado, d] of [[-1, 0], [1, 1.7]]) { const k = Math.sin(f * .9 + d); guardia(c, 'policia_pato', x + lado * 92 + k * 22, y + 20 - lado * 8, f, { dir: Math.cos(f * .9 + d) < 0 ? -1 : 1 }); }
  c.restore(); return 'Derrota a los guardias y abre la jaula.';
}
/** Las rejas que van delante de su silueta en la fila, en la misma celda de 36×44. */
export function pintaRejas(c: C) {
  for (let i = 0; i < 6; i++) { caja(c, TINTA, 1 + i * 6.4, 5, 3, 38); caja(c, '#b9b5d6', 1 + i * 6.4, 5, 2, 38); }
  for (const y of [3, 40]) { caja(c, TINTA, 0, y, 36, 4); caja(c, '#8d88b3', 0, y, 36, 2); }
}
