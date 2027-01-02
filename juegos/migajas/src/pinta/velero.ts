// El barco visto desde arriba, en cualquier rumbo, y lo que se encuentra en el mar. El barco se arma por rebanadas, de la quilla a la punta del palo: así gira completo sin dibujar cada lado a mano.
import { azar, conSombra, fina, hex, Lienzo, mezcla, R, TINTA, type Color, type Rampa } from './lienzo.ts';
import { barril } from './cosas.ts';
import { TINTES } from './tintes.ts';

export const RUMBOS_BARCO = 32;
export interface Tripulante { piel: Rampa; pelo: Rampa; ropa: Rampa; /** 1 o más: lleva gorro de panadero. */ gorro: boolean }
/** `k`: uno de los 32 rumbos, 0 mira al este y crece hacia el sur. `vela`: qué tan inflada va, de 0 a 1. */
export function velero(k: number, q: Tripulante, changos = 0, vela = 1): Lienzo {
  const W = 156, H = 170, cx = 78, cy = 122, f = new Lienzo(W, H, cx, cy), an = k / RUMBOS_BARCO * Math.PI * 2, co = Math.cos(an), se = Math.sin(an), AP = .8, M = fina(R.madera), TB = fina(R.tabla), V = fina(R.tela), PA = fina(R.pan), RO = fina(q.ropa), PI = fina(q.piel), PE = fina(q.pelo), CH = fina(R.chango), BL = fina(R.hueso);
  const LA = 54, LP = 44, MANGA = 21, ALTO = 15, PISO = 9, tono = (F: Rampa, t: number) => F[Math.max(0, Math.min(8, Math.round(t)))];
  // Medio ancho del casco a tantos puntos de la mitad: proa en punta, popa cortada
  const manga = (u: number, z: number) => { const s = .66 + .34 * Math.min(1, z / 10), largo = LA * (.84 + .16 * z / ALTO); if (u > largo || u < -LP) return 0; return MANGA * s * (u > 0 ? Math.pow(Math.max(0, 1 - (u / largo) ** 2.1), .8) : 1 - .3 * (u / LP) ** 2); };
  const pon = (u: number, v: number, z: number, c: Color) => f.p(cx + u * co - v * se, cy + (u * se + v * co) * AP - z, c);
  const disco = (u: number, v: number, z: number, r: number, F: Rampa, t: number) => { for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (a * a + b * b <= r * r + .4) f.p(cx + u * co - v * se + a, cy + (u * se + v * co) * AP - z + b * AP, tono(F, t - a / r * 1.5 - b / r * .4)); };
  const MA = 4, PALO = 86;
  for (let z = -3; z <= PALO; z++) {
    if (z <= ALTO + 2) for (let Y = -60; Y <= 60; Y++) for (let X = -62; X <= 62; X++) {
      const y = Y / AP, u = X * co + y * se, v = -X * se + y * co, a = Math.abs(v); if (a > MANGA || u > LA || u < -LP) continue; const b = manga(u, Math.min(z, ALTO)); if (b <= 0 || a > b) continue; const borde = b - a < 2.6 || u < -LP + 2.6 || manga(u + 2.6, Math.min(z, ALTO)) < a; let c: Color;
      if (z > PISO && !borde) { if (z !== ALTO + 1 && z !== ALTO + 2) continue; continue; }
      if (borde) { // tingladillo: la luz pega según hacia dónde mira la tabla
        const s = Math.sign(v) || 1, nx = -se * s * .9 + co * Math.max(0, u / LA) * .8 - (u < -LP + 2.6 ? co : 0), ny = co * s * .9 + se * Math.max(0, u / LA) * .8 - (u < -LP + 2.6 ? se : 0), luz = -nx * .75 - ny * .25, fila = ((z + 30) % 4); let t = 3.9 + luz * 2.4 - (fila === 0 ? 2.2 : fila === 3 ? -.8 : 0) + (z < 3 ? -1.2 : 0); if ((Math.round(u) + Math.floor((z + 30) / 4) * 13) % 21 === 0) t -= 1.4; c = tono(M, t); if (z < 1) c = mezcla(c, hex('#123040'), .5); if (z >= ALTO) c = tono(TB, 5.4 + luz * 1.6); if (z === ALTO + 2) continue; if (z === 11 || z === 12) c = tono(RO, 3.6 + luz * 2.2);
      } else { if (z < PISO) continue; const t = 4.1 - (((Math.round(v) % 5) + 5) % 5 === 0 ? 2.4 : 0) - (Math.round(u) % 17 === 0 ? 1.4 : 0) - (b - a < 5 ? 1.2 : 0); c = tono(TB, t); }
      f.p(cx + X, cy + Y - z, c);
    }
    if (z > PISO && z < 20) { // en cubierta: barriles, cabo y una caja de pan
      if (z < 18) { disco(24, -5, z, 5, M, z % 5 === 0 ? 1.4 : 4.4); disco(24, 7, z, 4.4, M, z % 5 === 0 ? 1.4 : 4); if (z === 17) { disco(24, -5, z, 4, TB, 5); disco(24, 7, z, 3.4, TB, 4.6); } } for (let b = -6; b <= 6; b += .6) for (let a = -6; a <= 6; a += .6) if (z < 16) pon(-14 + a, 11 + b * .7, z, tono(TB, z === 15 ? (Math.round(a) % 4 === 0 ? 3 : 6) : 3.2 - a * .1));
    }
    for (let n = 0; n < Math.min(4, changos); n++) { const [u, v] = [[12, -12], [-2, 13], [36, 2], [-34, -9]][n], h = z - PISO; if (h <= 0 || h > 17) continue; if (h < 9) disco(u, v, z, 4.4 - Math.abs(h - 4) * .25, CH, 4); else disco(u, v, z, 3.9 - Math.abs(h - 13) * .5, h > 11 && h < 14 ? CH : CH, 4.8); if (h === 12) for (const d of [-4, 4]) pon(u + d * -se * .0, v + d, z, CH[6]); if (h === 8) disco(u, v, z, 3.2, R.rojo, 2.4); }
    { // quien lleva el timón, a popa
      const h = z - PISO, u = -27, v = 0; if (h > 0 && h <= 36) { if (h < 7) { disco(u, v - 2.4, z, 2.6, fina(R.noche), 3.4); disco(u, v + 2.4, z, 2.6, fina(R.noche), 3); } else if (h < 19) { disco(u, v, z, 5.2 - Math.max(0, h - 16) * .6, RO, 4.2); for (const s of [-1, 1]) { const r = Math.min(1, (18 - h) / 8), ua = u + r * 7, va = v + s * (5.6 - r * 1.4); if (h > 9) disco(ua, va, z, 1.7, h < 12 ? PI : RO, 4.6); } } else if (h < 29) { disco(u, v, z, h < 21 ? 3.4 : 5.2 - Math.abs(h - 24) * .3, PI, 5); if (h > 21) for (let g = -2.2; g <= 2.2; g += .16) { const r = 5.3 - Math.abs(h - 24) * .28; pon(u - Math.cos(g) * r, v + Math.sin(g) * r, z, tono(PE, 3.6)); pon(u - Math.cos(g) * (r - 1), v + Math.sin(g) * (r - 1), z, tono(PE, 3)); } if (h === 24) for (const s of [-2.2, 2.2]) pon(u + 5, v + s, z, hex('#1b0f12')); if (h >= 27) disco(u, v, z, 4.6, q.gorro ? BL : PE, 4.4); } else if (q.gorro) disco(u, v, z, h < 32 ? 4.4 : 6.4 - Math.max(0, h - 34) * 1.4, BL, h < 32 ? 4 : 5.6); else if (h < 31) disco(u, v, z, 4 - (h - 29) * 1.4, PE, 5); }
      if (h > 0 && h < 15) { if (h < 7) disco(-16, 0, z, 2, M, 3.4); else for (let g = 0; g < 6.3; g += .2) { const r = 5.4, hh = 10 + Math.sin(g) * 4.6; if (Math.abs(hh - h) < .8) pon(-16, Math.cos(g) * r, z, tono(M, 5)); } }
    }
    if (z > PISO) { // el palo, la vela mayor que se infla y la de proa
      if (z < PALO) disco(MA, 0, z, z > 60 ? 1.6 : 2.2, M, 4.8);
      const b0 = 27, b1 = 74; if (z >= b0 && z <= b1) { const h = (z - b0) / (b1 - b0), an2 = 27 - h * 7, pan = Math.sin((.16 + h * .84) * Math.PI) * 15 * vela + 1.5, orilla = z <= b0 + 1 || z >= b1 - 1; for (let v = -an2; v <= an2; v += .42) { const e = v / an2, u = MA + 2.5 + pan * (1 - e * e), inc = -2 * e * pan / an2, nx = (co + se * inc), luz = -nx * .5 - (se - co * inc) * .25 + .35 * Math.sin(h * 3.1); let t = 5.6 + luz * 2.2 - (((Math.round(v) % 11) + 11) % 11 === 0 ? 1.2 : 0) + (h < .12 ? -1 : 0), c = tono(V, t); const ex = v / 11.5, ey = (h - .54) / .2, d = ex * ex + ey * ey; if (d < 1) { const g = Math.abs(((v + (h - .54) * 14) % 7 + 7) % 7 - 3.5); c = tono(PA, 5 - e * 1.5 + (ey > 0 ? 1 : -1) * .9 - (d > .8 ? 2.4 : 0) - (g < .8 && d < .6 ? 2.6 : 0)); } if (orilla) c = tono(M, 4.6 - e); pon(u, v, z, c); pon(u - .8, v, z, orilla ? tono(M, 3) : tono(V, t - 1.6)); } }
      if (z > ALTO + 3 && z < 80) { const h = (z - ALTO - 3) / (80 - ALTO - 3), u1 = LA + 6 - h * (LA + 1), u0 = Math.max(MA + 3, u1 - (1 - h) * 24 - 2); for (let u = u0; u <= u1; u += .5) { const e = (u - u0) / Math.max(1, u1 - u0), v = Math.sin(e * Math.PI) * 5 * vela * (1 - h); pon(u, v, z, u > u1 - 1 ? tono(M, 3) : tono(V, 5 - se * 1.2 + e * .8 - (Math.round(z) % 12 === 0 ? 1 : 0))); } }
      if (z >= PALO - 8) for (let u = 0; u < 17 - (PALO - z) * .4; u++) pon(MA - u, Math.sin(u * .5) * 2, z, tono(RO, 4.6 - u * .1));
    }
  }
  return f.orilla(mezcla(TINTA, hex('#123040'), .25), .25);
}
/** Los restos de un barco que se hundió: tablas y espuma. */
export function naufragio(): Lienzo { const f = new Lienzo(120, 70, 60, 44), W = R.madera; for (const [x, y, x1, y1, g] of [[14, 40, 48, 30, 4], [40, 52, 86, 46, 4.4], [66, 30, 104, 40, 3.6], [30, 22, 54, 20, 3]] as const) f.tubo([[x, y], [x1, y1]], [g], W, { trama: .5 }); f.tubo([[60, 44], [64, 8]], [2.6, 1.6], W); f.mancha([[65, 12], [84, 20], [80, 32], [65, 36]], R.tela, { b: 6, sube: -.1 }); return f.orilla(); }

