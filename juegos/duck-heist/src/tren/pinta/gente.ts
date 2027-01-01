// Lo que la gente del tren enseña en la sala: su dibujo de cada momento, por dónde va a pasar, lo que lanza y lo que deja ardiendo.
// Lo que lastima lleva siempre la orilla roja, igual que en el banco.
import type { Enemy, RoomContent } from '../../game/types';
import { coronilla, pies } from '../../guardias/medida';
import { CARGA, conMaletas, depanza, dormido, sartenArriba, verde } from '../gente';
import { hasKawaiiEnemy } from '../../game/kawaiiEnemies';
import { INK, lienzo, r, TINTA, una, type Pincel } from './pluma';

const ROJO = '#c8324a', ROSA = '#ff6b7f', CREMA = '#fff3d8', ORO = '#ffc23a', VERDE = '#43c677';
export const tiene = hasKawaiiEnemy;
/** Los dibujos que solo salen en algún momento. */
export const vestidos = ['cargador_solo', 'dormilon_dormido', 'mesero_panza', 'gallo_alto', 'guardagujas_rojo'];
/** Con qué dibujo y hacia dónde mira ahora; `null` si no es del tren. */
export function vestido(q: Enemy, mira: number): { tipo: string; mira: number } | null {
  const lado = (a: number) => Math.cos(a) < 0 ? -1 : 1;
  switch (q.behavior) {
    case 'cargador': return { tipo: conMaletas(q) ? 'cargador' : 'cargador_solo', mira: lado(q.shieldAngle) };
    case 'dormilon': return { tipo: dormido(q) ? 'dormilon_dormido' : 'dormilon', mira: dormido(q) ? (q.id % 2 ? 1 : -1) : mira };
    case 'mesero': return depanza(q) ? { tipo: 'mesero_panza', mira: lado(q.moveAngle) } : { tipo: 'mesero', mira };
    case 'gallo_sarten': return { tipo: sartenArriba(q) ? 'gallo_alto' : 'gallo_sarten', mira: lado(q.shieldAngle) };
    case 'guardagujas': return { tipo: verde(q) ? 'guardagujas' : 'guardagujas_rojo', mira };
    case 'cartera': case 'revisor': case 'carbonero': return { tipo: q.type, mira }; default: return null;
  }
}
const elipse = (c: Pincel, x: number, y: number, rx: number, ry: number, color: string) => { c.fillStyle = color; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill(); };

/** Una llama en punta, en cuatro posturas; se dibuja una vez y se guarda. */
const llama = (n: number) => una(`llama:${n}`, () => {
  const l = lienzo(11, 16), alto = [13, 15, 12, 14][n], ladea = [0, 1, 0, -1][n];
  for (const [color, ancho, h] of [[TINTA, 11, alto + 1], ['#e0502c', 9, alto], ['#ff9a3d', 6, alto - 3], ['#ffe27a', 3, alto - 7]] as const) for (let y = 0; y < h; y++) { const t = y / h, w = Math.max(1, Math.round(ancho * (t < .25 ? .7 + t * 1.2 : 1.08 - (t - .25) ** 1.4 * 1.3))); r(l, 5.5 - w / 2 + ladea * t * 2, 15 - y, w, 1, color); }
  return l.canvas;
}, 48);

