// Dónde está cada control: el celular con sus botones y el control de consola. `cual` es el que estás viendo.
import { drawKawaiiDuck } from '../../game/kawaiiDuck';
import { drawKawaiiEnemy } from '../../game/kawaiiEnemies';
import { aro, disco, r, type Pincel } from '../../game/sala/pincel';
import { salon } from './banco';

const T = '#1d1026', LUZ = '#ffc23a', CREMA = '#fff3d8';
const late = (t: number) => Math.round(Math.sin(t * 6) * 1.5);

/** Los botones del celular en el orden de la lista: x, y, radio y color. Son los lugares de verdad, en chico. */
const DEDOS: [number, number, number, string][] = [[.17, .74, 15, '#fff3d8'], [.87, .8, 14, '#c8324a'], [.7, .86, 9, '#17707a'], [.93, .43, 8, '#ffc23a'], [.71, .64, 9, '#ffc23a'], [.86, .53, 9, '#234e9c'], [.9, .1, 7, '#fff3d8']];
export function pintaCelular(c: Pincel, w: number, h: number, t: number, cual: number, aspecto: string, cx = w / 2, cy = h * .4) {
  const W = Math.min(Math.round(w * .76), 190), H = Math.round(W * .52), x = Math.round(cx - W / 2), y = Math.round(cy - H / 2);
  r(c, x - 7, y - 5, W + 14, H + 10, '#0c0611'); r(c, x - 5, y - 7, W + 10, H + 14, '#0c0611'); r(c, x - 5, y - 5, W + 10, 2, '#54356f'); r(c, x - 5, y - 5, 2, H + 10, '#54356f'); r(c, x - 4, y + H / 2 - 7, 2, 14, '#54356f');
  c.save(); c.beginPath(); c.rect(x, y, W, H); c.clip(); c.translate(x, y); salon(c, W, H, 0);
  const paso = cual === 0 ? Math.sin(t * 2) * 13 : 0, px = Math.round(W * .42 + paso), py = Math.round(H * .66);
  disco(c, px, py, 7, '#1d102655', .3); drawKawaiiDuck(c, px - 15, py - 29, t * 40, paso && Math.cos(t * 2) < 0 ? 'left' : 'right', { aspecto });
  drawKawaiiEnemy(c, 'policia_pato', Math.round(W * .6), py - 30, 28, t * 30, cual === 1 && t % .7 < .12, -1, { moving: true, escala: .65 });
  if (cual === 1) for (let i = 0; i < 3; i++) { const q = (t * 1.5 + i / 3) % 1; r(c, Math.round(px + 12 + q * (W * .6 - px - 4)), py - 14, 4, 3, LUZ); }
  c.fillStyle = 'rgba(18,10,26,.34)'; c.fillRect(0, 0, W, H); c.restore();
  DEDOS.forEach(([a, b, R, f], i) => {
    const X = Math.round(x + W * a), Y = Math.round(y + H * b), es = i === cual;
    if (i === 6) { for (const k of [0, 1]) { r(c, X - 13 + k * 15, Y - 5, 12, 11, T); r(c, X - 12 + k * 15, Y - 4, 10, 9, es ? LUZ : CREMA); } if (es) { aro(c, X, Y, 17 + late(t), 2, LUZ); } return; }
    disco(c, X, Y, R + 1, T); disco(c, X, Y, R - 1, es ? f : '#7a6a88'); if (i === 0) { const q = es ? Math.round(Math.cos(t * 2) * 6) : 0; disco(c, X, Y, R - 1, es ? '#54356f' : '#5b4c68'); disco(c, X + q, Y, 6, es ? CREMA : '#b5a5bd'); }
    if (es) aro(c, X, Y, R + 5 + late(t), 2, LUZ);
  });
  // El dedo que toca el que estás viendo.
  const [a, b, R] = DEDOS[cual] ?? DEDOS[0], q = cual === 0 ? Math.round(Math.cos(t * 2) * 6) : 0, baja = cual === 0 ? 0 : Math.max(0, Math.round(Math.sin(t * 5) * 3)), X = Math.round(x + W * a) + q, Y = Math.round(y + H * b) + (cual === 6 ? 2 : Math.round(R * .2)) + baja;
  r(c, X - 5, Y, 10, 26, T); r(c, X - 4, Y - 1, 8, 27, '#e8a878'); r(c, X - 4, Y - 1, 2, 27, '#ffcfa0'); r(c, X - 3, Y, 5, 5, '#fff0dc'); r(c, X - 9, Y + 13, 5, 14, T); r(c, X - 8, Y + 14, 4, 13, '#d6925f'); r(c, X + 4, Y + 12, 12, 15, T); r(c, X + 4, Y + 13, 11, 14, '#e8a878'); r(c, X + 8, Y + 14, 1, 9, '#b9744a'); r(c, X + 12, Y + 14, 1, 9, '#b9744a');
}

