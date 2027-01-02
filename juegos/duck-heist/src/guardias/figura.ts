// Pinta a un guardia capa por capa, con su pose. Aquí no se sabe nada de la partida: solo qué dibujo, dónde y cómo está parado.
import { C, G, saca, type Andar, type Capa, type Color, type Dibujo } from './taller';

export const QUIETO: Andar = { t: 0, anda: 0, tiro: 0, apunta: 0, baja: 0, lejos: 0, fase: 0, rumbo: 1, brio: 1, abre: 0, frente: 1, caido: 0 };
export interface Opciones { /** Mirando a la derecha. */ voltea?: boolean; /** Destello del golpe, del 0 al 1. */ golpe?: number; color?: Color; /** Cuánto se ve. */ alfa?: number; /** Sin corriente o a oscuras. */ gris?: boolean; /** Todo de un color. */ silueta?: Color; /** Una orilla de ese color alrededor. */ orilla?: Color; sinSombra?: boolean; sinLuz?: boolean }
const se = (k: Capa, a: Andar) => typeof k[4] !== 'function' || k[4](a);
/** La orilla de cada trozo ya pintada de un color: se hace una vez y se guarda. */
const orlas = new WeakMap<HTMLCanvasElement, Map<Color, HTMLCanvasElement>>();
function orla(im: HTMLCanvasElement, color: Color) {
  let m = orlas.get(im); if (!m) orlas.set(im, m = new Map()); let l = m.get(color); if (l) return l;
  l = document.createElement('canvas'); l.width = im.width + 2; l.height = im.height + 2; const g = l.getContext('2d')!; for (const [x, y] of [[0, 1], [2, 1], [1, 0], [1, 2]]) g.drawImage(im, x, y); g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, l.width, l.height); m.set(color, l); return l;
}
/** Pone todos sus trozos. Con `orilla` pone nada más lo que les asoma alrededor, para pasar primero y dejar el cuerpo encima. */
function capas(c: CanvasRenderingContext2D, d: Dibujo, a: Andar, orilla?: Color) {
  const z = d.z ?? 1, pega = (k: Capa) => {
    if (!se(k, a)) return; const h = saca(k[0], z); if (!h) return; const ex = Math.round((k[1] - C) * z), ey = Math.round((k[2] - G) * z), m = k[3]?.(a.t, a) ?? []; c.save();
    // El escudo se recorre hacia donde cubre: de lado queda enfrente; arriba o abajo, al centro.
    if (k[4] === 'escudo') c.translate(Math.round((1 - a.frente) * 15 * z), Math.round(a.baja * 9 * z));
    c.translate(Math.round(ex + (m[0] ?? 0) * z), Math.round(ey + (m[1] ?? 0) * z)); if (m[2]) c.rotate(m[2]); if (m[3] !== undefined) c.scale(m[3] || .01, m[4] ?? 1); if (orilla) c.drawImage(orla(h.im, orilla), h.x - ex - 1, h.y - ey - 1); else c.drawImage(h.im, h.x - ex, h.y - ey); c.restore();
  };
  const detras = a.baja < -.5; if (detras) for (const k of d.capas) if (k[4] === 'escudo') pega(k); for (const k of d.capas) if (!detras || k[4] !== 'escudo') pega(k);
}
let aparte: HTMLCanvasElement | null = null; const AW = 168, AH = 132, AX = 84, AY = 108;
/** Pinta con los pies en (x, y). */
export function pintaDibujo(c: CanvasRenderingContext2D, d: Dibujo, x: number, y: number, a: Andar, o: Opciones = {}) {
  const v = o.voltea ? -1 : 1, z = d.z ?? 1, alfa = o.alfa ?? 1, golpe = o.golpe ?? 0; x = Math.round(x); y = Math.round(y); if (alfa <= .01) return;
  if (d.sombra && !o.sinSombra) { c.save(); c.globalAlpha *= .38 * alfa; c.fillStyle = '#0b0614'; c.beginPath(); c.ellipse(x, y, d.sombra * z, d.sombra * z * .28, 0, 0, 6.283); c.fill(); c.restore(); }
  const arma = (k: CanvasRenderingContext2D) => { k.imageSmoothingEnabled = false; k.scale(v, 1); const m = d.todo?.(a.t, a); if (m) { k.translate(Math.round(m[0]), Math.round(m[1])); if (m[2]) k.rotate(m[2]); if (m[3] !== undefined) k.scale(m[3], m[4] ?? 1); } };
  c.save();
  if (golpe > 0 || alfa < .99 || o.gris || o.silueta) {
    if (!aparte) { aparte = document.createElement('canvas'); aparte.width = AW; aparte.height = AH; } const k = aparte.getContext('2d')!; k.setTransform(1, 0, 0, 1, 0, 0); k.globalCompositeOperation = 'source-over'; k.globalAlpha = 1; k.clearRect(0, 0, AW, AH); k.save(); k.translate(AX, AY); arma(k); if (o.orilla) capas(k, d, a, o.orilla); capas(k, d, a); k.restore();
    k.globalCompositeOperation = 'source-atop'; if (o.gris) { k.globalAlpha = .66; k.fillStyle = '#2a2438'; k.fillRect(0, 0, AW, AH); } if (golpe > 0 || o.silueta) { k.globalAlpha = o.silueta ? 1 : golpe; k.fillStyle = o.silueta ?? o.color ?? '#ffffff'; k.fillRect(0, 0, AW, AH); }
    c.imageSmoothingEnabled = false; c.globalAlpha *= alfa;
    c.drawImage(aparte, x - AX, y - AY); c.translate(x, y); arma(c);
  } else { c.translate(x, y); arma(c); if (o.orilla) capas(c, d, a, o.orilla); capas(c, d, a); }
  if (d.encima && !o.sinLuz && !o.gris && !o.silueta) { if (z !== 1) c.scale(z, z); c.translate(-C, -G); d.encima(c, a.t, a); }
  c.restore();
}
/** Deja listos sus trozos sin pasarse de `ms`. Dice si ya acabó. */
export function prepara(l: Dibujo[], ms = 3) { const f = performance.now() + ms; for (const d of l) for (const k of d.capas) if (k[0].h === undefined) { saca(k[0], d.z ?? 1); if (performance.now() > f) return false; } return true; }
/** Lo que ocupa en reposo, contando desde los pies: [izquierda, arriba, derecha, abajo]. */
export function ocupa(d: Dibujo, a: Andar = QUIETO): [number, number, number, number] { let w = 99, n = 99, e = -99, s = -99; for (const k of d.capas) { if (!se(k, a)) continue; const h = saca(k[0], d.z ?? 1); if (!h) continue; w = Math.min(w, h.x); n = Math.min(n, h.y); e = Math.max(e, h.x + h.w); s = Math.max(s, h.y + h.h); } return [w, n, e, s]; }
