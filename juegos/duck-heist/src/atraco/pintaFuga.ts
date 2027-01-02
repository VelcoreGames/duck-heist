// Lo que la fuga dibuja: el Pan Dorado en su pedestal y en la espalda del pollito, la alarma roja,
// la flecha de la salida y la calle con la camioneta que espera.
import { aspectoDe } from '../banda/banda';
import { CANVAS_WIDTH, TILE_SIZE } from '../game/constants';
import { altoPato } from '../game/kawaiiDuck';
import type { GameEngine } from '../game/types';
import { disco } from '../game/sala/pincel';
import { pintaBolsita } from '../sucursal/pinta';
import { esSucursal } from '../tren/tren';
import { SALIDA } from './fuga';
import { COLOR_PAN, PAN } from './pan';

type Pincel = CanvasRenderingContext2D;
const pinta = (c: Pincel, x: number, y: number, filas: string[], color: Record<string, string>, k = 1) => filas.forEach((l, j) => { for (let i = 0; i < l.length; i++) { const q = color[l[i]]; if (q) { c.fillStyle = q; c.fillRect(x + i * k, y + j * k, k, k); } } });
const caja = (c: Pincel, color: string, x: number, y: number, w: number, h: number) => { c.fillStyle = color; c.fillRect(Math.round(x), Math.round(y), w, h); };

/** El pan de 18 × 11, centrado en `x, y`. */
export const pintaPan = (c: Pincel, x: number, y: number, k = 1) => pinta(c, x - 9 * k, y - 6 * k, PAN, COLOR_PAN, k);
function brillo(c: Pincel, x: number, y: number, r: number, color: string, alfa: number) {
  const g = c.createRadialGradient(x, y, 2, x, y, r); g.addColorStop(0, color); g.addColorStop(1, color + '00'); c.save(); c.globalAlpha = alfa; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore();
}
/** La tarima, los rayos y el resplandor van debajo del pedestal; el pan, encima. */
export function pintaResplandor(c: Pincel, x: number, y: number, luz: number, f: number) {
  c.save(); c.fillStyle = '#ffe27a'; c.globalAlpha = .16 * luz;
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + .13 + f * .003; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a - .1) * 120, y + Math.sin(a - .1) * 120); c.lineTo(x + Math.cos(a + .1) * 120, y + Math.sin(a + .1) * 120); c.fill(); }
  c.restore(); for (const [r, color] of [[45, '#3a1d1a'], [43, '#ffc23a'], [40, '#a9791f'], [39, '#c8324a'], [31, '#ec6a7c'], [30, '#c8324a']] as const) disco(c, x, y + 26, r, color);
  brillo(c, x, y, 70, '#ffe27a', .4 * luz);
}
export function pintaPanGrande(c: Pincel, x: number, y: number, f: number) {
  const Y = Math.round(y + Math.sin(f * .05) * 2); pintaPan(c, x, Y, 2.5);
  [[-34, -20], [36, -14], [-26, 18], [30, 20], [0, -32]].forEach(([a, b], i) => { const r = f ? 2 + (Math.floor(f / 10) + i) % 3 : 3; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) caja(c, '#fffbe0', x + a + dx * r - 1, Y + b + dy * r - 1, 2, 2); });
}
/** En la espalda: detrás del pollito, salvo cuando camina hacia arriba y la espalda es lo que se ve. */
export function pintaEspalda(c: Pincel, p: GameEngine['player'], encima: boolean, trozos: number) {
  const a = p.facingAngle, arriba = Math.sin(a) < -.4; if (arriba !== encima) return;
  const x = p.x + 7 - Math.cos(a) * 9, y = p.y + (arriba ? 9 : 3); brillo(c, x, y, 30, '#ffe27a', .35);
  c.save(); c.translate(x, y); c.rotate(-.35 * Math.sign(Math.cos(a) || 1)); mordido(c, trozos); c.restore();
}
/** Cada trozo que se cae le quita una mordida de la orilla. */
const MORDIDA = [0, 1, 1, 0, -1, -1, 0, 1, 1, 0, 0];
const hogazas = new Map<number, HTMLCanvasElement>();
/** Se pinta una vez y se gira como imagen: cuadro por cuadro se le verían las rayas entre puntos. */
function mordido(c: Pincel, trozos: number) {
  let l = hogazas.get(trozos);
  if (!l) {
    const corte = 18 - (5 - Math.max(0, trozos)) * 3; l = document.createElement('canvas'); l.width = 18; l.height = 11; hogazas.set(trozos, l);
    pinta(l.getContext('2d')!, 0, 0, trozos >= 5 ? PAN : PAN.map((f, j) => { const fin = corte + MORDIDA[j]; return [...f].map((q, i) => i >= fin ? '.' : i === fin - 1 && q !== '.' ? 'k' : q).join(''); }), COLOR_PAN);
  }
  c.imageSmoothingEnabled = false; c.drawImage(l, -9, -6);
}