/** El control: el botón que usa cada acción se prende. */
const BOTON: Record<string, [number, number][]> = { ls: [[-34, 2]], rs: [[17, 21]], rt: [[38, -34]], b: [[45, 2]], a: [[35, 12]], y: [[35, -8]], lb: [[-36, -24], [36, -24]], view: [[-9, -4]], start: [[9, -4]] };
const DE_LISTA = ['ls', 'rs', 'rt', 'b', 'a', 'y', 'lb', 'view', 'start'];
export function pintaControl(c: Pincel, w: number, h: number, t: number, cual: number, cx = w / 2, cy = h * .44) {
  const X = Math.round(cx), Y = Math.round(cy), es = DE_LISTA[cual], on = (k: string, f: string) => es === k ? LUZ : f, px = (x: number, y: number, a: number, b: number, f: string) => r(c, X + x, Y + y, a, b, f);
  for (const s of [-1, 1]) { px(s < 0 ? -50 : 26, -39, 24, 12, T); px(s < 0 ? -48 : 28, -37, 20, 9, s > 0 ? on('rt', '#54356f') : '#54356f'); px(s < 0 ? -52 : 22, -29, 30, 9, T); px(s < 0 ? -50 : 24, -27, 26, 6, on('lb', '#6b4a8a')); }
  const cuerpo = (d: number, f: string) => { disco(c, X - 34, Y + 4, 30 + d, f); disco(c, X + 34, Y + 4, 30 + d, f); px(-34, -22 - d, 68, 44 + d * 2, f); disco(c, X - 46, Y + 30, 15 + d, f); disco(c, X + 46, Y + 30, 15 + d, f); };
  cuerpo(2, T); cuerpo(0, '#3b2450'); px(-34, -22, 68, 2, '#6b4a8a');
  disco(c, X - 34, Y + 2, 13, T); const g = es === 'ls' ? Math.round(Math.cos(t * 4) * 3) : 0, g2 = es === 'rs' ? Math.round(Math.cos(t * 4) * 3) : 0; disco(c, X - 34 + g, Y + 2, 9, on('ls', '#cbb8cf')); disco(c, X - 34 + g, Y + 2, 5, on('ls', '#a08fb0'));
  disco(c, X + 17, Y + 21, 12, T); disco(c, X + 17 + g2, Y + 21, 8, on('rs', '#cbb8cf')); disco(c, X + 17 + g2, Y + 21, 4, on('rs', '#a08fb0'));
  px(-24, 13, 6, 18, T); px(-30, 19, 18, 6, T); px(-23, 14, 4, 16, '#8a7598'); px(-29, 20, 16, 4, '#8a7598');
  for (const [k, x, y, f] of [['y', 35, -8, '#e0b43c'], ['b', 45, 2, '#d8485a'], ['a', 35, 12, '#5fae54'], ['x', 25, 2, '#4a7fd0']] as const) { const hunde = es === k && t % .8 < .3 ? 1 : 0; disco(c, X + x, Y + y, 6, T); disco(c, X + x, Y + y + hunde, 4, es === k ? CREMA : f); }
  px(-13, -8, 9, 7, T); px(-12, -7, 7, 5, on('view', '#8a7598')); px(4, -8, 9, 7, T); px(5, -7, 7, 5, on('start', '#8a7598')); disco(c, X, Y - 15, 4, '#8a7598');
  for (const [x, y] of BOTON[es] ?? []) aro(c, X + x, Y + y, (es === 'ls' || es === 'rs' ? 17 : es === 'rt' || es === 'lb' ? 18 : 10) + late(t), 2, LUZ);
}
