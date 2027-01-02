// El jefe en la sala: voltea, camina con sus pasos de verdad, brilla cuando le pegan, se aclara si te tapa y avisa cuando va a pegar.
import type { Enemy } from '../../game/types';
import { blando } from '../mente';
import { formaDe, medidaDe } from '../estilos';
import { adelanta, figuraDe, pintaCuerpo } from '../rig';
import { VUELTA } from '../../guardias/paso';
import { halo } from '../taller';
import { azar, r, TINTA, type Pincel } from '../../tren/pinta/pluma';
import { hoyo } from './piso';
import { avisaCae } from '../caidas';
import { CREMA, moneda, ORO, pega, pegaBola, pegaTruena } from './cosas';

interface Andar { x: number; y: number; f: number; anda: number; tapa: number; fase: number; rumbo: number; vel: number; lejos: number }
const andares = new WeakMap<Enemy, Andar>();
/** Dónde apoya los pies. */
export const pies = (q: Enemy) => ({ x: q.x + q.size / 2, y: q.y + q.size * .8 });
/** ¿Ese punto queda escondido detrás de su cuerpo? */
const tapa = (q: Enemy, x: number, y: number) => { const m = medidaDe(q.bossType, q.bossPhase), p = pies(q); return y < p.y - 6 && y > p.y - (q.alto ?? 0) - m.alto * .92 && Math.abs(x - p.x) < m.ancho * .52; };
export interface Vista { quieto: boolean; /** Dónde andan los pollitos. */ pollos: { x: number; y: number }[]; gesto?: string; k?: number; silueta?: string; presenta?: boolean }
export function pintaJefeNuevo(c: Pincel, q: Enemy, f: number, v: Vista) {
  const { x, y } = pies(q), m = medidaDe(q.bossType, q.bossPhase), g = figuraDe(q.bossType, q.bossPhase), t = f / 60, alto = q.alto ?? 0; let a = andares.get(q); if (!a) andares.set(q, a = { x, y, f, anda: 0, tapa: 0, fase: 0, rumbo: 1, vel: 0, lejos: 0 });
  if (f !== a.f) { const d = Math.max(1, Math.min(6, f - a.f)), largo = Math.hypot(x - a.x, y - a.y), vel = largo < 40 ? Math.min(3.4, largo / d) : 0, k = 1 - .82 ** d;
    // Sus pasos salen de lo que avanzó, igual que los de los guardias: el pie no patina y de reversa camina para atrás.
    a.anda += (Math.max(0, Math.min(1, (vel - .05) / .4)) - a.anda) * k; a.vel += (vel - a.vel) * k; if (vel > .05) a.rumbo += ((x - a.x) / largo * (q.voltea ? 1 : -1) - a.rumbo) * k * .8; const va = vel * d * (a.rumbo < -.3 ? -1 : 1); a.lejos += va; a.fase += va / (m.alto * (.4 + .1 * Math.min(a.vel, 2.4))) * VUELTA;
    a.tapa += ((v.pollos.some(p => tapa(q, p.x, p.y)) ? 1 : 0) - a.tapa) * .16; a.x = x; a.y = y; a.f = f; }
  const gesto = v.gesto ?? q.gesto, k = v.k ?? q.gestoK ?? 0, hundido = gesto === 'hunde' || gesto === 'sale', alfa = 1 - a.tapa * .42, nace = q.spawnAnim > 0 && !v.presenta ? 1 - q.spawnAnim / 42 : 1, sale = nace < 1 ? 1 - (1 - nace) ** 3 : 1;
  if (!v.silueta) { const s = Math.max(.35, 1 - alto / 190) * sale; c.save(); c.globalAlpha = .42; c.fillStyle = '#0b0614'; c.beginPath(); c.ellipse(x, y, g.sombra * s, g.sombra * .3 * s, 0, 0, 6.283); if (!(gesto === 'hunde' && k > .9)) c.fill(); c.restore(); if (hundido) { const h = gesto === 'hunde' ? Math.min(1, k * 2) * (k >= 1 ? 0 : 1) : Math.min(1, (1 - k) * 2); hoyo(c, x, y, m.ancho * .5 * h, '#a04bd8'); } }
  if ((q.phaseTransition ?? 0) > 0) halo(c, x, y - m.alto * .45, m.alto * (.5 + .1 * Math.sin(f * .5)), g.f.estilo === 'maldicion' ? '#c46bff' : '#ffb03a', .5);
  const golpe = q.hurtTimer > 0 ? Math.min(.5, q.hurtTimer / 14) * (v.quieto ? .5 : 1) : 0; if (nace < 1) { for (let i = 0; i < 8; i++) { const b = i * .785 + nace * 2; pegaBola(c, x + Math.cos(b) * m.ancho * (.3 + nace * .4), y + Math.sin(b) * 8 - nace * 8, '#cbb8a0', nace, 1.1); } }
  pintaCuerpo(c, { ...q, gesto, gestoK: k, alto: alto + (1 - sale) * 90 } as Enemy, x, y, t, { voltea: q.voltea, anda: a.anda, paso: { fase: a.fase, rumbo: a.rumbo, brio: v.quieto ? 0 : 1 }, lejos: a.lejos, golpe, alfa: alfa * Math.min(1, nace * 2.5), silueta: v.silueta }); if (v.silueta || v.presenta) return;
  // La guardia arriba: un escudo de luz por donde no entra nada.
  if (q.cubre) { const b = q.moveAngle, R = m.ancho * .72, cy = y - m.alto * .36; for (const [w, color] of [[7, TINTA], [4, '#7fb4ff'], [1.6, '#ffffff']] as const) { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); c.ellipse(x, cy, R, R * .95, 0, b - 1.05, b + 1.05); c.stroke(); } halo(c, x + Math.cos(b) * R, cy + Math.sin(b) * R * .95, 22, '#7fb4ff', .5); }
  // Por aquí duele: las esquinas de oro alrededor del pecho mientras está abierto.
  if (blando(q)) { const cy = y - alto - m.alto * (gesto === 'tirado' ? .2 : .46), R = m.ancho * .44 + (v.quieto ? 0 : Math.sin(f * .2) * 3); for (const [e, color] of [[1, TINTA], [0, ORO]] as const) for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const X = x + sx * R, Y = cy + sy * R * .8; r(c, X - (sx > 0 ? 8 : 0) - e, Y - 1 - e, 9 + e * 2, 3 + e * 2, color); r(c, X - 1 - e, Y - (sy > 0 ? 8 : 0) - e, 3 + e * 2, 9 + e * 2, color); } }
  // Va a pegar: el signo encima de la cabeza.
  if (q.telegraph > .02 && q.telegraph < .99) { const Y = Math.max(8, y - alto - m.alto * 1.02 - 12) - (v.quieto ? 0 : Math.round(Math.abs(Math.sin(f * .3)) * 3)), rojo = q.telegraph > .6; r(c, x - 5, Y - 1, 10, 16, TINTA); r(c, x - 4, Y, 8, 14, rojo ? '#ff4f6d' : CREMA); r(c, x - 1, Y + 2, 3, 6, rojo ? '#ffffff' : '#ff4f6d'); r(c, x - 1, Y + 10, 3, 2, rojo ? '#ffffff' : '#ff4f6d'); }
  // Una pieza rota echa humo.
  for (const p of q.bossParts ?? []) if (p.destroyed && !v.quieto) for (let i = 0; i < 3; i++) { const u = (f * .018 + i / 3) % 1; pegaBola(c, q.x + q.size / 2 + p.offsetX * .7 * (q.voltea ? -1 : 1) + Math.sin(f * .05 + i) * 3, q.y + q.size / 2 + p.offsetY - u * 30, '#5b5470', .2 + u * .8, 1); }
}
const sinMascara = new WeakSet<Enemy>();
/** Ya perdió: se sacude, le truena todo y cae. `k` va de 0 a 1. */
export function pintaVencido(c: Pincel, q: Enemy, f: number, k: number, quieto = false) {
  const { x, y } = pies(q), g = figuraDe(q.bossType, q.bossPhase), m = medidaDe(q.bossType, q.bossPhase), e = g.f.estilo, barro = e === 'alcancia', roto = barro && k > .3; c.save(); c.globalAlpha = .4 * (1 - k); c.fillStyle = '#0b0614'; c.beginPath(); c.ellipse(x, y, g.sombra, g.sombra * .3, 0, 0, 6.283); c.fill(); c.restore();
  pintaCuerpo(c, { ...q, gesto: e === 'lucha' && k <= .1 ? 'mareo' : barro ? roto ? 'roto' : 'cambia' : 'muere', gestoK: barro && !roto ? .5 : k, alto: 0, mira: undefined, bossParts: undefined } as Enemy, x, y, f / 60, { voltea: q.voltea, golpe: quieto ? 0 : k < .12 ? .9 : k < .5 && Math.floor(f / 4) % 2 ? .35 : 0 });
  // Al luchador se le va la máscara en cuanto pierde.
  if (e === 'lucha' && k > .1 && !sinMascara.has(q)) { sinMascara.add(q); avisaCae({ ...q, gesto: 'muere' }, q.bossPhase); }
  // La alcancía tiembla, se rompe en pedazos y de adentro salen volando las monedas.
  if (roto) {
    if (!sinMascara.has(q)) { sinMascara.add(q); avisaCae({ ...q, gesto: 'roto' }, q.bossPhase); } const u = (k - .3) / .62; if (u < 1) for (let i = 0; i < 26; i++) { const a = azar(i, 11) * 6.283, d = (30 + azar(i, 5) * 74) * (1 - (1 - u) ** 2), alto = Math.max(0, Math.sin(Math.min(1, u * 1.5) * 3.14)) * (40 + azar(i, 3) * 60); c.globalAlpha = Math.min(1, (1 - u) * 3); pega(c, moneda(quieto || !alto ? 0 : ((f >> 2) + i) & 3), x + Math.cos(a) * d, y - 6 + Math.sin(a) * d * .5 - alto); } c.globalAlpha = 1; if (k < .5) pegaTruena(c, x, y - m.alto * .42, 46, (k - .3) / .2); return;
  }
  const n = g.f.nivel === 'mini' ? 3 : g.f.nivel === 'sub' ? 5 : 8; for (let i = 0; i < n; i++) { const u = (k - i / n * .72) / .26; if (u < 0 || u >= 1) continue; const X = x + (azar(i, q.id) - .5) * m.ancho, Y = y - azar(i, q.id + 3) * m.alto * .8;
    if (e === 'lucha') { for (let j = 0; j < 7; j++) { const a = j * .9 + i, d = u * 30; r(c, X + Math.cos(a) * d, Y + Math.sin(a) * d * .7 + u * u * 18, 3, 2, ['#ffc648', '#ff5a72', '#5ae0ff', '#ffffff'][(i + j) % 4]); } } else if (e === 'acero' || e === 'pesados') pegaBola(c, X, Y, '#e0cba8', u, 1.5); else pegaTruena(c, X, Y, 12 + azar(i, 4) * 14, u, e === 'maldicion' ? 'morado' : 'fuego'); }
}
/** Va dejando listos los dibujos de los jefes de esta sala, de la fase en la que están y de la que sigue. */
export function preparaJefes(l: Enemy[], ms = 3) { const j = l.filter(q => q.isBoss); if (!j.length) return true; return adelanta(j.map(q => q.bossType), ms, j[0].bossPhase) && adelanta(j.filter(q => formaDe(q.bossType, q.bossPhase + 1).cual !== formaDe(q.bossType, q.bossPhase).cual).map(q => q.bossType), ms, j[0].bossPhase + 1); }
