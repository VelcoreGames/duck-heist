// Las estelas de Se busca: lo que queda en el suelo al esquivar. Solo adornan: se pintan debajo de todos, se borran
// en menos de un segundo y no se parecen a ninguna bala. Cada una sale de los puntos por donde pasaste.
import { azar, letras, r, type Pincel } from '../game/sala/pincel';
import type { GameEngine } from '../game/types';
import type { Estela } from './sebusca';

/** `edad` va de 0, recién pisado, a 1, borrado. `i` es el cuadro en que se pisó: de ahí sale su azar, siempre el mismo. */
export interface Punto { x: number; y: number; edad: number; i: number }
/** Cuadros que dura cada punto. */
export const DURA_ESTELA = 46;

const ESTRELLA = ['...o...', '..oyo..', 'ooywyoo', 'oyyyyyo', '.oyyyo.', 'oyyoyyo', 'ooo.ooo'], INSIGNIA = { o: '#7a4a12', y: '#ffc23a', w: '#fff3c4' };
const CORAZON = ['.oo.oo.', 'orrorro', 'orwrrro', 'orrrrro', '.orrro.', '..oro..', '...o...'], ROJOS = { o: '#7a1f3a', r: '#ff5a7d', w: '#ffd3de' };
const RECIBO = ['ooooooo', 'owwwwwo', 'owggwwo', 'owwwwwo', 'owgggwo', 'owwwwwo', 'owggwwo', 'owwwwro', 'owowowo', '.o.o.o.'], PAPEL = { o: '#6d5a78', w: '#fffaf0', g: '#a9a0b4', r: '#c8324a' };
const PLUMA = ['......ooo', '....ooywo', '..ooyywyo', '.oyyywyo.', '.oyywyyo.', 'oyywyyo..', 'oywyoo...', '.owo.....', 'oo.......'], PERICO = [{ o: '#1f5a2c', y: '#58c04a', w: '#c9f2a0' }, { o: '#7a1f3a', y: '#ff5a6a', w: '#ffc6cc' }, { o: '#1c3f8a', y: '#4a9bff', w: '#c9e6ff' }];
const HOGAZA = ['.oooooo.', 'oylylyyo', 'oyyyyydo', 'odddddo.', '.ooooo..'], ORO = { o: '#7a4a12', y: '#ffd45e', l: '#fff6cf', d: '#d98f22' };
/** Los que se ven sueltos salen cada tantos cuadros; así ninguno tapa al otro. */
const cada = (l: Punto[], n: number) => l.filter(p => p.i % n === 0);
const va = (k: number) => Math.max(0, Math.min(1, k));