/** En el piso: el carril del que va a embestir, la luz del farol, y la lumbre. Va debajo de los guardias. */
export function pintaPisoGente(c: Pincel, sala: RoomContent, f: number, quieto: boolean) {
  for (const q of sala.enemies) {
    if (q.spawnAnim > 0 || q.hp <= 0) continue; const x = q.x + q.size / 2, y = q.y + q.size / 2 + 3;
    if (q.behavior === 'guardagujas') { const v = verde(q), late = quieto ? 0 : Math.sin(f * .09) * 2; c.globalAlpha = .13; elipse(c, x, q.y + q.size, 34 + late, 17 + late * .5, v ? '#7ef0a0' : ROSA); c.globalAlpha = .1; elipse(c, x, q.y + q.size, 20, 10, v ? '#d6ffd8' : '#ffd0c8'); c.globalAlpha = 1; }
    if ((q.windup ?? 0) > 0 && (q.behavior === 'mesero' || q.behavior === 'cargador')) {
      const mesero = q.behavior === 'mesero', largo = mesero ? 260 : 118, a = mesero ? q.moveAngle : q.shieldAngle, p = q.telegraph, corre = quieto ? 0 : Math.floor(f / 2) % 14;
      c.save(); c.translate(x, y); c.rotate(a); c.globalAlpha = .1 + p * .12; c.fillStyle = ROSA; c.fillRect(8, -9, largo - 8, 18); c.globalAlpha = .4 + p * .5;
      for (const s of [-10, 8]) for (let i = 10 + corre; i < largo - 6; i += 14) r(c, i, s, 7, 2, p > .6 ? CREMA : ROSA); for (let k = 0; k < 3; k++) { const i = largo * (.3 + k * .27); for (let j = 0; j < 5; j++) { r(c, i - j, -j, 2, 1, CREMA); r(c, i - j, j, 2, 1, CREMA); } } c.restore();
    }
  }
  for (const l of sala.lumbre ?? []) {
    const x = Math.round(l.x), y = Math.round(l.y);
    if (l.avisa > 0) {
      const p = 1 - l.avisa / l.total; c.globalAlpha = .2; elipse(c, x, y, l.r, l.r * .72, ROJO); c.globalAlpha = 1;
      for (const [w, color] of [[3, TINTA], [1.5, Math.floor(f / 5) % 2 ? ORO : ROSA]] as const) { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); c.ellipse(x, y, l.r, l.r * .72, 0, 0, Math.PI * 2); c.stroke(); }
      c.globalAlpha = .35 + p * .4; elipse(c, x, y, 2 + p * l.r * .4, 1 + p * l.r * .26, TINTA); c.globalAlpha = 1; continue;
    }
    // Se va haciendo chica al apagarse, pero la orilla roja sigue siendo hasta donde quema.
    const queda = Math.min(1, l.dura / 26), R = l.r * (.55 + .45 * queda), g = quieto ? 0 : Math.floor(f / 6); c.globalAlpha = .28 * queda; elipse(c, x, y, R + 5, R * .72 + 4, '#ff9a3d'); c.globalAlpha = Math.max(.35, queda);
    elipse(c, x, y, R + 1, R * .72 + 1, TINTA); elipse(c, x, y, R, R * .72, ROJO); if (l.de === 'crepa') { elipse(c, x, y, R - 3, R * .72 - 2, '#c98a2e'); elipse(c, x, y, R - 6, R * .72 - 4, '#f0c052'); for (const [a, b] of [[-7, -3], [6, 2], [-2, 6], [9, -6]]) r(c, x + a, y + b, 3, 2, '#92601f'); } else if (l.de === 'masa') { elipse(c, x, y, R - 2, R * .72 - 1.5, '#4a2b22'); elipse(c, x, y, R - 6, R * .72 - 4, '#7a4a32'); for (const [a, b] of [[-8, -3], [5, 2], [-2, 5], [8, -5], [-1, -6]]) { const k = quieto ? 2 : 1.4 + (Math.sin(f * .09 + a) + 1) * 1.1; elipse(c, x + a, y + b, k + 1, k * .8 + .6, '#2a1210'); elipse(c, x + a, y + b, k, k * .8, '#ffb04a'); } } else if (l.de === 'aceite') { elipse(c, x, y, R - 2, R * .72 - 1.5, '#191430'); c.globalAlpha = .7 * queda; elipse(c, x - R * .2, y - R * .2, R * .42, R * .2, '#5a4f8a'); elipse(c, x - R * .24, y - R * .24, R * .2, R * .07, '#c9b6ff'); c.globalAlpha = Math.max(.35, queda); } else { elipse(c, x, y, R - 2, R * .72 - 1.5, '#3c3654'); r(c, x - 4, y - 2, 4, 3, '#ff9a3d'); r(c, x + 2, y + 1, 3, 2, '#ffd45e'); }
    const n = l.de === 'crepa' ? 5 : l.de === 'masa' ? 0 : 3; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + .4, d = R * (l.de === 'crepa' ? .62 : .5), h = Math.round((l.de === 'crepa' ? 14 : 12) * queda); if (h > 3) c.drawImage(llama((g + i) % 4), Math.round(x + Math.cos(a) * d - 4), Math.round(y + Math.sin(a) * d * .66 - h + 3), 9, h); }
    c.globalAlpha = 1;
  }
}
/** Encima de cada quien: las zetas del dormido, lo que le queda a las maletas, el sartén que regresa balas y la prisa del farol verde. */
export function pintaGesto(c: Pincel, q: Enemy, f: number, quieto: boolean) {
  if (q.spawnAnim > 0 || q.hp <= 0) return; const x = Math.round(q.x + q.size / 2), y = Math.round(coronilla(q)), h = q.hp < q.maxHp ? 6 : 0;
  if ((q.prisa ?? 0) > 0) { const k = quieto ? 0 : Math.floor(f / 5) % 3; for (let i = 0; i < 2; i++) { const yy = Math.round(pies(q)) - i * 4 - k; for (let j = 0; j < 3; j++) { r(c, x - q.size / 2 - 5 - j, yy + j, 2, 2, i ? VERDE : '#d6ffd8'); r(c, x - q.size / 2 - 3 + j - 2, yy + j, 2, 2, i ? VERDE : '#d6ffd8'); } } }
  if (dormido(q)) { for (let i = 0; i < 2; i++) { const t = quieto ? .4 + i * .3 : (f * .012 + i * .5) % 1, zx = x + 8 + Math.round(t * 9), zy = y + 6 - Math.round(t * 18), s = i ? 5 : 4; c.globalAlpha = Math.min(1, (1 - t) * 2.2); r(c, zx - 1, zy - 1, s + 2, s + 2, INK); r(c, zx, zy, s, 1, CREMA); r(c, zx, zy + s - 1, s, 1, CREMA); for (let j = 1; j < s - 1; j++) r(c, zx + s - 1 - j, zy + j, 1, 1, CREMA); } c.globalAlpha = 1; return; }
  if (conMaletas(q)) { const n = CARGA.tiros, v = n - (q.aguante ?? 0); if (v < n) for (let i = 0; i < n; i++) { const px = x - n * 3 + i * 6; r(c, px, y - 7 - h, 6, 5, INK); r(c, px + 1, y - 6 - h, 4, 3, i < v ? ORO : '#5b5680'); } }
  // El sartén se ve en su mano; en el piso, el lado del que regresa las balas.
  if (sartenArriba(q)) { const py = pies(q) - 3, abre = 1.05; c.save(); for (const [w, color] of [[5, INK], [3, '#8388b0'], [1, '#e8fbff']] as const) { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); c.ellipse(x, py, 27, 16, 0, q.shieldAngle - abre + (5 - w) * .03, q.shieldAngle + abre - (5 - w) * .03); c.stroke(); } if (q.burst > 6) { c.globalAlpha = .7; c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.beginPath(); c.ellipse(x, py, 31, 19, 0, q.shieldAngle - .5, q.shieldAngle + .5); c.stroke(); } c.restore(); }
}
/** Lo que viene por el aire: el crepé o la brasa, de la mano de quien lo lanzó a su marca. */
export function pintaVuelo(c: Pincel, sala: RoomContent, f: number) {
  for (const l of sala.lumbre ?? []) {
    if (l.avisa <= 0 || !l.desde) continue; const p = 1 - l.avisa / l.total, x = Math.round(l.desde.x + (l.x - l.desde.x) * p), y = Math.round(l.desde.y + (l.y - l.desde.y) * p - Math.sin(p * Math.PI) * 46);
    if (l.de === 'crepa') { const a = Math.floor(f / 4) % 2 ? 4 : 7; elipse(c, x, y, 12, a + 1, ROJO); elipse(c, x, y, 11, a, '#c98a2e'); elipse(c, x, y, 9, a - 2, '#ffd98a'); r(c, x - 4, y - 1, 3, 2, '#92601f'); r(c, x + 3, y, 3, 1, '#92601f'); }
    else if (l.de === 'masa') { elipse(c, x, y, 9, 9, ROJO); elipse(c, x, y, 7.6, 7.6, '#5b3728'); elipse(c, x - 1, y - 2, 5.4, 4.6, '#8a5738'); r(c, x - 3, y - 1, 4, 1, '#ffcf5a'); r(c, x + 1, y - 1, 1, 4, '#ff8a3d'); }
    else { const g = Math.floor(f / 3) % 2; c.globalAlpha = .4; elipse(c, x, y, 8, 8, '#ff9a3d'); c.globalAlpha = 1; elipse(c, x, y, 5, 5, ROJO); elipse(c, x, y, 4, 4, '#3c3654'); r(c, x - 2 + g, y - 2, 3, 2, '#ffd45e'); r(c, x, y + 1, 2, 1, '#ff9a3d'); }
  }
}
/** Las balas de la gente del tren, centradas en (0, 0). Dice si era una de ellas. */
export function pintaBalaTren(c: Pincel, tipo: string, f: number): boolean {
  if (tipo === 'carta') {
    r(c, -6, -4, 12, 8, ROJO); r(c, -5, -3, 10, 6, CREMA); for (let i = 0; i < 4; i++) { r(c, -5 + i, -3 + i, 2, 1, '#c98a5a'); r(c, 3 - i, -3 + i, 2, 1, '#c98a5a'); } r(c, -1, -1, 2, 2, ROSA); return true;
  }
  if (tipo === 'plato') { elipse(c, 0, 0, 6, 6, ROJO); elipse(c, 0, 0, 5, 5, '#ffffff'); elipse(c, 0, 0, 3, 3, '#cbd3e6'); elipse(c, 0, 0, 2.1, 2.1, '#f3eefa'); const a = f * .3; r(c, Math.cos(a) * 3.6 - 1, Math.sin(a) * 3.6 - 1, 2, 2, ROSA); return true; }
  if (tipo === 'pluma_buho') { const cae = (color: string, m: number) => { for (let x = -5; x <= 5; x++) { const h = [1, 2, 3, 3, 3, 3, 3, 2, 2, 1, 1][x + 5] + m; r(c, x, -h, m ? 2 : 1, h * 2, color); } }; r(c, -9, -1, 5, 2, ROJO); cae(ROJO, 1); cae('#e8c79c', 0); for (const x of [-3, 0, 3]) r(c, x, -2, 1, 4, '#8c6240'); r(c, -7, 0, 11, 1, CREMA); return true; }
  return false;
}