const AGUA = TINTES.mar.mar;
/** Anillo de espuma alrededor de algo que sale del agua. */
function espuma(f: Lienzo, cx: number, cy: number, rx: number, ry: number, n: number, s: number) { const a = azar(s + n * 7), E = hex('#dcefe6'), E2 = hex('#8fbfb8'); for (let g = 0; g < 6.283; g += .02) { const k = 1 + Math.sin(g * 5 + s + n * 1.6) * .07 + Math.sin(g * 11 + s * 2 - n) * .04; f.p(cx + Math.cos(g) * rx * k, cy + Math.sin(g) * ry * k, a.si(.72) ? E : E2); if (Math.sin(g * 7 + s + n * 2) > .2) f.p(cx + Math.cos(g) * rx * k * 1.12, cy + Math.sin(g) * ry * k * 1.12, E2); } }
/** Arrecife: picos de piedra que rompen el agua. El último tipo es un barco encallado. `r` en casillas de mar. */
export function arrecife(r: number, v: number, n: number): Lienzo {
  const w = Math.round(r * 48), W = w * 2 + 44, H = Math.round(w * 1.7) + 84, f = new Lienzo(W, H, W / 2, H - w * .8 - 18), cx = W / 2, cy = f.ay, a = azar(v * 31 + w), P = [R.piedra, R.pena, TINTES.volcan.pena, R.piedra][v];
  for (let y = -w * .84; y <= w * .84; y++) for (let x = -w * 1.06; x <= w * 1.06; x++) { const d = Math.hypot(x / 1.06, y / .84) / w + Math.sin(Math.atan2(y, x) * 5 + v) * .06; if (d < .96) f.p(cx + x, cy + y, mezcla(AGUA[5], AGUA[6], d < .7 ? .6 : 0) & 0xffffff | (d < .8 ? 150 : 90) << 24); } espuma(f, cx, cy, w * .9, w * .68, n, v);
  const pico = (x: number, y: number, q: number, h: number) => { f.mancha([[x - q, y], [x - q * .8, y - h * .45], [x - q * .2, y - h], [x + q * .25, y - h * .86], [x + q * .7, y - h * .4], [x + q, y], [x + q * .3, y + q * .36], [x - q * .5, y + q * .34]], P, { b: q * .6, sube: .05, trama: .3 }); for (let k = 0; k < 3; k++) { const X = x + a.entre(-q * .5, q * .4), Y = y - h * a.entre(.3, .8); f.raya([[X, Y], [X + 2, Y + 6], [X - 1, Y + 11]], .9, P[1]); } for (let k = -q; k < q; k++) if (a.si(.7)) f.p(x + k, y + q * .28 * Math.sqrt(1 - (k / q) ** 2) + 1, hex('#dcefe6')); };
  if (v === 3) { const W_ = R.madera; for (let k = 0; k < 6; k++) { const x = cx - w * .6 + k * w * .24, h = 16 + Math.sin(k / 5 * 3.14) * 14; f.tubo([[x, cy + 6], [x - 5, cy - h * .6], [x + 2, cy - h]], [3.2, 2.8, 1.6], W_); } f.tubo([[cx - w * .78, cy + 4], [cx, cy + 9], [cx + w * .7, cy - 2]], [5, 5.6, 3.4], W_, { trama: .5 }); f.tubo([[cx - 2, cy + 2], [cx + 10, cy - w * .5 - 34]], [3.4, 2], W_).tubo([[cx - 12, cy - w * .4 - 14], [cx + 30, cy - w * .4 - 24]], [1.8], W_); f.mancha([[cx + 8, cy - w * .4 - 20], [cx + 28, cy - w * .4 - 24], [cx + 24, cy - w * .2], [cx + 12, cy - w * .2 - 4]], R.tela, { b: 5, sube: -.3 }); pico(cx + w * .55, cy + 8, w * .22 + 4, 20); pico(cx - w * .62, cy + 10, w * .2 + 3, 14); }
  else { pico(cx - w * .36, cy - w * .2, w * .34, w * .7 + 8); pico(cx + w * .34, cy - w * .1, w * .4, w * .95 + 12); pico(cx - w * .08, cy + w * .26, w * .36, w * .56 + 6); pico(cx + w * .6, cy + w * .2, w * .18, w * .28); }
  return f.orilla(mezcla(TINTA, hex('#123040'), .4), .2);
}
/** Lo que flota y se puede subir al barco. */
export function resto(que: 'caja' | 'barril' | 'red' | 'cofre', n: number): Lienzo {
  const f = new Lienzo(64, 54, 32, 38), W = R.madera, H = R.hierro; f.sombra(32, 40, 24, 8, 90); espuma(f, 32, 40, 23, 7.6, n, 3);
  if (que === 'caja') { f.tabla(17, 16, 30, 24, R.tabla, 3); f.mancha([[17, 16, 1], [22, 9, 1], [51, 9, 1], [47, 16, 1]], R.tabla, { b: 1, sube: .3 }); f.mancha([[47, 16, 1], [51, 9, 1], [51, 31, 1], [47, 40, 1]], R.tabla, { b: 1, sube: -.5 }); f.tubo([[19, 19], [45, 37]], [1.8], W); f.caja(17, 16, 30, 2, W[3]).caja(17, 37, 30, 2, W[1]).caja(17, 16, 2, 23, W[3]).caja(45, 16, 2, 23, W[1]); }
  else if (que === 'barril') { const b = barril(); for (let y = 4; y < 34; y++) for (let x = 0; x < b.w; x++) { const c = b.lee(x, y); if (c >>> 24 === 255) f.p(x + 32 - b.ax + (22 - y) * .22, y + 7, c); } }
  else if (que === 'red') {
    // Una malla suelta, tendida sobre el agua, con flotadores de vidrio y un pez atorado.
    const dentro = (x: number, y: number) => { const a = (x - 32) / 25, b = (y - 31) / 10.5, g = Math.atan2(b, a); return a * a + b * b < (1 + .13 * Math.sin(g * 3 + 1) + .09 * Math.sin(g * 5)) ** 2; };
    for (let y = 16; y < 46; y++) for (let x = 2; x < 62; x++) { if (!dentro(x, y)) continue; const u = x + Math.sin(y * .4) * 1.6, v = y * 1.75 + Math.sin(x * .22) * 2.2, orilla = !dentro(x - 1, y) || !dentro(x + 1, y) || !dentro(x, y - 1) || !dentro(x, y + 1); if (orilla) f.p(x, y, R.tela[2]); else if ((Math.floor(u + v) % 8 + 8) % 8 === 0 || (Math.floor(u - v) % 8 + 8) % 8 === 0) f.p(x, y, R.tela[1]); }
    f.mancha([[27, 32], [33, 28.5], [40, 31], [45, 28.5, 1], [45, 35.5, 1], [40, 33.5], [33, 35]], R.pez, { b: 3 }); f.p(30, 31, TINTA); for (const [x, y, r] of [[9, 29, 4], [21, 21, 3.4], [43, 20.5, 3.6], [55, 31, 4], [40, 42, 3.8], [19, 41, 3.4]]) { f.bola(x, y, r, r, R.verdeagua, { trama: 0 }); f.p(x - 1, y - 2, R.tela[4]); }
  }
  else { f.mancha([[14, 24, 1], [15, 15], [22, 10], [44, 10], [51, 15], [51, 24, 1]], W, { b: 7, sube: .1 }); f.tabla(14, 23, 38, 17, W, 2); for (const x of [19, 43]) { f.caja(x, 11, 5, 29, H[1]).caja(x, 11, 4, 28, H[3]).caja(x, 11, 1, 28, H[4]); } f.caja(14, 23, 38, 2, W[0]); f.mancha([[28, 21, 1], [38, 21, 1], [38, 29], [33, 32], [28, 29]], R.oro, { b: 2, sube: .2 }); f.caja(32, 25, 3, 4, hex('#120c0c')); }
  for (let y = 40; y < 54; y++) for (let x = 0; x < 64; x++) if (((x - 32) / 23) ** 2 + ((y - 40) / 7.6) ** 2 < 1 && f.lee(x, y) >>> 24 === 255) f.p(x, y, mezcla(f.lee(x, y), AGUA[4], .6)); return f;
}
/** Una gaviota con las alas abiertas, en cuatro tiempos. */
export function gaviota(n: number): Lienzo { const f = new Lienzo(34, 22, 17, 14), h = [6, 2, -4, 1][n], B = R.hueso; f.tubo([[17, 12], [9, 9 - h * .7], [2, 12 - h]], [2, 1.9, .7], B).tubo([[17, 12], [25, 9 - h * .7], [32, 12 - h]], [2, 1.9, .7], B, { sube: -.1 }); f.tubo([[12, 13], [18, 12], [22, 11]], [1.6, 2.5, 1.9], B, { sube: .3 }); f.ps(R.noche[1], 2, 12 - h, 3, 12 - h, 31, 12 - h, 32, 12 - h); f.ps(R.oro[2], 24, 11, 25, 12); return conSombra(f.orilla(hex('#2b3138'), .3), .1, .1); }
/** Un pez bajo el agua: solo la sombra, con el lomo claro. */
export function pezSombra(n: number): Lienzo { const f = new Lienzo(30, 14, 15, 7), m = Math.sin(n * 1.571) * 2, c = hex('#0e2b3a', 170), l = hex('#8fd0cc', 150); f.tubo([[4, 7 + m], [12, 7 - m * .4], [21, 7], [26, 7]], [1, 3.4, 2.8, .8], c); f.poli(c, 5, 7 + m, 0, 2 + m, 0, 12 + m); f.linea(10, 6, 20, 5, l); return f; }
