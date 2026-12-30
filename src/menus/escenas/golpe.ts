// Los seis pasos de un atraco, actuados. Cómo jugar enseña el que estés leyendo.
import { pintaBala } from '../../game/balas';
import { FINAL_BOSS_ID } from '../../game/data';
import { drawHeldWeapon } from '../../game/heldWeapons';
import { drawItemIcon } from '../../game/itemArt';
import { drawKawaiiDuck, type KawaiiDuckPose } from '../../game/kawaiiDuck';
import { drawKawaiiEnemy } from '../../game/kawaiiEnemies';
import { drawKawaiiExtra } from '../../game/kawaiiProps';
import { drawKawaiiDoor } from '../../game/kawaiiRoom';
import { disco, r, type Pincel } from '../../game/sala/pincel';
import { drawBoss } from '../../game/sprites';
import { salon } from './banco';

const lim = (k: number) => Math.max(0, Math.min(1, k)), en = (t: number, a: number, b: number) => (t - a) / (b - a), L = (a: number, b: number, k: number) => a + (b - a) * lim(k), va = (k: number) => k > 0 && k < 1;
const CORAZON = ['.xx.xx.', 'xrrxrrx', 'xrlrrrx', 'xrrrrrx', '.xrrrx.', '..xrx..', '...x...'];
const corazones = (c: Pincel, cx: number, y: number, n: number, de: number) => { r(c, cx - de * 8 - 4, y, de * 16 + 8, 20, '#1d1026cc'); for (let i = 0; i < de; i++) CORAZON.forEach((f, j) => [...f].forEach((q, k) => { if (q !== '.') r(c, cx - de * 8 + 1 + i * 16 + k * 2, y + 3 + j * 2, 2, 2, q === 'x' ? '#120a1a' : i >= n ? '#6b4a5e' : q === 'l' ? '#ff9aa8' : '#e0405a'); })); };
function pato(c: Pincel, x: number, y: number, t: number, pose: KawaiiDuckPose, aspecto: string, anda = false, arma = true) {
  disco(c, x, y, 11, '#1d102655', .3); c.save(); c.translate(Math.round(x) - 18, Math.round(y) - 36); c.scale(1.2, 1.2); drawKawaiiDuck(c, 0, 0, t * 37, pose, { moving: anda, aspecto }); c.restore();
  if (arma) { c.save(); c.translate(Math.round(x) + 9, Math.round(y) - 11); c.scale(1.2, 1.2); drawHeldWeapon(c, 'quack_blaster'); c.restore(); }
}
const guardia = (c: Pincel, id: string, x: number, y: number, t: number, herido = false) => { disco(c, x, y, 12, '#1d102655', .3); drawKawaiiEnemy(c, id, x - 19, y - 38, 38, t * 30, herido, -1, { moving: true }); };
const puf = (c: Pincel, x: number, y: number, k: number) => { if (va(k)) for (let i = 0; i < 8; i++) r(c, Math.round(x + Math.cos(i * .785) * (4 + k * 22)), Math.round(y + Math.sin(i * .785) * (4 + k * 16)), 4 - Math.floor(k * 3), 4 - Math.floor(k * 3), i % 2 ? '#fff3d8' : '#ffc23a'); };

