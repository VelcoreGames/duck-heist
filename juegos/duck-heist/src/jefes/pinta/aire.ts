// Encima de todos: lo que cae del techo, los tajos, las cadenas, las manos que salen, el relevo que cruza y lo que se le va cayendo al jefe.
import type { Enemy, RoomContent } from '../../game/types';
import { alBorde, giroRayo, lleva, type Golpe } from '../golpes';
import { CHASIS, MEDIDA, medidaDe, formaDe, fichaDe, TODOS } from '../estilos';
import { pintaCuerpo } from '../rig';
import { pintaVolando } from './cachos';
import { halo } from '../taller';
import { azar, r, TINTA, type Pincel } from '../../tren/pinta/pluma';
import { asoma, CREMA, eslabon, garra, lanza, mano, misil, moneda, pega, pegaBola, pegaGira, pegaTruena, piedra, ROJO } from './cosas';

/** Una luna que barre de un lado al otro. */
function luna(c: Pincel, x: number, y: number, R: number, a0: number, a1: number, gordo: number, colores: string[]) {
  if (Math.abs(a1 - a0) < .04) return; const s = a1 > a0 ? 1 : -1; colores.forEach((k, i) => { const q = 1 - i * .26, e = i ? 0 : 2; c.fillStyle = k; c.beginPath(); c.arc(x, y, R + e - i * 1.2, a0, a1, s < 0); const n = 10; for (let j = n; j >= 0; j--) { const t = j / n, a = a0 + (a1 - a0) * t, w = gordo * q * Math.sin(Math.min(1, t * 1.15) * Math.PI * .5) * (t > .93 ? (1 - t) / .07 : 1) + e; c.lineTo(x + Math.cos(a) * (R - w), y + Math.sin(a) * (R - w)); } c.closePath(); c.fill(); });
}
const LUCHAN = TODOS.filter(i => fichaDe(i).estilo === 'lucha' && fichaDe(i).nivel !== 'mini');
const aire: Record<string, (c: Pincel, g: Golpe, u: number, f: number, quieto: boolean, jefe?: Enemy) => void> = {
  piedra: (c, g) => { if (g.avisa > 0 && g.avisa < 15) pegaGira(c, piedra(Math.round(g.x)), g.x, g.y - g.avisa * 12, g.avisa * .12); },
  lanza: (c, g, u) => { const h = lanza(g.c); if (g.avisa > 0) { if (g.avisa < 12) { c.globalAlpha = .5; r(c, g.x - 1, g.y - g.avisa * 20 - 130, 2, 60, '#ffffff'); c.globalAlpha = 1; pega(c, h, g.x, g.y - g.avisa * 20); } return; } c.globalAlpha = Math.min(1, (1 - u) * 3); pegaGira(c, h, g.x, g.y, Math.sin(u * 26) * .09 * (1 - u)); c.globalAlpha = 1; },
  // Cae girando, bota una vez y se queda tirada un rato.
  moneda: (c, g, u, f, quieto) => { if (g.avisa > 0) { if (g.avisa < 16) pega(c, moneda(quieto ? 0 : (f >> 2) & 3), g.x, g.y - 6 - g.avisa * 14); return; } const b = u < .45 ? Math.sin(u / .45 * 3.14) * 16 : 0; c.globalAlpha = Math.min(1, (1 - u) * 3); pega(c, moneda(b && !quieto ? (f >> 2) & 3 : 0), g.x, g.y - 4 - b); c.globalAlpha = 1; },
  misil: (c, g, u, f) => { if (g.avisa > 0) { if (g.avisa > 20) return; const y = g.y - g.avisa * 15; for (let i = 1; i < 6; i++) pegaBola(c, g.x + Math.sin(f + i) * 2, y - 34 - i * 11, i < 3 ? '#ff9a3d' : '#8a7f9a', i * .15, 1.1 - i * .08); pega(c, misil(g.c), g.x, y); return; } pegaTruena(c, g.x, g.y - 4, g.r! * 1.15, u * 1.02); },
  mano: (c, g, u) => { if (g.avisa > 0) return; const s = u < .16 ? u / .16 : u > .72 ? (1 - u) / .28 : 1; c.save(); c.translate(Math.round(g.x), Math.round(g.y)); c.scale(1.15 * (g.x % 2 > 1 ? -1 : 1), 1.15); c.translate(-Math.round(g.x), -Math.round(g.y)); asoma(c, mano(), g.x, g.y + 2, Math.max(0, s)); c.restore(); if (u < .3) for (let i = 0; i < 5; i++) { const a = i * 1.257; pegaBola(c, g.x + Math.cos(a) * (8 + u * 40), g.y + Math.sin(a) * (5 + u * 20) - u * 26, '#8a5a3a', .3 + u * 2, .7); } },
  tajo: (c, g, u) => { if (g.avisa > 0) return; const q = Math.min(1, u / .3), a = g.a! - g.abre! / 2, b = a + g.abre! * (1 - (1 - q) ** 2), de = a + g.abre! * Math.max(0, (u - .35) / .65) * .9; c.globalAlpha = Math.min(1, (1 - u) * 2.2); luna(c, g.x, g.y - 6, g.r! - 2, de, b, g.r! * .42, [TINTA, '#7fb4ff', '#d8ecff', '#ffffff']); c.globalAlpha = 1; },
  zarpa: (c, g, u) => { if (g.avisa > 0) return; const q = Math.min(1, u / .3), s = g.a! - g.abre! / 2, b = s + g.abre! * (1 - (1 - q) ** 2), de = s + g.abre! * Math.max(0, (u - .3) / .7) * .9; c.globalAlpha = Math.min(1, (1 - u) * 2.2); for (const k of [1, .76, .53]) luna(c, g.x, g.y - 6, g.r! * k - 2, de, b - (1 - k) * .3, g.r! * .15, [TINTA, '#c8324a', '#ff8a3d', '#ffe9a8']); c.globalAlpha = 1; },
  punta: (c, g, u) => { if (g.avisa > 0) return; const q = Math.min(1, u / .22), l = g.l! * q, w = g.w! * .5 * (1 - u); c.save(); c.translate(g.x, g.y - 8); c.rotate(g.a!); c.globalAlpha = Math.min(1, (1 - u) * 2); for (const [k, e] of [[TINTA, 3], ['#7fb4ff', 0], ['#ffffff', -w * .5]] as const) { const h = Math.max(.5, w + e); c.fillStyle = k; c.beginPath(); c.moveTo(l * .12, 0); c.lineTo(l * .8, -h); c.lineTo(l + e, 0); c.lineTo(l * .8, h); c.closePath(); c.fill(); } c.restore(); c.globalAlpha = 1; },
  giro: (c, g, _u, f, quieto) => { if (g.avisa > 0) return; const a = quieto ? 0 : f * .42; c.globalAlpha = .9 * Math.min(1, g.dura / 8); for (let i = 0; i < 2; i++) luna(c, g.x, g.y - 12, g.r!, a + i * 3.14 - 1.7, a + i * 3.14, g.r! * .26, [TINTA, '#7fb4ff', '#eaf4ff']); c.globalAlpha = 1; },
  mazo: (c, g, u) => { if (g.avisa > 0) return; const n = Math.round(g.l! / 24); for (let i = 1; i <= n; i++) { const d = i / n * g.l! - 6, t = u * 1.5 - i / n * .32; if (t <= 0 || t >= 1) continue; const s = Math.sin(Math.min(1, t * 2.2) * 1.571) * (t > .6 ? (1 - t) / .4 : 1), x = g.x + Math.cos(g.a!) * d, y = g.y + Math.sin(g.a!) * d + (azar(i, 7) - .5) * 12; asoma(c, piedra(i), x, y + 4, s); pegaBola(c, x + (azar(i, 2) - .5) * 20, y - t * 16, '#cbb8a0', .2 + t * .8, .9); } },
  lava: (c, g, u, f, quieto, jefe) => { if (g.avisa > 0 || g.k !== 'linea') return; const n = Math.round(g.l! / 26), q = Math.min(1, u * 8) * Math.min(1, (1 - u) * 2.2); for (let i = 1; i <= n; i++) { const d = (i - .3) / n * g.l!, h = (15 + 8 * (quieto ? .5 : Math.abs(Math.sin(f * .3 + i * 1.7)))) * q, x = g.x + Math.cos(g.a!) * d, y = g.y + Math.sin(g.a!) * d; if (jefe && y < g.y + 4 && Math.abs(x - g.x) < jefe.size * .9 && g.y - y < jefe.size * 2.6) continue; for (const [k, w, e] of [[TINTA, 12, 2], ['#d8402c', 10, 0], ['#ff9a3d', 6, -4], ['#ffe27a', 3, -8]] as const) { const H = h + e; if (H > 0) { c.fillStyle = k; c.beginPath(); c.moveTo(x - w / 2, y); c.quadraticCurveTo(x - w / 2, y - H * .5, x, y - H); c.quadraticCurveTo(x + w / 2, y - H * .5, x + w / 2, y); c.fill(); } } } },
  garra: (c, g, u, _f, _q, jefe) => {
    if (g.avisa > 0) return; const q = u < .2 ? u / .2 : u < .48 ? 1 : Math.max(0, 1 - (u - .48) / .52), d = Math.max(20, g.l! * q - 14), e = eslabon(), x = g.x + Math.cos(g.a!) * d, y = g.y + Math.sin(g.a!) * d - 6, m = jefe && medidaDe(jefe.bossType, jefe.bossPhase), z = m ? m.alto / 170 : 1, h = jefe && formaDe(jefe.bossType, jefe.bossPhase).f.cuerpo !== 'vuela' ? { x: jefe.x + jefe.size / 2 + (jefe.voltea ? -1 : 1) * (CHASIS[formaDe(jefe.bossType, jefe.bossPhase).f.nivel].an + 22) * z, y: jefe.y + jefe.size * .8 - 98 * z } : { x: g.x, y: g.y - 30 * z }, D = Math.hypot(x - h.x, y - h.y), b = Math.atan2(y - h.y, x - h.x), n = Math.floor(D / 8);
    c.globalAlpha = .3; c.fillStyle = '#0b0614'; c.beginPath(); c.ellipse(x, y + 14, 15, 6, 0, 0, 6.283); c.fill(); c.globalAlpha = 1; for (let i = 0; i < n; i++) { const k = i / n; pegaGira(c, e, h.x + (x - h.x) * k, h.y + (y - h.y) * k + Math.sin(k * 3.14) * (1 - q) * 14, b + (i % 2 ? .78 : 0)); } pegaGira(c, garra(), x, y, b, 1.15, 1.15); if (u > .18 && u < .4) for (let i = 0; i < 5; i++) r(c, g.x + Math.cos(g.a!) * g.l! + Math.cos(i * 1.3) * u * 50, g.y + Math.sin(g.a!) * g.l! + Math.sin(i * 1.3) * u * 50, 3, 2, CREMA);
  },
  relevo: (c, g, u, f, quieto, jefe) => {
    const l = LUCHAN.filter(i => i !== jefe?.bossType), id = l[Math.round(Math.abs(g.y * 3 + g.x + g.total * 7)) % l.length], alto = MEDIDA.sub.alto, va = Math.cos(g.a!) > .1 ? true : Math.cos(g.a!) < -.1 ? false : undefined, d = g.avisa > 0 ? -18 : -18 + (g.l! + 60) * Math.min(1, u / .62), x = g.x + Math.cos(g.a!) * d, y = g.y + Math.sin(g.a!) * d + 14; if (g.avisa > 0 && g.avisa > g.total * .7 || u > .62) return;
    c.globalAlpha = .35; c.fillStyle = '#0b0614'; c.beginPath(); c.ellipse(x, y, 20, 6, 0, 0, 6.283); c.fill(); c.globalAlpha = 1; pintaCuerpo(c, { bossType: id, bossPhase: 0, gesto: g.avisa > 0 ? 'rasca' : 'corre', gestoK: .6 } as Enemy, x, y, f / 60, { nivel: 'sub', voltea: va ?? false, alfa: g.avisa > 0 ? 1 - (g.avisa / g.total) : 1, sinSombra: true }); if (g.avisa <= 0) for (let i = 1; i < 5; i++) pegaBola(c, x - Math.cos(g.a!) * i * 15, y - Math.sin(g.a!) * i * 15 - 2, '#f2eefc', i * .18, 1); else if (!quieto && f % 20 < 12) { r(c, x - 2, y - alto - 12, 5, 9, CREMA); r(c, x - 1, y - alto - 11, 3, 5, '#ff4f6d'); }
  },
};

