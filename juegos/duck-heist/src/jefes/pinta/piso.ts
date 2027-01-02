// Debajo de todos: lo que un jefe avisa en el piso antes de pegar, y lo que le deja. Lo que lastima lleva orilla roja y una forma propia, no solo color.
import { CANVAS_HEIGHT as AL, CANVAS_WIDTH as AN, TILE_SIZE as T } from '../../game/constants';
import type { RoomContent } from '../../game/types';
import { mueveCachos, pintaTirados } from './cachos';
import { giroRayo, lleva, mitadHueco, radioOnda, sitioMuro, type Golpe } from '../golpes';
import { halo } from '../taller';
import { azar, INK, r, TINTA, type Pincel } from '../../tren/pinta/pluma';
import { asoma, CREMA, ORO, pegaBola, pegaTruena, pica, piedra, ROJO, ROSA } from './cosas';

const VERDE = '#8ff2b0', POLVO = '#d8c4a4';
type Traza = (c: Pincel) => void;
/** La marca de que ahí va a pegar: relleno rojo, orilla que camina y, ya casi, orilla clara y entera. */
function marca(c: Pincel, p: number, f: number, quieto: boolean, traza: Traza) {
  const ya = p > .7; c.lineJoin = 'round'; c.beginPath(); traza(c); c.fillStyle = ROJO; c.globalAlpha = .12 + p * .2; c.fill(); c.globalAlpha = .5 + p * .4; c.strokeStyle = TINTA; c.lineWidth = 3.5; c.stroke();
  c.globalAlpha = .7 + p * .3; c.strokeStyle = ya && (quieto || Math.floor(f / 3) % 2) ? CREMA : ROSA; c.lineWidth = 1.6; if (!ya) { c.setLineDash([7, 5]); c.lineDashOffset = quieto ? 0 : -f * .5; } c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
}
const circulo = (x: number, y: number, R: number): Traza => c => { c.arc(x, y, Math.max(0, R), 0, Math.PI * 2); };
const rebanada = (g: Golpe, R: number, abre = g.abre!): Traza => c => { c.moveTo(g.x, g.y); c.arc(g.x, g.y, R, g.a! - abre / 2, g.a! + abre / 2); c.closePath(); };
/** Trabaja como si la tira fuera derecho a la derecha y naciera en el cero. */
const derecho = (c: Pincel, g: Golpe, haz: () => void) => { c.save(); c.translate(g.x, g.y); c.rotate(g.a!); haz(); c.restore(); };
const puntas = (c: Pincel, l: number, w: number, corre: number, color: string) => { const n = Math.max(1, Math.round(l / 46)); c.strokeStyle = color; c.lineWidth = 2.5; c.beginPath(); for (let i = 0; i < n; i++) { const x = ((i + .5) / n * l + corre) % l, h = w * .26; c.moveTo(x - h, -h); c.lineTo(x, 0); c.lineTo(x - h, h); } c.stroke(); };
/** Una grieta que siempre sale igual en el mismo lugar. */
function grieta(c: Pincel, g: Golpe, hasta: number, ancho: number, color: string, des = 0) {
  c.beginPath(); c.moveTo(0, des); const paso = 13, n = Math.ceil(hasta / paso); for (let i = 1; i <= n; i++) { const x = Math.min(hasta, i * paso), y = (azar(i, Math.round(g.x + g.a! * 99)) - .5) * ancho; c.lineTo(x, i === n && hasta < g.l! - 2 ? 0 : y + des); } c.strokeStyle = color; c.stroke();
}
/** Salpica: bolitas que se abren desde el centro. */
function polvo(c: Pincel, x: number, y: number, R: number, u: number, color = POLVO, n = 9) { if (u >= 1) return; const k = 1 - (1 - u) ** 2; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + .3, d = R * (.45 + k * .75), m = .8 + azar(i, n) * .5; pegaBola(c, x + Math.cos(a) * d, y + Math.sin(a) * d * .9 - u * 5, color, .15 + u * .85, m); } }

