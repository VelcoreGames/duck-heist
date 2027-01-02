// Un guardia en la sala: de lo que está haciendo saca su pose, y lleva encima todo lo que avisa. Nada de esto cambia la pelea.
import { facha } from '../atraco/pintaGuardias';
import { sartenArriba } from '../tren/gente';
import type { Enemy } from '../game/types';
import { pintaDibujo, prepara } from './figura';
import { coronilla, cuerpoDeGuardia, pies } from './medida';
import { dibujoDe, MOMENTO } from './quien';
import { S, type Andar } from './taller';
import { VUELTA, zancada } from './paso';

type Pincel = CanvasRenderingContext2D;
const entre = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
/** Lo que se acuerda de cada uno entre cuadro y cuadro, para que nada salte. */
interface Nota { f: number; x: number; y: number; anda: number; lejos: number; fase: number; rumbo: number; vel: number; baja: number; tapa: number; caido: number; abre: number; mira: number }
const notas = new WeakMap<Enemy, Nota>();
export interface Ve { quieto: boolean; gris: boolean; /** A dónde apunta. */ ang: number; /** Hacia qué lado le queda el pollito. */ dx: number; /** Dónde pisan los pollitos. */ pollos: { x: number; y: number }[]; /** Hasta dónde llega lo que va a hacer. */ alcance: number; /** La luz de su orilla en los suelos oscuros. */ filo?: string }
/** Con maletas, con sartén, con escudo: los que cubren un lado. */
const CUBRE = new Set(['shielded', 'gallo_sarten']);

