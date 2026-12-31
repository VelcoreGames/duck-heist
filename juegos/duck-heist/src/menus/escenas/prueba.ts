// La sala de prueba de Ajustes: una pelea chica donde se ve, en el momento, qué cambia cada opción.
// El temblor usa la misma cuenta que la partida (src/game/engine.ts).
import { pintaBala } from '../../game/balas';
import { drawHeldWeapon } from '../../game/heldWeapons';
import { drawKawaiiDuck } from '../../game/kawaiiDuck';
import { drawKawaiiEnemy } from '../../game/kawaiiEnemies';
import { disco, r, type Pincel } from '../../game/sala/pincel';
import type { Settings } from '../../game/types';
import { salon } from './banco';

const letra = (c: Pincel, s: string, x: number, y: number, alto: number, color: string) => {
  c.font = `${alto}px "Jersey 15",sans-serif`; c.textAlign = 'center'; c.fillStyle = '#1d1026'; for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) c.fillText(s, x + a, y + b); c.fillStyle = color; c.fillText(s, x, y);
};
const CICLO = 2.4;
export function pintaPrueba(c: Pincel, w: number, h: number, t: number, s: Pick<Settings, 'shake' | 'damageNumbers' | 'reduceMotion'>, aspecto: string) {
  const k = t % CICLO, y = Math.round(h * .6), x = Math.round(w * .24), gx = Math.round(w * .76), golpe = k - 1.5;
  c.save();
  // Un pan explota en cada vuelta: con el temblor en 0 la cámara ni se mueve.
  if (golpe > 0 && golpe < .5 && s.shake > 0) { const a = 5 * (1 - golpe / .5) * s.shake; c.translate(Math.round(Math.sin(t * 91) * a), Math.round(Math.cos(t * 77) * a)); }
  salon(c, w + 12, h + 12, 0);
  disco(c, x, y, 11, '#1d102655', .3); disco(c, gx, y, 12, '#1d102655', .3);
  c.save(); c.translate(x - 18, y - 36); c.scale(1.2, 1.2); drawKawaiiDuck(c, 0, 0, s.reduceMotion ? 0 : t * 37, 'right', { aspecto }); c.restore();
  c.save(); c.translate(x + 9, y - 11); c.scale(1.2, 1.2); drawHeldWeapon(c, 'quack_blaster'); c.restore();
  const herido = [.55, .95, 1.35].some(m => k > m && k < m + .12) || (golpe > 0 && golpe < .16), empuja = golpe > 0 && golpe < .5 ? 9 * (1 - golpe / .5) : 0;
  drawKawaiiEnemy(c, 'policia_pato', gx - 19 + empuja, y - 38, 38, s.reduceMotion ? 0 : t * 30, herido, -1, { moving: !s.reduceMotion });
  for (const m of [.2, .6, 1]) { const q = (k - m) / .35; if (q > 0 && q < 1) { c.save(); c.translate(Math.round(x + 24 + (gx - x - 38) * q), y - 15); pintaBala(c, 'cuac', 0); c.restore(); } }
  if (golpe > 0 && golpe < .4) { const q = golpe / .4; disco(c, gx, y - 14, 8 + q * 26, `rgba(255,194,58,${.7 * (1 - q)})`); disco(c, gx, y - 14, 5 + q * 14, `rgba(255,243,216,${.8 * (1 - q)})`); for (let i = 0; i < 8; i++) r(c, Math.round(gx + Math.cos(i * .785) * q * 40), Math.round(y - 14 + Math.sin(i * .785) * q * 26), 3, 3, '#ffc23a'); }
  if (s.damageNumbers) for (const [m, n, g] of [[.55, '8', 13], [.95, '8', 13], [1.35, '9', 13], [1.5, '26', 22]] as const) { const q = (k - m) / .8; if (q > 0 && q < 1) letra(c, n, gx + (g > 20 ? 0 : (m * 40 % 17) - 8), Math.round(y - 42 - q * 16), g, g > 20 ? '#ffc23a' : '#fff3d8'); }
  c.restore();
}

/** Bocina con sus dos medidores. `musica` y `efectos` van de 0 a 1 y salen del audio real. */
export function pintaBocina(c: Pincel, cx: number, y: number, musica: number, efectos: number, callado: boolean) {
  const T = '#1d1026', caja = '#7a4a2c', luz = '#a9683c', px = (x: number, Y: number, a: number, b: number, f: string) => r(c, cx + x, y + Y, a, b, f);
  px(-58, -104, 116, 104, T); px(-55, -101, 110, 98, caja); px(-55, -101, 110, 3, luz); px(-55, -8, 110, 5, '#5b3420');
  for (let i = 0; i < 9; i++) px(-49, -94 + i * 10, 98, 1, '#6b4027');
  for (const [x, R, n] of [[-24, 25, musica], [29, 15, efectos]] as const) {
    const yy = x < 0 ? y - 40 : y - 30, g = Math.round(n * 4); disco(c, cx + x, yy, R + 2, T); disco(c, cx + x, yy, R, '#3b2450'); disco(c, cx + x, yy, R - 4 + (g > 1 ? 1 : 0), '#2b1939'); disco(c, cx + x, yy, R * .5 + g, callado ? '#6b5a74' : '#ffc23a'); disco(c, cx + x, yy, R * .24 + g * .5, T);
  }
  px(14, -92, 34, 24, T); px(16, -90, 30, 20, '#120a1a');
  for (const [i, n, f] of [[0, musica, '#ffc23a'], [1, efectos, '#3fd6c2']] as const) for (let k = 0; k < 6; k++) px(19 + i * 14, -73 - k * 3, 10, 2, !callado && n * 6 > k + .2 ? k > 4 ? '#ff6b6b' : f : '#3b2450');
  px(-49, -112, 4, 9, T); px(45, -112, 4, 9, T); px(-49, -114, 98, 4, T); px(-47, -113, 94, 1, luz);
  if (callado) for (let i = 0; i < 26; i++) { r(c, cx - 39 + i * 3, y - 90 + i * 3, 6, 6, T); r(c, cx - 38 + i * 3, y - 89 + i * 3, 4, 4, '#ff6b6b'); }
  else for (let i = 0; i < 3; i++) { const f = (musica * 3 > i ? .75 : .12), R = 68 + i * 9; c.fillStyle = `rgba(255,224,138,${f})`; for (let a = -.5; a <= .5; a += .05) { c.fillRect(Math.round(cx + Math.cos(a) * R), Math.round(y - 50 + Math.sin(a) * R), 2, 2); c.fillRect(Math.round(cx - Math.cos(a) * R), Math.round(y - 50 + Math.sin(a) * R), 2, 2); } }
}
