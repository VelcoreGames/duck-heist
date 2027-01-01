// Máquinas de guerra: ráfagas, misiles, un láser que barre, la garra y la embestida que deja aceite ardiendo. Cada pieza rota es un ataque menos.
import { alBorde, giroRayo } from '../golpes';
import { CANVAS_HEIGHT as AL, CANVAS_WIDTH as AN, TILE_SIZE as T } from '../../game/constants';
import { codoDe } from '../estilos';
import { abanico, abre, apuntale, arrima, bala, canon, carril, corona, dado, embiste, entre, golpe, haz, lejos, signo, ve, type Hace, type Repertorio } from '../manos';

/** Barre con la ametralladora de un lado al otro. Se cruza caminando en contra. */
const rafaga: Hace = o => {
  const { t, f, n, m, q } = o, apunta = 28 - f * 3, cada = n > 1 ? 4 : 5, tiros = 11 + Math.min(n, 2) * 2 + f * 3, uno = apunta + tiros * cada + 10, veces = f > 0 && n ? 2 : 1, i = Math.floor((t - 1) / uno), k = (t - 1) % uno + 1; if (i >= veces) return true;
  if (k === 1) { m.avisa('aim'); q.recover = (i % 2 ? -1 : 1) * (q.id % 2 ? 1 : -1); } if (k <= apunta) { ve(o); haz(o, 'apunta', k / apunta); q.mira = q.moveAngle = apuntale(o); q.telegraph = k / apunta; return; } q.telegraph = 0; haz(o, 'dispara', (k - apunta) / (tiros * cada)); const j = (k - apunta) / cada; if (!Number.isInteger(j) || j > tiros) return;
  const s = (j / tiros * 2 - 1) * (.62 + f * .08) * q.recover, a = q.moveAngle, p = canon(o, a + s); m.dispara(p.x, p.y, a + s, 3.3 + m.piso * .08, bala(o)); if (n > 1 && f && j % 3 === 0) m.dispara(p.x, p.y, a - s, 2.6, bala(o)); if (j % 2) m.ruido('ametralla', o.x);
};
/** Misiles que caen donde estás, donde vas a estar y alrededor. */
export const misiles: Hace = o => {
  const { t, f, n, m } = o, carga = 26, cada = 11 - f, cuantos = 4 + f * 2 + Math.min(n, 2) * 2; if (t === 1) m.avisa('aim'); if (t <= carga) { haz(o, 'carga', t / carga); ve(o); o.q.telegraph = t / carga; return; } o.q.telegraph = 0; haz(o, 'dispara', (t - carga) / (cada * cuantos)); ve(o); const i = (t - carga - 1) / cada;
  if (Number.isInteger(i) && i < cuantos) { const k = i % 3, g = dado(0, 6.283), r = k === 2 ? dado(44, 84) : k ? 0 : 10; golpe(o, { k: 'disco', fx: 'misil', x: entre(m.x + m.vx * (k === 1 ? 26 : 0) + Math.cos(g) * r, T + 14, AN - T - 14), y: entre(m.y + m.vy * (k === 1 ? 26 : 0) + Math.sin(g) * r, T + 14, AL - T - 14), avisa: 50 - f * 3, r: n > 1 ? 29 : 25, dura: 20 }); m.ruido('misil', o.x); } return t > carga + cada * cuantos + 24;
};
/** Un rayo que da la vuelta a la sala. Hay que correrle por delante, o saltarlo. */
const laser: Hace = o => {
  const { t, f, n, m, q } = o, apunta = 44, dura = 104 + f * 16 + n * 6, dos = n > 1 && f > 1; if (t === 1) { m.avisa('charge'); ve(o); const s = signo(), a = apuntale(o) - s * .95, c = codoDe(q); q.mira = a; for (const g of dos ? [0, Math.PI] : [0]) golpe(o, { x: c.x, y: c.y, r: g ? 6 : c.l, k: 'rayo', fx: 'laser', avisa: apunta, de: q.id, a: a + g, giro: s * (dos ? .0115 : .0135 + f * .0018 + m.piso * .0005), l: 720, w: 12 + Math.min(n, 2) * 2, dura, viva: 999 }); }
  const g = o.c.acto?.golpes?.find(g => g.k === 'rayo' && g.de === q.id); if (t <= apunta) { haz(o, 'apunta', t / apunta); q.telegraph = t / apunta; return; } q.telegraph = 0; if (t <= apunta + dura) { haz(o, 'dispara', .5); if (g) q.mira = giroRayo(g); if (t % 12 === 0) m.ruido('laser', o.x); return; } abre(o, 54); return true;
};
/** La garra sale disparada, agarra lo que haya y regresa. */
const garra: Hace = o => {
  const { t, f, n, m, q } = o, echa = 28 - f * 3, uno = echa + 32, veces = 2 + (f > 0 ? 1 : 0), i = Math.floor((t - 1) / uno), k = (t - 1) % uno + 1; if (i >= veces) return t > uno * veces + 10; if (k === 1) m.avisa('charge'); if (k < echa - 15) { ve(o); arrima(o, 1, 110); }
  if (k === echa - 15) golpe(o, { k: 'linea', fx: 'garra', avisa: 18, a: q.moveAngle, l: Math.min([150, 200, 270][Math.min(n, 2)], alBorde(o.x, o.y, q.moveAngle)), w: [28, 32, 38][Math.min(n, 2)], dura: 24, viva: 12 });
  if (k <= echa) { haz(o, 'lado', k / echa); q.telegraph = k / echa; return; } q.telegraph = 0; haz(o, 'clava', (k - echa) / 32); if (k === echa + 3) { m.ruido('garra', o.x); m.tiembla(2.5); }
};
/** Arranca con todo y deja el aceite prendido por donde pasó. */
const arrolla: Hace = o => {
  const { t, f, n, m, q } = o, rasca = 36 - f * 4, corre = 64, uno = rasca + corre, veces = 1 + (f > 0 ? 1 : 0), i = Math.floor((t - 1) / uno), k = (t - 1) % uno + 1; if (k === 1) m.avisa('charge');
  if (k <= rasca) { if (k < rasca - 20) ve(o); if (k === rasca - 20) carril(o, 20); haz(o, 'carga', k / rasca); q.telegraph = k / rasca; if (k === 4) m.ruido('motor', o.x); return; } q.telegraph = 0; haz(o, 'corre', (k - rasca) / corre); const topo = embiste(o, 4.3 + f * .3); if (k % 9 === 0) m.quema(o.x, o.y + 8, { r: 13, avisa: 9, dura: 120 + n * 20, de: 'aceite' });
  if (!topo && k < uno) return; m.ruido('choca', o.x); m.tiembla(6); m.chispa(o.x, o.y, 12, '#ffd45e'); if (n) corona(o, 5 + n + Math.min(3, m.piso), 2.5, bala(o)); if (i + 1 >= veces) { abre(o, 60); return true; } q.turno = (i + 1) * uno;
};
/** Suelta a sus drones y se cubre con una ráfaga pareja. */
const drones: Hace = o => { const { t, f, n, m } = o; haz(o, 'carga', t / 40); ve(o); o.q.telegraph = t < 26 ? t / 26 : 0; if (t === 1) m.avisa('charge'); if (t === 26) { for (let i = 0; i < 2; i++) m.llama(['dron_policial'], 2 + Math.min(n, 2) + (f ? 1 : 0)); corona(o, 8 + n * 2, 2.4, bala(o)); m.ruido('motor', o.x); } if (t === 46 && lejos(o) > 40) abanico(o, 3 + f, .16, 3.2, bala(o)); return t > 62; };
export const MAQUINAS: Repertorio = { hace: { rafaga, misiles, laser, garra, arrolla, drones }, calla: ['laser', 'rafaga', 'arrolla'], usa: { rafaga: 'canon', laser: 'canon', garra: 'garra', arrolla: 'motor' }, plan: [
  [['rafaga', 'misiles', 'garra', 'arrolla'], ['rafaga', 'misiles', 'laser', 'arrolla', 'garra']],
  [['rafaga', 'garra', 'misiles', 'arrolla'], ['laser', 'rafaga', 'misiles', 'garra', 'arrolla']],
  [['rafaga', 'garra', 'misiles', 'arrolla', 'drones'], ['laser', 'rafaga', 'garra', 'misiles', 'arrolla', 'drones']]] };