type Pinta = (c: Pincel, l: Punto[], quieto: boolean) => void;
const PINTA: Record<Estela, Pinta> = {
  migajas: (c, l, quieto) => { for (const p of l) for (let j = 0; j < 2; j++) {
    const n = azar(p.i, j, 3), lado = n % 17 - 8, k = quieto ? 1 : va(p.edad * 3), alto = Math.sin(k * Math.PI) * 7, s = 2 + n % 2; c.globalAlpha = va(2 - p.edad * 2);
    const x = Math.round(p.x + lado * (.4 + k * .6)), y = Math.round(p.y + (n >>> 5) % 9 - 4 - alto); r(c, x, y, s + 1, s + 1, '#7a4a24'); r(c, x, y, s, s, n % 3 ? '#e2a455' : '#f8d18a'); } },
  sirena: (c, l, quieto) => { for (const p of l) for (const lado of [-1, 1]) {
    const rojo = (Math.floor(p.i / 4) + (lado > 0 ? 1 : 0) + (quieto ? 0 : Math.floor(p.edad * 7))) % 2 === 0, y = Math.round(p.y + lado * 5), x = Math.round(p.x);
    c.globalAlpha = .2 * (1 - p.edad); r(c, x - 6, y - 4, 12, 8, rojo ? '#ff3b52' : '#3f7bff'); c.globalAlpha = 1 - p.edad; r(c, x - 3, y - 1, 6, 3, rojo ? '#ff5a6a' : '#5a95ff'); r(c, x - 1, y, 3, 1, '#ffffff'); } },
  recibos: (c, l, quieto) => { for (const p of cada(l, 3)) {
    const n = azar(p.i, 1, 5), k = quieto ? .5 : p.edad; c.globalAlpha = va(2.2 - p.edad * 2.2); letras(c, Math.round(p.x - 3 + (n % 15 - 7) * (.5 + k) + (quieto ? 0 : Math.sin(p.edad * 9 + n) * 2)), Math.round(p.y - 8 - Math.sin(va(k * 1.6) * Math.PI) * 9 + (n >>> 4) % 7), RECIBO, PAPEL); } },
  insignias: (c, l, quieto) => { for (const p of cada(l, 3)) {
    const n = azar(p.i, 2, 7), k = quieto ? 1 : va(p.edad * 2.6), y = p.y - 5 + (n >>> 4) % 9 - Math.abs(Math.sin(k * Math.PI * 1.5)) * 8 * (1 - k); c.globalAlpha = va(2.4 - p.edad * 2.4); letras(c, Math.round(p.x - 3 + (n % 13 - 6)), Math.round(y), ESTRELLA, INSIGNIA); } },
  vapor: (c, l, quieto) => { for (const p of cada(l, 2)) {
    const n = azar(p.i, 3, 9), k = quieto ? .4 : p.edad, R = 3 + k * 6, x = Math.round(p.x + n % 9 - 4), y = Math.round(p.y - 2 - k * 12); c.globalAlpha = .8 * (1 - p.edad) ** 1.8;
    for (const [a, b, s, t] of [[0, 0, 1.12, '#7fa3b8'], [0, 0, .96, '#cfe3ea'], [-.5, -.35, .72, '#fffdf6'], [.55, -.2, .6, '#eef7f9']] as const) { c.fillStyle = t; c.beginPath(); c.arc(x + a * R, y + b * R, R * s, 0, 7); c.fill(); } } },
  chispas: (c, l, quieto) => { for (const p of l) for (let j = 0; j < 3; j++) {
    const n = azar(p.i, j, 11), a = n % 628 / 100, k = quieto ? .35 : va(p.edad * 1.5), d = 3 + k * (9 + n % 9), x = Math.round(p.x + Math.cos(a) * d), y = Math.round(p.y + Math.sin(a) * d * .7 + k * k * 8); c.globalAlpha = va(1.5 - p.edad * 1.7);
    r(c, x - 1, y - 1, 3, 3, '#ff8a2e'); r(c, x, y, 2, 2, n % 2 ? '#ffe066' : '#fffbe0'); if (k < .5) r(c, x - Math.round(Math.cos(a) * 3), y - Math.round(Math.sin(a) * 2), 1, 1, '#ffc23a'); } },
  corazones: (c, l, quieto) => { for (const p of cada(l, 3)) {
    const n = azar(p.i, 4, 13), k = quieto ? .2 : p.edad; c.globalAlpha = va(2 - p.edad * 2); letras(c, Math.round(p.x - 3 + (n % 15 - 7) + (quieto ? 0 : Math.sin(p.edad * 8 + n) * 2)), Math.round(p.y - 3 + (n >>> 4) % 9 - k * 16), CORAZON, ROJOS); } },
  plumas: (c, l, quieto) => { for (const p of cada(l, 2)) {
    const n = azar(p.i, 5, 17), k = quieto ? 1 : p.edad, vuela = Math.sin(va(k * 1.8) * Math.PI) * 10, lado = quieto ? 0 : Math.sin(p.edad * 10 + n) * 4; c.globalAlpha = va(2 - p.edad * 2);
    c.save(); c.translate(Math.round(p.x + (n % 17 - 8) + lado), Math.round(p.y - 2 + (n >>> 4) % 9 - vuela)); if (n % 2) c.scale(-1, 1); letras(c, -4, -4, PLUMA, PERICO[Math.floor(p.i / 2) % 3]); c.restore(); } },
  relampagos: (c, l, quieto) => { for (let j = 1; j < l.length; j++) {
    const a = l[j - 1], b = l[j]; if (Math.hypot(a.x - b.x, a.y - b.y) > 40) continue; const salto = quieto ? 0 : Math.floor(b.edad * 9), q = (p: Punto, s: number) => azar(p.i, s, 19 + salto) % 15 - 7;
    c.globalAlpha = va(1.25 - b.edad * 1.4); c.lineCap = 'round'; const traza = () => { c.beginPath(); c.moveTo(a.x + q(a, 1), a.y + q(a, 2)); c.lineTo(b.x + q(b, 1), b.y + q(b, 2)); c.stroke(); };
    c.strokeStyle = '#2f6bff'; c.lineWidth = 5; traza(); c.strokeStyle = '#7fe0ff'; c.lineWidth = 3; traza(); c.strokeStyle = '#ffffff'; c.lineWidth = 1; traza();
    if (azar(b.i, 7) % 3 === 0) { c.strokeStyle = '#7fe0ff'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(b.x + q(b, 1), b.y + q(b, 2)); c.lineTo(b.x + q(b, 1) * 2.4, b.y + q(b, 2) * 2 + 4); c.stroke(); } } },
  dorada: (c, l, quieto) => {
    c.lineCap = 'round'; for (const [color, g] of [['#b56a14', 13], ['#ffc23a', 9], ['#fff0a6', 4]] as const) for (let j = 1; j < l.length; j++) {
      const a = l[j - 1], b = l[j]; if (Math.hypot(a.x - b.x, a.y - b.y) > 40) continue; c.globalAlpha = .75 * (1 - b.edad); c.strokeStyle = color; c.lineWidth = Math.max(1, g * (1 - b.edad)); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); }
    for (const p of l) { const n = azar(p.i, 6, 23), k = quieto ? .3 : p.edad, x = Math.round(p.x + n % 21 - 10), y = Math.round(p.y + (n >>> 5) % 13 - 6 - k * 10); c.globalAlpha = va(1.6 - p.edad * 1.6);
      if (p.i % 5 === 0) letras(c, x - 4, y - 2, HOGAZA, ORO); else { const s = (n >>> 3) % 2 + 1; r(c, x - s, y, s * 2 + 1, 1, '#fff6cf'); r(c, x, y - s, 1, s * 2 + 1, '#fff6cf'); } } },
};

