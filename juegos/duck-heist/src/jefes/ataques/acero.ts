// Guardia de Acero: pelean con la guardia alta. Tajos, estocadas, muros de lanzas y un molinete que los deja mareados.
import { alBorde } from '../golpes';
import { CANVAS_HEIGHT as AL, CANVAS_WIDTH as AN, TILE_SIZE as T } from '../../game/constants';
import { abanico, abre, anda, arrima, bala, corona, dado, entre, entero, golpe, hacia, haz, lejos, signo, ve, type Hace, type Repertorio, type Turno } from '../manos';

const brazo = (o: Turno) => [62, 78, 98, 108][o.n];
/** Tajos en arco, uno tras otro. Entre más lejos, más seguro; por la espalda no llega. */
const tajo: Hace = o => {
  const { t, f, n, m, q } = o, echa = 30 - f * 3, uno = echa + 22, veces = 2 + (f > 0 ? 1 : 0) + (n > 2 ? 1 : 0), i = Math.floor((t - 1) / uno), k = (t - 1) % uno + 1; if (i >= veces) return t > uno * veces + 16;
  if (k === 1) m.avisa('charge'); if (k < echa - 12) { ve(o); arrima(o, 2.6, brazo(o) * .6); }
  if (k === echa - 12) golpe(o, { k: 'cono', fx: 'tajo', avisa: 15, a: q.moveAngle, r: brazo(o), abre: 2.1, dura: 14 });
  if (k <= echa) { haz(o, 'lado', k / echa); q.telegraph = k / echa; return; } q.telegraph = 0; haz(o, 'barre', (k - echa) / 22); if (k === echa + 3) m.ruido('tajo', o.x); if (k < echa + 8) anda(o, Math.cos(q.moveAngle) * 2, Math.sin(q.moveAngle) * 2);
};
/** Junta la punta al cuerpo y se clava derecho. */
const estocada: Hace = o => {
  const { t, f, n, m, q } = o, junta = 30 - f * 3, uno = junta + 30, veces = 1 + (n ? 1 : 0) + (f > 0 ? 1 : 0), i = Math.floor((t - 1) / uno), k = (t - 1) % uno + 1, l = [150, 190, 250][Math.min(n, 2)]; if (i >= veces) return t > uno * veces + 14;
  if (k === 1) m.avisa('aim'); if (k < junta - 14) ve(o); if (k === junta - 14) golpe(o, { k: 'linea', fx: 'punta', avisa: 17, a: q.moveAngle, l: Math.min(l, alBorde(o.x, o.y, q.moveAngle)), w: [28, 32, 38][Math.min(n, 2)], dura: 16, viva: 8 });
  if (k <= junta) { haz(o, 'junta', k / junta); q.telegraph = k / junta; return; } q.telegraph = 0; haz(o, 'clava', (k - junta) / 30); if (k === junta + 2) m.ruido('tajo', o.x); if (k > junta + 1 && k < junta + 13) anda(o, Math.cos(q.moveAngle) * (l - 70) / 11, Math.sin(q.moveAngle) * (l - 70) / 11);
};
/** Azota el arma y cruza la sala una fila de lanzas con un solo paso. */
const muro: Hace = o => {
  const { t, f, n, m, q } = o, sube = 36, cada = 46, veces = 1 + (f > 0 ? 1 : 0) + (f > 1 && n > 1 ? 1 : 0), i = Math.floor((t - 1) / (sube + cada)), k = (t - 1) % (sube + cada) + 1; if (i >= veces) return true; ve(o);
  if (k === 1) m.avisa('charge'); if (k <= sube) { haz(o, 'alza', k / sube); q.telegraph = k / sube; return; } q.telegraph = 0; haz(o, 'pega', (k - sube) / 30); if (k !== sube + 7) return;
  const eje = i % 2 ? 'y' as const : 'x' as const, W = eje === 'x' ? AN : AL, mio = eje === 'x' ? m.x : m.y, otro = eje === 'x' ? m.y : m.x, H = eje === 'x' ? AL : AN, sale = mio > W / 2 ? T : W - T, v = (2.1 + m.piso * .08 + f * .15) * (sale < W / 2 ? 1 : -1);
  let paso = otro + signo() * dado(40, 92); if (paso < T + 34 || paso > H - T - 34) paso = otro * 2 - paso; paso = entre(paso, T + 32, H - T - 32); golpe(o, { k: 'muro', fx: 'lanzas', x: eje === 'x' ? sale : 0, y: eje === 'y' ? sale : 0, eje, avisa: 26, v, w: 18, abre: n > 1 ? 30 : 36, paso, dura: Math.ceil((W - T * 2) / Math.abs(v)), viva: 999 }); m.ruido('mazazo', o.x); m.tiembla(3);
};
/** Levanta el arma y llueven lanzas: en cruz, en fila o siguiéndote. */
const lluvia: Hace = o => {
  const { t, f, n, m } = o; haz(o, 'grita', t / 50); if (t === 1) { m.avisa('aim'); o.q.burstDelay = o.q.burstDelay || 1; } o.q.telegraph = t < 24 ? t / 24 : 0; const cae = (x: number, y: number, avisa: number) => golpe(o, { k: 'disco', fx: 'lanza', x: entre(x, T + 12, AN - T - 12), y: entre(y, T + 12, AL - T - 12), avisa, r: 20, dura: 26 });
  if (t === 24) { const q = entero(3), c = 5 + Math.min(n, 2) * 2 + f * 2; if (q === 0) for (let i = 0; i < c; i++) { const s = (i >> 1) * 34 * (i % 2 ? 1 : -1); cae(m.x + s, m.y, 42 + i * 2); if (n && i) cae(m.x, m.y + s, 46 + i * 2); } else if (q === 1) { const a = dado(0, 3.14), b = a + 1.571; for (let i = 0; i < c; i++) for (const s of n ? [-1, 1] : [0]) { const u = (i - (c - 1) / 2) * 36; cae(m.x + Math.cos(a) * u + Math.cos(b) * s * 24, m.y + Math.sin(a) * u + Math.sin(b) * s * 24, 40 + i * 4); } } else for (let i = 0; i < c; i++) { const g = i * 2.4, r = i ? 30 + i * 9 : 0; cae(m.x + Math.cos(g) * r, m.y + Math.sin(g) * r, 42 + i * 3); } }
  if (t > 40 && t % 16 === 0 && t < 40 + 16 * (2 + f + Math.min(n, 2))) cae(m.x + m.vx * 14, m.y + m.vy * 14, 36); return t > 96 + f * 16;
};
/** Sube la guardia y camina: de frente no le entra nada. Al final empuja con todo y se queda abierto. */
const guardia: Hace = o => {
  const { t, f, n, m, q } = o, dura = 92 - f * 8, a = hacia(o); if (t === 1) m.ruido('clang', o.x);
  if (t <= dura) { q.cubre = true; haz(o, 'cubre', t / dura); ve(o); if (lejos(o) > 58) anda(o, Math.cos(a) * m.paso * 1.25, Math.sin(a) * m.paso * 1.25); if (t % (34 - f * 4) === 0) { abanico(o, 3 + (n > 1 ? 2 : 0), .2, 3, bala(o), t); m.ruido('avienta', o.x); } if (t === dura - 18) { m.avisa('charge'); golpe(o, { k: 'cono', fx: 'tajo', avisa: 24, a: q.moveAngle, r: brazo(o) * 1.1, abre: 2.5, dura: 14 }); } q.telegraph = t > dura - 18 ? (t - dura + 18) / 18 : 0; return; }
  q.cubre = undefined; q.telegraph = 0; haz(o, 'barre', (t - dura) / 22); if (t === dura + 6) { m.ruido('tajo', o.x); m.tiembla(4); corona(o, 6 + n * 2, 2.6, bala(o)); } if (t > dura + 22) { abre(o, 72 - f * 6); return true; }
};
/** Da de vueltas con el arma estirada, persiguiéndote. Después no sabe ni dónde está. */
const molinete: Hace = o => {
  const { t, f, n, m, q } = o, avisa = 28, dura = 96 + f * 14, r = [42, 50, 60, 66][n]; if (t === 1) { m.avisa('charge'); ve(o); golpe(o, { k: 'disco', fx: 'giro', avisa, de: q.id, r, dura, viva: 999 }); }
  if (t <= avisa) { haz(o, 'lado', t / avisa); q.telegraph = t / avisa; return; } q.telegraph = 0; if (t <= avisa + dura) { haz(o, 'gira', (t - avisa) / dura); const a = hacia(o), v = Math.min(2.05, 1.45 + f * .15 + m.piso * .05); q.moveAngle = a; anda(o, Math.cos(a) * v, Math.sin(a) * v); if (t % 14 === 0) m.ruido('tajo', o.x); if (t % (16 - f * 2) === 0) m.dispara(o.x, o.y - 8, t * .55, 2.5, bala(o)); return; }
  abre(o, 84 - f * 8); return true;
};
export const ACERO: Repertorio = { hace: { tajo, estocada, muro, lluvia, guardia, molinete }, calla: ['estocada', 'molinete', 'guardia'], plan: [
  [['tajo', 'lluvia', 'estocada', 'molinete'], ['tajo', 'estocada', 'lluvia', 'molinete', 'guardia']],
  [['tajo', 'muro', 'estocada', 'guardia'], ['tajo', 'muro', 'molinete', 'estocada', 'lluvia', 'guardia']],
  [['tajo', 'muro', 'estocada', 'lluvia', 'guardia'], ['molinete', 'tajo', 'muro', 'lluvia', 'estocada', 'guardia'], ['molinete', 'estocada', 'muro', 'tajo', 'lluvia', 'guardia']]] };