export const PASOS = 6;
/** Pinta el paso `n` (0 a 5) en el segundo `t`. */
export function pintaPaso(c: Pincel, w: number, h: number, t: number, n: number, yo: string) {
  const y = Math.round(h * .62), cx = Math.round(w / 2), k = t % 4.4;
  salon(c, w, h, [0, 1, 3, 2, 4, 5][n]);
  if (n === 0) {
    const abre = lim(en(k, 2.7, 3.1)); drawKawaiiDoor(c, cx - 16, 0, 'N', 'normal', abre <= 0, abre, 0, 0);
    [[.72, 0, 1.3], [.86, 26, 2.4]].forEach(([a, b, m]) => { const X = w * a, Y = y - 8 + b; if (k < m) guardia(c, 'policia_pato', X, Y, t, va(en(k, m - .7, m - .55))); else puf(c, X, Y - 16, en(k, m, m + .5)); });
    pato(c, w * .22, y, t, 'right', yo); for (let i = 0; i < 6; i++) { const q = en(k, .2 + i * .36, .55 + i * .36); if (va(q) && k < 2.4) { c.save(); c.translate(Math.round(L(w * .22 + 24, w * (i < 3 ? .68 : .82), q)), Math.round(L(y - 15, y - 22 + (i < 3 ? 0 : 24), q))); pintaBala(c, 'cuac', 0); c.restore(); } }
  } else if (n === 1) {
    const ab = k > 1.2, s = lim(en(k, 1.2, 1.8)); pato(c, L(w * .16, cx - 34, en(k, 0, 1.1)), y, t, k > 2.4 ? 'down' : 'right', yo, k < 1.1, k < 2.4);
    if (s > 0) disco(c, cx + 14, y - 42, 26 * s, '#ffe08a44'); c.save(); c.translate(cx, y - 26); c.scale(1.2, 1.2); drawKawaiiExtra(c, ab ? 'chest_open' : 'chest_closed', -4, -4); c.restore();
    if (ab) [['baguette_sniper', -20, 0], ['hot_sauce', 18, .3], ['steel_wings', 48, .6]].forEach(([id, dx, d]) => { const q = lim(en(k, 1.3 + Number(d), 1.8 + Number(d))); if (q > 0) drawItemIcon(c, Math.round(cx + 14 + (Number(dx) - 4) * q - 13), Math.round(y - 22 - q * 38 + Math.sin(t * 3 + Number(dx)) * 2 - 13), String(id), 26); });
  } else if (n === 2) {
    const come = k > 1.9, vida = !come ? 2 : Math.min(5, 3 + Math.floor((k - 1.9) / .35)); pato(c, L(w * .2, cx, en(k, .4, 1.8)), y, t, come ? 'down' : 'right', yo, k > .4 && k < 1.8, false);
    if (!come) drawItemIcon(c, cx + 6, Math.round(y - 30 + Math.sin(t * 4) * 2), 'croissant', 30); else for (let i = 0; i < 6; i++) { const q = (k - 1.9 + i * .1) % .9; r(c, cx - 22 + i * 8, Math.round(y - 20 - q * 32), 3, 1, '#9df07a'); r(c, cx - 21 + i * 8, Math.round(y - 21 - q * 32), 1, 3, '#9df07a'); }
    corazones(c, cx, Math.round(y + 16), vida, 5);
  } else if (n === 3) {
    const s = 1 + Math.min(4, Math.floor(k / .8)); r(c, 0, 0, w, h, `rgba(255,60,70,${.05 + (Math.sin(t * 6) + 1) * .035 * s})`);
    for (let i = 0; i < 5; i++) { const X = cx - 48 + i * 24, on = i < s, luz = on && Math.floor(t * 3 + i) % 2 === 0; if (luz) disco(c, X, y - 66, 15, '#ff4a5a40'); r(c, X - 7, y - 60, 14, 4, '#1d1026'); r(c, X - 6, y - 70, 12, 10, on ? luz ? '#ff8a90' : '#d83a4a' : '#4a3a5a'); r(c, X - 4, y - 72, 8, 2, on ? '#ffc0c0' : '#5a4a6a'); }
    for (let i = 0; i < s; i++) guardia(c, i % 2 ? 'policia_rapido' : 'policia_pato', w * .92 - i * 19 - (k % .8) * 8, y - 12 + (i % 3) * 12, t); pato(c, w * .2, y, t, 'right', yo);
  } else if (n === 4) {
    const vida = Math.max(0, 1 - k / 3.4); c.save(); c.translate(w * .72 + (vida > 0 ? Math.sin(t * 2) * 4 : 0), y - 34); c.scale(1.55, 1.55); if (vida > 0) drawBoss(c, -18, -14, FINAL_BOSS_ID, t * 30, vida * 100, 100, Math.floor(k * 5) % 5 === 0); c.restore(); if (vida <= 0) puf(c, w * .72, y - 20, en(k, 3.4, 4.1));
    r(c, 14, 40, w - 28, 10, '#120a1a'); r(c, 16, 42, Math.round((w - 32) * vida), 6, '#e0405a'); r(c, 16, 42, Math.round((w - 32) * vida), 2, '#ff8a90');
    pato(c, w * .2, y + Math.sin(t * 2.2) * 9, t, 'right', yo, true); for (let i = 0; i < 9; i++) { const q = en(k, i * .36, .4 + i * .36); if (va(q)) { c.save(); c.translate(Math.round(L(w * .2 + 24, w * .6, q)), y - 15); pintaBala(c, 'cuac', 0); c.restore(); } }
  } else {
    const alza = lim(en(k, .8, 1.5)), corre = lim(en(k, 1.9, 4.2)), x = L(cx, w + 30, corre); for (let i = 0; i < 12; i++) { const a = i * .5236 + t * .4; r(c, Math.round(x + Math.cos(a) * 34), Math.round(y - 46 + Math.sin(a) * 30), 2, 2, '#ffe08a'); }
    pato(c, x, y, t, corre > 0 ? 'right' : 'down', yo, corre > 0, false); disco(c, x, y - 48 * alza - 4, 20, '#ffe08a44'); drawItemIcon(c, Math.round(x - 18), Math.round(y - 20 - 46 * alza - (corre ? Math.abs(Math.sin(t * 12)) * 3 : 0)), 'el_pan_dorado', 36);
    if (corre > .15) for (const [i, d] of [[0, 46], [1, 68], [2, 88]]) guardia(c, i ? 'policia_rapido' : 'policia_pato', x - d, y + i * 7 - 6, t);
  }
}