/** Pinta el rastro completo. Con menos movimiento los dibujos se quedan quietos y solo se desvanecen. */
export function pintaEstela(c: Pincel, id: Estela, puntos: Punto[], quieto = false) {
  const l = puntos.filter(p => p.edad >= 0 && p.edad < 1); if (!l.length) return;
  c.save(); PINTA[id](c, l, quieto); c.restore();
}

const pisadas = new WeakMap<GameEngine, { puntos: Punto[]; sala: string; cuadro: number }>();
/** Lo que va quedando en el suelo mientras se juega. Se llama en cada cuadro que se pinta; solo mira el juego, no lo toca. */
export function dejaEstela(c: Pincel, e: GameEngine) {
  const id = e.seBusca.estela, p = e.player, sala = `${e.map.floorIndex}:${e.currentKey}`; if (!id) { pisadas.delete(e); return; }
  let m = pisadas.get(e); if (!m || m.sala !== sala || e.frame < m.cuadro) pisadas.set(e, m = { puntos: [], sala, cuadro: -1 });
  if (p.dashTimer > 0 && e.frame !== m.cuadro) m.puntos.push({ x: p.x + 7, y: p.y + 15, edad: 0, i: e.frame }); m.cuadro = e.frame;
  m.puntos = m.puntos.filter(q => (q.edad = (e.frame - q.i) / DURA_ESTELA) < 1); pintaEstela(c, id, m.puntos, !!e.settings.reduceMotion);
}

/** Muestra para los menús: alguien cruza esquivando y vuelve a empezar cada `VUELTA` segundos. Regresa dónde va. */
export const VUELTA = 2.2;
export function muestraEstela(c: Pincel, id: Estela, t: number, desde: number, hasta: number, y: number, quieto = false): { x: number; esquiva: boolean } {
  const cuadro = quieto ? 40 : Math.floor(t % VUELTA * 60), sale = 24, pasos = 14, x = (n: number) => desde + (hasta - desde) * va((n - sale) / pasos), l: Punto[] = [];
  for (let n = sale; n <= Math.min(cuadro, sale + pasos); n++) l.push({ x: x(n), y, edad: (cuadro - n) / DURA_ESTELA, i: n });
  pintaEstela(c, id, l, quieto); return { x: x(cuadro), esquiva: cuadro > sale && cuadro < sale + pasos };
}