const SIRENA = ['..aaaaaa..', '.arrrrrra.', 'arhhrrrrra', 'arhrrrrrra', 'arrrrrrrra', 'kkkkkkkkkk', 'kggggggggk'], COLOR_SIRENA = { a: '#5b2130', r: '#ff4f5f', h: '#ffd0d4', k: '#20172b', g: '#a9acd2' };
/** El piso y las paredes se ponen rojos. Se pinta antes que los muebles y la gente, para que se sigan leyendo. */
export function pintaRojo(c: Pincel) { c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = '#ffa8a6'; c.fillRect(-400, -300, CANVAS_WIDTH + 800, 1000); c.restore(); }
/** Las dos sirenas de la pared, con su luz que va y viene. */
export function pintaAlarma(c: Pincel, f: number) {
  [60, CANVAS_WIDTH - 60].forEach((x, i) => {
    const v = f ? .62 + .38 * Math.sin(f * .09 + i * Math.PI) : .8, g = c.createRadialGradient(x, 30, 4, x, 30, 210);
    g.addColorStop(0, `rgba(255,70,70,${.42 * v})`); g.addColorStop(.5, `rgba(255,60,80,${.16 * v})`); g.addColorStop(1, 'rgba(255,60,80,0)'); c.fillStyle = g; c.fillRect(x - 210, -180, 420, 420); pinta(c, x - 5, 8, SIRENA, COLOR_SIRENA);
  });
}
const FLECHA = ['......kk....', '......kgk...', 'kkkkkkkggk..', 'kggggggGGgk.', 'kgGGGGGGGGgk', 'kggggggGGgk.', 'kkkkkkkggk..', '......kgk...', '......kk....'];
/** La salida: una flecha dorada en el piso, frente a la puerta de enfrente. */
export function pintaSalida(c: Pincel, f: number) {
  const x = SALIDA.x - TILE_SIZE - 12 + (f ? Math.round(Math.sin(f * .1) * 3) : 0); brillo(c, SALIDA.x - 24, SALIDA.y, 54, '#ffe27a', .3); pinta(c, x - 10, SALIDA.y - 7, FLECHA, { k: '#3a1d1a', g: '#ffc23a', G: '#fff0a3' }, 1.6);
}

const TROZO = ['.kkkkkkk.', 'khhhhhook', 'khhooooak', '.khoooak.', '.khoooak.', '.kaaaaak.', '.kkkkkkk.'];
/** Las cinco rebanadas del pan, para la pantalla: 49 × 7. */
export function pintaTrozos(c: Pincel, n: number) { for (let i = 0; i < 5; i++) pinta(c, i * 10, 0, TROZO, i < n ? { k: '#3a1d1a', h: '#fff3b0', o: '#ffd045', a: '#e09a2e' } : { k: '#3a1d1a', h: '#5b2130', o: '#5b2130', a: '#5b2130' }); }