const disco: Record<string, (c: Pincel, g: Golpe, p: number, u: number, f: number, quieto: boolean) => void> = {
  // Cae encima: la sombra crece y cuatro flechas la cierran.
  brinco: (c, g, p, u, f, q) => { if (g.avisa > 0) { blanco(c, g, p, f, q); return; } huella(c, g, u); polvo(c, g.x, g.y, g.r!, u * 1.1, POLVO, 14); },
  lona: (c, g, p, u, f, q) => { if (g.avisa > 0) { blanco(c, g, p, f, q); return; } c.globalAlpha = 1 - u; c.strokeStyle = TINTA; c.lineWidth = 7 * (1 - u) + 1; c.beginPath(); circulo(g.x, g.y, g.r! * (.7 + u * .5))(c); c.stroke(); c.strokeStyle = '#ffffff'; c.lineWidth = 4 * (1 - u) + 1; c.stroke(); c.globalAlpha = 1; polvo(c, g.x, g.y, g.r!, u * 1.1, '#f2eefc', 12); },
  piedra: (c, g, p, u) => { if (g.avisa > 0) sombra(c, g, p); else { huella(c, g, u); polvo(c, g.x, g.y, g.r!, u, '#b9aeb8', 8); for (let i = 0; i < 4; i++) { const a = i * 1.571 + .6, d = 6 + u * g.r! * 1.1; c.globalAlpha = 1 - u * u; const h = piedra(2); c.drawImage(h.im, Math.round(g.x + Math.cos(a) * d - 5), Math.round(g.y + Math.sin(a) * d - 5 - Math.sin(u * 3.14) * 10), 9, 8); } c.globalAlpha = 1; } },
  lanza: (c, g, p, u) => { if (g.avisa > 0) { sombra(c, g, p * .7); cruz(c, g, p); } else { c.globalAlpha = Math.min(1, (1 - u) * 2) * .8; c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 5; i++) { const a = i * 1.257 + .5; c.moveTo(g.x, g.y); c.lineTo(g.x + Math.cos(a) * 12, g.y + Math.sin(a) * 8); } c.stroke(); c.globalAlpha = 1; polvo(c, g.x, g.y, 13, u * 1.6, POLVO, 6); } },
  moneda: (c, g, p, u) => { if (g.avisa > 0) { sombra(c, g, p * .7); cruz(c, g, p); } else polvo(c, g.x, g.y, 14, u * 1.5, '#ffe08a', 7); },
  misil: (c, g, p, u, f, q) => { if (g.avisa > 0) { sombra(c, g, p * .6); mira(c, g, p, f, q); } else huella(c, g, u); },
  mano: (c, g, p, u) => { if (g.avisa > 0) { c.save(); c.translate(g.x, g.y); for (const [w, k] of [[4, TINTA], [1.8, p > .5 ? '#ff9a3d' : '#a8502c']] as const) { c.lineWidth = w; c.strokeStyle = k; c.beginPath(); for (let i = 0; i < 6; i++) { const a = i * 1.047 + .3, l = g.r! * .95 * Math.min(1, p * 1.3); c.moveTo(0, 0); c.lineTo(Math.cos(a) * l * .5 + 2, Math.sin(a) * l * .5); c.lineTo(Math.cos(a + .22) * l, Math.sin(a + .22) * l); } c.stroke(); } c.restore(); } else hoyo(c, g.x, g.y, g.r! * .8 * Math.min(1, (1 - u) * 4), '#ff8a3d'); },
  humo: (c, g, p, u, f, q) => { if (g.avisa > 0) { hoyo(c, g.x, g.y, g.r! * (.35 + p * .4), '#a04bd8'); for (let i = 0; i < 10; i++) { const a = i * .628 + (q ? 0 : f * .06), d = g.r! * (1.05 - p * .45) * (.8 + (i % 3) * .12); pegaBola(c, g.x + Math.cos(a) * d, g.y + Math.sin(a) * d * .8 - 3, '#5a3a78', ((q ? 0 : f * .03) + i * .17) % 1, 1.1); } } else { huella(c, g, u); polvo(c, g.x, g.y, g.r!, u, '#7a5a98', 12); } },
  horno: (c, g, p, u) => { if (g.avisa > 0) halo(c, g.x, g.y, g.r! * (.4 + p * .6), '#ff7a2a', p * .5); else { huella(c, g, u); pegaTruena(c, g.x, g.y, g.r!, u); } },
  giro: (c, g, _p, _u, f, q) => { if (g.avisa > 0) return; c.globalAlpha = .2; c.fillStyle = ROJO; c.beginPath(); circulo(g.x, g.y, g.r!)(c); c.fill(); c.globalAlpha = .9; c.strokeStyle = TINTA; c.lineWidth = 3.5; c.stroke(); c.strokeStyle = ROSA; c.lineWidth = 1.5; c.stroke(); c.globalAlpha = 1; if (!q) for (let i = 0; i < 3; i++) pegaBola(c, g.x + Math.cos(-f * .24 - i * 2.1) * g.r!, g.y + Math.sin(-f * .24 - i * 2.1) * g.r!, POLVO, (f * .05 + i * .33) % 1, .9); },
};
const sombra = (c: Pincel, g: Golpe, p: number) => { c.globalAlpha = .2 + p * .45; c.fillStyle = '#0b0614'; c.beginPath(); c.ellipse(g.x, g.y, g.r! * (.3 + p * .55), g.r! * (.24 + p * .42), 0, 0, 6.283); c.fill(); c.globalAlpha = 1; };
const blanco = (c: Pincel, g: Golpe, p: number, f: number, q: boolean) => { const d = g.r! * (1.28 - p * .5) + (q ? 0 : Math.sin(f * .4) * 1.5); c.strokeStyle = TINTA; for (const [w, k] of [[5, TINTA], [2.5, ORO]] as const) { c.strokeStyle = k; c.lineWidth = w; c.beginPath(); for (let i = 0; i < 4; i++) { const a = i * 1.571 + .785, x = g.x + Math.cos(a) * d, y = g.y + Math.sin(a) * d; c.moveTo(x + Math.cos(a + .6) * 9, y + Math.sin(a + .6) * 9); c.lineTo(x, y); c.lineTo(x + Math.cos(a - .6) * 9, y + Math.sin(a - .6) * 9); } c.stroke(); } };
const cruz = (c: Pincel, g: Golpe, p: number) => { const d = 4 + p * 3; for (const [w, k] of [[4, TINTA], [2, CREMA]] as const) { c.strokeStyle = k; c.lineWidth = w; c.beginPath(); c.moveTo(g.x - d, g.y - d); c.lineTo(g.x + d, g.y + d); c.moveTo(g.x + d, g.y - d); c.lineTo(g.x - d, g.y + d); c.stroke(); } };
const mira = (c: Pincel, g: Golpe, p: number, f: number, q: boolean) => { const a = q ? 0 : f * .05, R = g.r! * (1.25 - p * .45); for (const [w, k] of [[4, TINTA], [2, p > .7 ? CREMA : ORO]] as const) { c.strokeStyle = k; c.lineWidth = w; c.beginPath(); for (let i = 0; i < 4; i++) { const b = a + i * 1.571; c.moveTo(g.x + Math.cos(b) * R, g.y + Math.sin(b) * R); c.lineTo(g.x + Math.cos(b) * R * .45, g.y + Math.sin(b) * R * .45); } c.stroke(); } };
/** El golpe quedó marcado: piso roto que se va borrando. */
const huella = (c: Pincel, g: Golpe, u: number) => { c.globalAlpha = Math.min(1, (1 - u) * 1.6) * .75; c.strokeStyle = TINTA; c.lineWidth = 2.2; c.beginPath(); for (let i = 0; i < 9; i++) { const a = i * .698 + azar(i, Math.round(g.x)) * .4, l = g.r! * (.55 + azar(i, Math.round(g.y)) * .45); c.moveTo(g.x + Math.cos(a) * l * .25, g.y + Math.sin(a) * l * .25); c.lineTo(g.x + Math.cos(a + .14) * l * .6, g.y + Math.sin(a + .14) * l * .6); c.lineTo(g.x + Math.cos(a) * l, g.y + Math.sin(a) * l); } c.stroke(); c.globalAlpha *= .6; c.fillStyle = '#0b0614'; c.beginPath(); c.ellipse(g.x, g.y, g.r! * .42, g.r! * .34, 0, 0, 6.283); c.fill(); c.globalAlpha = 1; };
export const hoyo = (c: Pincel, x: number, y: number, R: number, color: string) => { if (R < 1) return; for (const [k, q] of [[1.14, TINTA], [1, color], [.84, '#1a0820']] as const) { c.fillStyle = q; c.beginPath(); c.ellipse(x, y, R * k, R * k * .62, 0, 0, 6.283); c.fill(); } halo(c, x, y, R * 1.3, color, .35); };