/** El rayo sale derecho de la punta del cañón: lo que se ve es lo que quema. */
function boquilla(c: Pincel, g: Golpe, f: number, quieto: boolean) {
  const a = giroRayo(g), R0 = g.r ?? 10, p = g.avisa > 0 ? 1 - g.avisa / g.total : 1, v = quieto ? 0 : Math.sin(f * .9) * 1.3, x = g.x + Math.cos(a) * R0, y = g.y + Math.sin(a) * R0;
  if (g.avisa > 0) { halo(c, x, y, 8 + p * 16, '#ff5a3a', .4 + p * .5); c.fillStyle = '#fff6d8'; c.beginPath(); c.arc(x, y, p * 5, 0, 6.283); c.fill(); return; }
  const k = Math.min(1, g.dura / 8, (lleva(g) + 2) / 6), w = g.w!, l = alBorde(x, y, a, 26) + 4; c.save(); c.translate(x, y); c.rotate(a); c.globalAlpha = .28; r(c, 0, -w * 1.1 * k, l, w * 2.2 * k, '#ff3b30'); c.globalAlpha = 1; r(c, 0, -(w / 2 + 2) * k, l, (w + 4) * k, TINTA); r(c, 0, -(w / 2 + 1) * k, l, (w + 2) * k, ROJO); r(c, 0, -(w * .36 + v) * k, l, (w * .72 + v * 2) * k, '#ff7a4a'); r(c, 0, -w * .18 * k, l, w * .36 * k, '#fff6d8'); c.restore();
  halo(c, x, y, 20 + v * 2, '#ff7a4a', .8); for (let i = 0; i < 5; i++) { const b = a + 2.2 + i * .47, d = quieto ? 9 : 5 + (f * 1.7 + i * 7) % 14; r(c, x + Math.cos(a) * l + Math.cos(b) * d, y + Math.sin(a) * l + Math.sin(b) * d, 2, 2, i % 2 ? '#ffd45e' : CREMA); } halo(c, x + Math.cos(a) * l, y + Math.sin(a) * l, 18 - v * 2, '#ffb066', .6);
}

/** Todo lo de los jefes que va por el aire. */
export function pintaAire(c: Pincel, sala: RoomContent, f: number, quieto: boolean) {
  const jefe = sala.enemies.find(q => q.isBoss), l = sala.acto?.golpes; c.save(); c.globalAlpha = 1;
  if (l) for (const g of [...l].sort((a, b) => a.y - b.y)) { if (g.k === 'rayo') boquilla(c, g, f, quieto); else if (g.k !== 'onda') aire[g.fx]?.(c, g, g.avisa > 0 ? 0 : lleva(g) / Math.max(1, g.tope), f, quieto, jefe); }
  pintaVolando(c); c.restore();
}