/** Quién se queda sin moverse aunque lo empujen: no camina. */
function pose(q: Enemy, f: number, v: Ve): { a: Andar; tipo: string; voltea: boolean; n: Nota } {
  const va = facha(q, v.dx >= 0 ? 1 : -1), [tipo, abre0] = MOMENTO[va.tipo] ?? [va.tipo, 0], abre = q.behavior === 'gallo_sarten' ? (sartenArriba(q) ? 0 : 1) : abre0, cubre = CUBRE.has(q.behavior), x = q.x + q.size / 2, y = pies(q);
  let n = notas.get(q); if (!n) notas.set(q, n = { f, x, y, anda: 0, lejos: 0, fase: q.id * 1.7, rumbo: 1, vel: 0, baja: 0, tapa: 0, caido: 0, abre, mira: va.mira });
  if (f !== n.f) {
    const d = entre(f - n.f, 1, 8), dx = x - n.x, dy = y - n.y, largo = Math.hypot(dx, dy), corre = largo < 40 ? Math.min(largo / d, 3.4) : 0, k = 1 - .8 ** d;
    // Si el pollito queda justo arriba o abajo, no se voltea a cada rato.
    if (va.mira !== n.mira && (cubre || Math.abs(v.dx) > 5 || q.behavior === 'real' || q.behavior === 'cargador')) n.mira = va.mira;
    // El paso sale de lo que avanzó: así el pie no patina. De reversa, los pasos van al revés.
    n.anda += (entre((corre - .05) / .35) - n.anda) * k; n.vel += (corre - n.vel) * k; if (corre > .05) n.rumbo += (dx / largo * n.mira - n.rumbo) * k * .8;
    const avanza = corre * d * (n.rumbo < -.3 ? -1 : 1); n.lejos += avanza; n.fase += avanza / zancada(n.vel, dibujoDe(tipo, q.estilo)?.z) * VUELTA;
    n.baja += (Math.sin(cubre ? q.shieldAngle : v.ang) - n.baja) * k; n.caido += ((cubre && q.recover > 0 ? 1 : 0) - n.caido) * k; n.abre += (abre - n.abre) * Math.min(1, k * 1.4);
    const b = cuerpoDeGuardia(q), detras = v.pollos.some(p => Math.abs(p.x - b.x) < b.rx + 5 && p.y < y - 3 && p.y > y - b.ry * 2 - 2); n.tapa += ((detras ? 1 : 0) - n.tapa) * k * .8; n.x = x; n.y = y; n.f = f;
  }
  return { tipo, voltea: n.mira > 0, n, a: { t: v.quieto || v.gris ? q.id % 7 : f / 60 + q.id * .37, anda: v.gris ? 0 : n.anda, fase: n.fase, rumbo: n.rumbo, brio: v.quieto ? 0 : 1, tiro: entre((q.patea ?? 0) / 10), apunta: v.gris ? 0 : Math.max(entre(q.telegraph), (q.windup ?? 0) > 0 ? .7 : 0, q.chargeTimer > 0 && q.behavior === 'baton' ? .35 : 0), baja: n.baja, lejos: n.lejos, abre: n.abre, frente: cubre ? Math.abs(Math.cos(q.shieldAngle)) : 1, caido: n.caido } };
}
/** En qué parte de la zancada va ahora. */
export const faseDe = (q: Enemy) => notas.get(q)?.fase ?? 0;
const caja = (c: Pincel, color: string, x: number, y: number, w: number, h: number) => { c.fillStyle = color; c.fillRect(Math.round(x), Math.round(y), w, h); };
const TINTA = '#1d1026', ORO = '#ffc23a', CREMA = '#fff3d8', ROJO = '#ff4f6d';
/** Al llegar: un aro en el piso y una luz que lo baja. */
function llega(c: Pincel, q: Enemy, k: number) {
  const x = q.x + q.size / 2, y = pies(q), h = y - coronilla(q), color = q.elite ? '#ffd23f' : q.flying || q.behavior === 'turret' || q.behavior === 'camera' ? '#79c8d8' : '#ff8a63';
  c.save(); c.globalAlpha = .2 + .5 * (1 - k); c.strokeStyle = color; c.lineWidth = 1.5; c.beginPath(); c.ellipse(x, y, 20 - 6 * k, 6 - 2 * k, 0, 0, 6.283); c.stroke(); c.globalAlpha = .28 * (1 - k); c.fillStyle = color; c.fillRect(Math.round(x - 9 + 5 * k), Math.round(y - h - 16), Math.round(18 - 10 * k), Math.round(h + 16)); c.restore();
}
/** La raya de a dónde va su ataque, y el aviso sobre la cabeza. Sale de la altura del arma y llega a donde de verdad va a pasar. */
function avisa(c: Pincel, q: Enemy, v: Ve) {
  const t = q.telegraph; if (t <= .05) return; const x = q.x + q.size / 2, y = q.y + q.size / 2, alza = q.flying ? 20 : 15, ancha = q.behavior === 'shotgunner', largo = v.alcance * (q.behavior === 'sniper' ? 1 : t), cos = Math.cos(v.ang), sin = Math.sin(v.ang);
  c.save(); c.globalAlpha = .2 + t * .42; c.strokeStyle = ancha ? '#ff9f43' : '#ff5b4f'; c.lineWidth = ancha ? 5 : 2; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(x + cos * 14, y - alza + sin * 10); c.lineTo(x + cos * Math.max(16, largo), y + sin * Math.max(12, largo) - Math.max(0, alza * (1 - largo / 120))); c.stroke(); c.restore();
  const cy = Math.round(coronilla(q) - 15 - t * 3), cx = Math.round(x); c.globalAlpha = .6 + t * .4; caja(c, TINTA, cx - 4, cy - 1, 9, 12); caja(c, t > .7 ? '#ffffff' : ROJO, cx - 1, cy + 1, 3, 5); caja(c, t > .7 ? '#ffffff' : ROJO, cx - 1, cy + 7, 3, 2); c.globalAlpha = 1;
}
/** El polvito que levanta quien corre: uno por pisada, y se queda atrás. */
function polvo(c: Pincel, x: number, y: number, n: Nota) {
  const k = ((n.fase / Math.PI + .5) % 1 + 1) % 1, va = n.rumbo * n.mira; c.fillStyle = '#efe4d0';
  for (let i = 0; i < 3; i++) { c.globalAlpha = (1 - k) * .5 * n.anda; c.fillRect(Math.round(x - va * (5 + k * 9 + i * 3)), Math.round(y - 1 - k * (2 + i * 2) - (i === 1 ? 2 : 0)), i ? 2 : 3, 2); } c.globalAlpha = 1;
}
/** Lo que lleva sobre la cabeza: su vida si ya le pegaron, y la corona si es de élite. */
function encima(c: Pincel, q: Enemy, f: number) {
  const x = Math.round(q.x + q.size / 2), y = Math.round(coronilla(q)), herido = q.hp < q.maxHp;
  if (q.elite) { const b = y - (herido ? 13 : 9) + Math.round(S(f * .08 + q.id) * .8); caja(c, TINTA, x - 7, b - 2, 14, 9); for (const i of [-5, -1, 3]) caja(c, ORO, x + i, b - (i === -1 ? 1 : 0), 2, 4); caja(c, ORO, x - 6, b + 3, 12, 3); caja(c, CREMA, x - 6, b + 3, 12, 1); caja(c, '#ff4f6d', x - 1, b + 4, 2, 1); }
  if (herido) { const w = Math.max(18, Math.min(30, q.size + 6)), k = entre(q.hp / q.maxHp), X = Math.round(x - w / 2); caja(c, TINTA, X - 1, y - 5, w + 2, 5); caja(c, '#5d2b3b', X, y - 4, w, 3); caja(c, q.elite ? '#ffd85e' : k < .3 ? '#ff6b5e' : '#e2515f', X, y - 4, Math.max(1, Math.round(w * k)), 3); c.globalAlpha = .35; caja(c, '#ffffff', X, y - 4, Math.max(1, Math.round(w * k)), 1); c.globalAlpha = 1; }
}
/** Lo que le pasa: arde o va pegado al piso. */
function padece(c: Pincel, q: Enemy, f: number) {
  const b = cuerpoDeGuardia(q), y = pies(q);
  if (q.burn > 0) { for (let i = 0; i < 5; i++) { const t = ((f + i * 11) % 24) / 24; c.globalAlpha = (1 - t) * .9; caja(c, i % 2 ? '#ff9f43' : '#ff5b4f', b.x + S(i * 2.4 + q.id) * b.rx * .8 + S((f + i * 7) * .3) * 2, y - 4 - t * b.ry * 1.6, 3, 4); } c.globalAlpha = 1; }
  if (q.slowTimer > 0) { c.save(); c.globalAlpha = .5; c.strokeStyle = '#7fb3d5'; c.lineWidth = 2; c.beginPath(); c.ellipse(b.x, y, b.rx + 3, 5, 0, 0, 6.283); c.stroke(); c.restore(); }
}
/** Un guardia completo. */
export function pintaGuardia(c: Pincel, q: Enemy, f: number, v: Ve) {
  const { a, tipo, voltea, n } = pose(q, f, v), d = dibujoDe(tipo, q.estilo); if (!d) return; const llegando = q.spawnAnim > 0 ? 1 - entre(q.spawnAnim / 18) : 1, x = q.x + q.size / 2, y = pies(q), golpe = entre(q.hurtTimer / 7), va = voltea ? 1 : -1;
  if (llegando < 1) llega(c, q, llegando);
  if (q.elite && llegando >= 1) { c.save(); c.globalAlpha = .3 + S(f * .1 + q.id) * .1; c.strokeStyle = '#ffd23f'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(x, y, d.sombra * (d.z ?? 1) + 5, d.sombra * .28 + 4, 0, 0, 6.283); c.stroke(); c.restore(); }
  // Se inclina hacia donde va cuando se lanza, se hace para atrás al tomar vuelo y se sacude si le pegan.
  const lanzado = q.chargeTimer > 0 ? 1 : 0, vuelo = (q.windup ?? 0) > 0 || ['k9', 'chaser', 'roller', 'swarmer', 'mesero', 'revisor'].includes(q.behavior) ? a.apunta : 0, echa = !v.quieto && tipo !== 'mesero' ? va * (lanzado * .16 - vuelo * .1) : 0, tiembla = v.quieto ? 0 : Math.round(S(f * 1.9) * vuelo * 1.2 + (golpe > .5 ? -va * 2 * golpe : 0));
  // El que vuela se ladea hacia donde va, girando por su centro para no salirse de donde se le pega.
  const ladea = q.flying && a.brio && a.anda > .05 ? n.rumbo * n.mira * a.anda * .11 : 0, alto = ladea ? cuerpoDeGuardia(q).ry : 0; if (a.brio && !q.flying && llegando >= 1 && n.vel > 1.35 && a.anda > .4) polvo(c, x, y, n);
  c.save(); c.translate(Math.round(x + tiembla), Math.round(y)); if (echa) c.rotate(echa); if (ladea) { c.translate(0, -alto); c.rotate(ladea); c.translate(0, alto); }
  pintaDibujo(c, d, 0, 0, a, { voltea, golpe: golpe * .75, color: '#fff6f0', alfa: llegando * (1 - n.tapa * .42), gris: v.gris, orilla: q.elite ? '#ffd23f' : v.gris ? undefined : v.filo }); c.restore();
  if (llegando < 1) return; padece(c, q, f); encima(c, q, f); if (!v.gris) avisa(c, q, v);
}
/** El que ya cayó: los de dos patas se van de espaldas, lo que rueda sigue rodando y lo que vuela se viene abajo. `k` va de 0 a 1. */
export function pintaCaido(c: Pincel, q: Enemy, f: number, k: number, quieto: boolean) {
  const [tipo] = MOMENTO[facha(q, 1).tipo] ?? [q.type], d = dibujoDe(tipo, q.estilo); if (!d) return; const n = notas.get(q), x = q.x + q.size / 2, y = pies(q), s = q.id % 2 ? 1 : -1, b = cuerpoDeGuardia(q), cae = 1 - (1 - k) ** 3, alfa = k < .55 ? 1 : 1 - (k - .55) / .45, a: Andar = { t: q.id * .37 + (quieto ? 0 : f / 60), anda: 0, tiro: 0, apunta: 0, baja: 0, lejos: n?.lejos ?? 0, fase: 0, rumbo: 1, brio: 1, abre: 0, frente: 1, caido: 1 }, rueda = q.behavior === 'roller' || q.type === 'evil_croissant', maquina = q.behavior === 'turret' || q.behavior === 'camera' || q.behavior === 'atm' || q.behavior === 'caja' || q.behavior === 'mobileCam';
  c.save(); c.globalAlpha = .34 * alfa; c.fillStyle = '#0b0614'; c.beginPath(); c.ellipse(Math.round(x + s * cae * (rueda || maquina || q.flying ? 0 : b.ry * .8)), Math.round(y), b.rx + cae * (rueda || maquina ? 2 : b.ry * .6), 4, 0, 0, 6.283); c.fill(); c.globalAlpha = 1;
  const o = { golpe: Math.max(0, .9 - k * 4), color: '#ffffff', alfa, sinSombra: true, sinLuz: true, gris: maquina && k > .2 };
  if (maquina) { c.translate(Math.round(x + (quieto ? 0 : S(f * 2.3) * 2 * (1 - k))), Math.round(y)); c.scale(1 + cae * .12, 1 - cae * .42); pintaDibujo(c, d, 0, 0, a, o); }
  else if (q.flying) { c.translate(Math.round(x), Math.round(y - b.ry * .6 * (1 - cae))); c.rotate(s * cae * 1.2); c.translate(0, Math.round(b.ry * cae * .9)); pintaDibujo(c, d, 0, 0, a, o); }
  else if (rueda) { c.translate(Math.round(x), Math.round(y - 14 - S(Math.min(1, k * 1.4) * Math.PI) * 10)); c.rotate(s * cae * 3.4); c.scale(1 - cae * .2, 1 - cae * .2); c.translate(0, 14); pintaDibujo(c, d, 0, 0, a, o); }
  else { c.translate(Math.round(x), Math.round(y - S(Math.min(1, k * 1.5) * Math.PI) * 6)); c.rotate(s * cae * 1.5); pintaDibujo(c, d, 0, 0, a, { ...o, voltea: s < 0 }); }
  c.restore();
}
/** Deja listos los dibujos de quienes están en la sala, de a poquito para no trabar. */
export const preparaGuardias = (l: Enemy[], ms = 3) => prepara(l.filter(q => !q.isBoss && !q.cosa).map(q => dibujoDe(q.type, q.estilo)).filter(d => !!d), ms);