const PATRULLA = ['....rrbb....', '...kkkkkk...', '..kwwkkwwk..', 'kkkkkkkkkkkk', 'kbbbbbbbbbbk', 'kbwwbbbbwwbk', 'kbbbbbbbbbbk', '.kkk....kkk.'];
function patrulla(c: Pincel, x: number, f: number) {
  const cambia = f && Math.floor(f / 9) % 2, a = cambia ? '#5f8dff' : '#ff4f5f', b = cambia ? '#ff4f5f' : '#5f8dff'; brillo(c, x + 14, -20, 70, a, .7); brillo(c, x + 26, -20, 70, b, .45); pinta(c, x, -24, PATRULLA, { r: a, b: '#5677d0', k: '#20172b', w: '#dfe9ff' }, 3);
}
function camioneta(c: Pincel, x: number, y: number, f: number) {
  const q = (a: number, b: number, w: number, h: number, color: string) => caja(c, color, x + a, y + b, w, h);
  q(-2, -40, 96, 40, '#3a1d1a'); q(0, -38, 92, 36, '#c8324a'); q(0, -38, 92, 4, '#ec6a7c'); q(0, -10, 92, 4, '#8f2036'); q(66, -32, 24, 16, '#3a1d1a'); q(68, -30, 20, 12, '#bdeaf7'); q(68, -30, 20, 3, '#ffffff'); q(62, -38, 1, 34, '#8f2036'); q(6, -32, 48, 17, '#fff3d8');
  c.fillStyle = '#3a1d1a'; c.font = '11px "Jersey 15"'; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText('PANADERÍA', x + 10, y - 20);
  for (const a of [18, 72]) { for (const [r, color] of [[9, '#20172b'], [4, '#a9acd2']] as const) { c.fillStyle = color; c.beginPath(); c.arc(x + a, y - 1, r, 0, 7); c.fill(); } if (f) q(a - 1 + Math.round(Math.cos(f * .4) * 3), -2 + Math.round(Math.sin(f * .4) * 3), 2, 2, '#20172b'); }
  q(90, -14, 5, 5, '#ffe27a'); q(-2, -34, 6, 24, '#20172b');
}
const entre = (v: number) => Math.max(0, Math.min(1, v));
/** La calle frente al banco, con el origen en su esquina. Sale, sube a la camioneta, arranca y las patrullas llegan tarde. */
export function pintaCalle(c: Pincel, e: GameEngine, ancho: number, orilla: number, t: number, quieto: boolean, pollo: (x: number, y: number, pose: 'down' | 'right', anda: boolean) => void) {
  const m = ancho / 2, f = quieto ? 0 : e.frame, corre = quieto ? .3 : entre((t - 6) / 46), sube = !quieto && t > 118, arranca = quieto ? 0 : Math.max(0, t - 140), van = m + 56 + arranca * arranca * .035;
  for (const [x, color] of [[-70, '#ff4f5f'], [ancho + 40, '#5f8dff']] as const) brillo(c, x, -14, 95, color, quieto ? .6 : .3 + .3 * Math.abs(Math.sin(f * .12)));
  if (van < ancho + orilla + 120) camioneta(c, Math.round(van), 2, arranca ? f : 0);
  if (!sube) {
    // Si lleva algo en la cabeza, el pan va encima y no lo tapa.
    const aspecto = aspectoDe(e), alto = aspecto === 'robber' ? 0 : 6 - altoPato(aspecto);
    const x = Math.round(m + 2 + corre * 18), anda = corre < 1 && !quieto, y = -30, brinca = corre >= 1 && !quieto && t % 24 < 6 ? -2 : 0; pollo(x, y + brinca, corre < 1 ? 'right' : 'down', anda);
    c.save(); c.translate(x + (corre < 1 && !alto ? 6 : 14), y + 3 - alto + brinca); if (esSucursal(e.map.floorIndex)) pintaBolsita(c, 0, 5); else mordido(c, e.fuga?.trozos ?? 5); c.restore();
  }
  if (quieto) { patrulla(c, -66, 0); patrulla(c, ancho + 22, 0); return; }
  [[190, m - 62], [208, m - 116]].forEach(([desde, para]) => { const v = 1 - Math.pow(1 - entre((t - desde) / 70), 2); if (v > 0) patrulla(c, Math.round(-orilla - 60 + (para + orilla + 60) * v), f); });
}