function linea(c: Pincel, g: Golpe, p: number, u: number, f: number, quieto: boolean) {
  const l = g.l!, w = g.w!; if (g.fx === 'relevo' && g.avisa <= 0) { derecho(c, g, () => { c.globalAlpha = (1 - u) * .5; for (let i = 0; i < 7; i++) r(c, azar(i, 3) * l * .7, (azar(i, 5) - .5) * w, l * .3, 2, '#ffffff'); c.globalAlpha = 1; }); return; }
  if (g.avisa > 0) {
    marcaTira(c, g, p, f, quieto);
    if (g.fx === 'mazo' || g.fx === 'lava') derecho(c, g, () => { const d = l * Math.min(1, p * 1.15), lava = g.fx === 'lava'; c.lineWidth = lava ? 5 : 4; grieta(c, g, d, w * .5, TINTA); c.lineWidth = 2; grieta(c, g, d, w * .5, lava ? '#ff8a3d' : '#5a4668'); }); return;
  }
  const queda = Math.min(1, (1 - u) * 1.8);
  derecho(c, g, () => {
    if (g.fx === 'mazo') { c.globalAlpha = queda; c.lineWidth = 13 * queda; grieta(c, g, l, w * .5, TINTA); c.lineWidth = 8 * queda; grieta(c, g, l, w * .5, '#0b0614'); c.lineWidth = 2.5 * queda; grieta(c, g, l, w * .5, '#ff9a3d', 2); c.globalAlpha = 1; }
    else if (g.fx === 'lava') { const s = queda, a = quieto ? 0 : Math.sin(f * .5) * 1.5; for (const [k, q] of [[w * 1.02, TINTA], [w * .86, '#c8324a'], [w * .6 + a, '#ff7a2a'], [w * .28 + a * .6, '#ffe27a']] as const) { c.lineWidth = Math.max(.5, k * s); grieta(c, g, l, w * .3, q); } }
  });
  if (g.fx === 'lava' && queda > .5) halo(c, g.x + Math.cos(g.a!) * l * .4, g.y + Math.sin(g.a!) * l * .4, 54, '#ff7a2a', .22);
}
function marcaTira(c: Pincel, g: Golpe, p: number, f: number, quieto: boolean) {
  const l = g.l!, w = g.w!; derecho(c, g, () => { marca(c, p, f, quieto, k => k.rect(4, -w / 2, l - 4, w)); c.globalAlpha = .18 + p * .1; r(c, 4, -w / 2 + 2, (l - 6) * p, w - 4, ROJO); c.globalAlpha = .55 + p * .45; puntas(c, l, w, quieto ? 0 : f * 1.2 % 46, p > .7 ? CREMA : ROSA); c.globalAlpha = 1; });
  if (g.fx === 'cuerda') { const X = g.x + Math.cos(g.a!) * l, Y = g.y + Math.sin(g.a!) * l; c.globalAlpha = p; pegaBola(c, X, Y, '#ffffff', .4, 1.2); c.globalAlpha = 1; }
}
/** La onda que corre por el piso: su cresta, su orilla de enfrente y los pasos libres bien abiertos. */
function onda(c: Pincel, g: Golpe, f: number, quieto: boolean) {
  const R = radioOnda(g), w = g.w ?? 14, lava = g.fx === 'lava', k = Math.min(1, g.dura / 14), m = mitadHueco(g, R), H = (g.huecos ?? []).map(h => Math.atan2(Math.sin(h), Math.cos(h))).sort((a, b) => a - b), tramos: [number, number][] = H.length ? H.map((h, i) => [h + m, (i + 1 < H.length ? H[i + 1] : H[0] + Math.PI * 2) - m]) : [[0, Math.PI * 2]];
  const arco = (r0: number, ancho: number, color: string) => { c.strokeStyle = color; c.lineWidth = ancho; for (const [a, b] of tramos) if (b > a) { c.beginPath(); c.arc(g.x, g.y, Math.max(1, r0), a, b); c.stroke(); } };
  c.globalAlpha = k * .35; arco(R - w, w * 1.4, lava ? '#ff7a2a' : '#a08a72'); c.globalAlpha = k; arco(R, w + 3, TINTA); arco(R, w, lava ? '#d8402c' : '#b89a76'); arco(R + 1, w * .5, lava ? '#ff9a3d' : '#e8d4b0'); arco(R + w / 2, 2, ROSA); arco(R - 1, 1.6, CREMA);
  for (const [a, b] of tramos) { const n = Math.ceil((b - a) * R / 17); for (let i = 0; i <= n; i++) { const t = a + (b - a) * i / n, x = g.x + Math.cos(t) * R, y = g.y + Math.sin(t) * R; if (x < T - 6 || x > AN - T + 6 || y < T - 6 || y > AL - T + 6) continue; pegaBola(c, x, y - 3 - Math.abs(Math.sin(i * 1.9 + (quieto ? 0 : f * .3))) * 4, lava ? '#ff8a3d' : POLVO, .2 + ((i * 7) % 5) * .09, .95); } }
  c.globalAlpha = 1;
}
/** El rayo todavía no sale: por dónde empieza y para qué lado va a girar. */
function rayo(c: Pincel, g: Golpe, p: number, f: number, quieto: boolean) {
  const R0 = g.r ?? 10, a = giroRayo(g), s = Math.sign(g.giro ?? 1), cae = quieto ? 0 : f * .8; if (g.avisa > 0) {
    c.save(); c.translate(g.x, g.y); c.rotate(a); c.globalAlpha = .12 + p * .16; r(c, R0, -g.w! / 2 - 1, g.l!, g.w! + 2, ROJO); c.globalAlpha = .6 + p * .4; for (const [w, k] of [[3.5, TINTA], [1.6, p > .7 ? CREMA : ROSA]] as const) { c.strokeStyle = k; c.lineWidth = w; c.setLineDash([9, 6]); c.lineDashOffset = -cae; c.beginPath(); c.moveTo(R0, 0); c.lineTo(g.l!, 0); c.stroke(); } c.setLineDash([]); c.restore();
    for (const R of [R0 + 34, R0 + 104]) for (const [w, k] of [[6, TINTA], [3, ORO]] as const) { const e = a + s * .62 * (.4 + p * .6); c.globalAlpha = .9; c.strokeStyle = k; c.lineWidth = w; c.beginPath(); c.arc(g.x, g.y, R, Math.min(a + s * .06, e), Math.max(a + s * .06, e)); const X = g.x + Math.cos(e) * R, Y = g.y + Math.sin(e) * R, d = e + s * 1.571; c.moveTo(X + Math.cos(d + 2.5) * 10, Y + Math.sin(d + 2.5) * 10); c.lineTo(X, Y); c.lineTo(X + Math.cos(d - 2.5) * 10, Y + Math.sin(d - 2.5) * 10); c.stroke(); } c.globalAlpha = 1; return;
  }
}
/** Una fila de lanzas de lado a lado. Su paso libre lleva la marca verde todo el camino. */
function muro(c: Pincel, g: Golpe, p: number, f: number, quieto: boolean) {
  const X = g.eje === 'x', q = sitioMuro(g), L = X ? AL : AN, hacia = Math.sign(g.v!), fin = X ? (hacia > 0 ? AN - T : T) : (hacia > 0 ? AL - T : T), b = g.abre! - 3, sube = g.avisa > 0 ? Math.min(1, p * 1.2) : Math.min(1, g.dura / 8), w = g.w ?? 16;
  c.save(); c.globalAlpha = .1; const a0 = Math.min(q, fin), a1 = Math.abs(fin - q); if (X) r(c, a0, g.paso! - b, a1, b * 2, VERDE); else r(c, g.paso! - b, a0, b * 2, a1, VERDE); c.globalAlpha = .55; c.strokeStyle = VERDE; c.lineWidth = 1.5; c.setLineDash([6, 6]); c.lineDashOffset = quieto ? 0 : f * .5 * hacia; c.beginPath(); for (const s of [-b, b]) { if (X) { c.moveTo(q, g.paso! + s); c.lineTo(fin, g.paso! + s); } else { c.moveTo(g.paso! + s, q); c.lineTo(g.paso! + s, fin); } } c.stroke(); c.setLineDash([]);
  for (const [s0, s1] of [[T, g.paso! - b], [g.paso! + b, L - T]]) if (s1 > s0) { const R = (e: number, k: string, al: number) => { c.globalAlpha = al; if (X) r(c, q - w / 2 - e, s0, w + e * 2, s1 - s0, k); else r(c, s0, q - w / 2 - e, s1 - s0, w + e * 2, k); }; R(2, TINTA, .55); R(0, ROJO, .45); }
  c.globalAlpha = 1; const h = pica(g.c), paso = X ? 15 : 13; for (const [s0, s1] of [[T + 6, g.paso! - b - 2], [g.paso! + b + 2, L - T - 2]]) { const n = Math.floor((s1 - s0) / paso); if (n < 0) continue; for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0) * (n ? i / n : .5), tr = quieto ? 0 : Math.sin(f * .6 + i) * .8; if (X) asoma(c, h, q + tr, s + 4, sube); else asoma(c, h, s, q + 5 + tr, sube); } } c.restore();
}
/** Traga aire: rayitas que se van hacia su pecho. */
function jalon(c: Pincel, g: Golpe, p: number, f: number, quieto: boolean) {
  const k = g.avisa > 0 ? p : Math.min(1, g.dura / 16); for (let i = 0; i < 26; i++) { const a = i * 2.4 + Math.floor((quieto ? 0 : f * .02) + i * .137) * 1.3, u = ((quieto ? .4 : f * .02) + i * .137) % 1, d = 30 + (1 - u) * 230, l = 10 + (1 - u) * 16, x = g.x + Math.cos(a) * d, y = g.y + Math.sin(a) * d; if (x < T || x > AN - T || y < T || y > AL - T) continue; c.globalAlpha = k * Math.min(1, u * 3) * .75; c.strokeStyle = i % 3 ? '#ffb066' : '#c48bff'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); } c.globalAlpha = 1;
}
/** Todo lo de los jefes que va pegado al piso. */
export function pintaPiso(c: Pincel, sala: RoomContent, f: number, quieto: boolean) {
  mueveCachos(sala, f); pintaTirados(c);
  const l = sala.acto?.golpes; if (!l) return; c.save(); c.globalAlpha = 1; c.beginPath(); c.rect(T - 3, T - 3, AN - T * 2 + 6, AL - T * 2 + 6); c.clip(); for (const g of l) {
    const p = g.avisa > 0 ? 1 - g.avisa / g.total : 1, u = g.avisa > 0 ? 0 : lleva(g) / Math.max(1, g.tope);
    if (g.k === 'disco') { if (g.avisa > 0) marca(c, p, f, quieto, circulo(g.x, g.y, g.r!)); disco[g.fx]?.(c, g, p, u, f, quieto); } else if (g.k === 'linea') { if (g.dura > 0 && !(g.avisa <= 0 && g.viva <= 0)) linea(c, g, p, u, f, quieto); }
    else if (g.k === 'cono') { if (g.avisa > 0) { marca(c, p, f, quieto, rebanada(g, g.r!)); c.globalAlpha = .2; c.fillStyle = ROJO; c.beginPath(); rebanada(g, g.r! * p)(c); c.fill(); c.globalAlpha = 1; } } else if (g.k === 'onda') { if (g.avisa <= 0) onda(c, g, f, quieto); } else if (g.k === 'rayo') rayo(c, g, p, f, quieto); else if (g.k === 'muro') muro(c, g, p, f, quieto); else jalon(c, g, p, f, quieto);
  } c.restore();
}
