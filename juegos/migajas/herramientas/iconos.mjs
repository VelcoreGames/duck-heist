// Saca los iconos de la página y de la app de Android, y los retratos y cosas que enseña la página. Todo con el mismo pincel que dibuja el juego. La imagen del enlace la hace pagina.mjs.
// Uso: node juegos/migajas/herramientas/iconos.mjs. Si cambia el dibujo, sube V aquí, en index.html y en vite.config.ts: los celulares guardan el anterior.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';
import { hex, Lienzo, mezcla, R } from '../src/pinta/lienzo.ts';
import { fijo } from '../src/motor/azar.ts';
import { logo } from '../src/pinta/escenas.ts';
import { icono as dibujoDe } from '../src/pinta/iconos.ts';
import { LIGAN } from '../src/motor/vecinos.ts';
import { BAJA, ALTO, ANCHO, deVecino, persona, traje } from '../src/pinta/gente.ts';
import { retrato, RH, RW } from '../src/pinta/retrato.ts';

const V = 'v2', AQUI = dirname(fileURLToPath(import.meta.url)), PUBLICO = join(AQUI, '../publico'), RES = join(AQUI, '../android/app/src/main/res'), MEDIA = join(AQUI, '../../../sitio/media/migajas');

/** El panadero de las pláticas, serio, detrás de una hogaza mordida. Mide 160 × 148 y deja libre lo de atrás. */
function panadero() {
  const t = traje({ sexo: 0, cuerpo: 1, piel: 1, pelo: 1, ropa: 0, ojos: 1, peinado: 0, barba: 1, estilo: 0, gorro: 1, mandil: 0 }), cara = retrato(t, 'enojo'), f = new Lienzo(160, 148); for (let y = 0; y < 148; y++) for (let x = 0; x < 160; x++) { const c = cara.d[(y + 6) * cara.w + x]; if (c >>> 24) f.p(x, y, c); }
  // La hogaza: los cortes, la harina y la mordida, que se saca antes de la orilla para que la línea la siga
  const pan = new Lienzo(128, 128), B = R.pan, M = [[104, 88, 12], [115, 99, 11], [121, 112, 9]], todo = pan.mancha([[10, 112], [13, 98], [28, 87], [50, 82], [76, 82], [100, 87], [115, 98], [118, 112], [104, 121], [64, 124], [24, 121]], B, { b: 15, sube: .1, trama: .25 });
  for (const x of [30, 50, 70, 89]) { pan.tubo([[x - 7, 109], [x - 2, 98], [x + 7, 88]], [1.4, 4.4, 1.4], [B[1], B[2], R.hueso[2], R.hueso[3], R.hueso[4]], { en: todo }).raya([[x - 4.6, 110.6], [x + .6, 99.4], [x + 9, 89.6]], 1.5, B[0], todo); }
  for (let k = 0; k < 150; k++) { const x = 20 + fijo(k, 1, 7) * 88, y = 84 + fijo(k, 2, 7) ** 1.7 * 22; if (todo.d[(Math.round(y) - todo.y) * todo.w + Math.round(x) - todo.x] === 1) pan.p(x, y, R.hueso[fijo(k, 3, 7) < .5 ? 3 : 4]); }
  for (let y = 74; y < 128; y++) for (let x = 84; x < 128; x++) { if (!pan.lee(x, y)) continue; const d = Math.min(...M.map(([u, v, r]) => Math.hypot(x + .5 - u, y + .5 - v) - r - Math.sin(x * .9 + y * 1.3) * .6)); if (d < 0) pan.p(x, y, 0); else if (d < 7) pan.p(x, y, d > 5.6 ? B[2] : fijo(x, y, 5) < .16 ? R.hueso[1] : R.hueso[d < 2 ? 4 : d < 4.4 ? 3 : 2]); }
  for (let y = 92; y < 148; y++) for (let x = 0; x < 160; x++) { const q = Math.hypot((x - 80) / 64, (y - 122) / 27); if (q < 1 && f.lee(x, y) >>> 24) f.p(x, y, mezcla(f.lee(x, y), 0xff160d10, .55 * Math.min(1, (1 - q) * 3))); } pan.orilla(); f.pega(pan, 16, 19); return f;
}
/** La luz del horno en la noche: se aclara hacia el centro, con trama. */
function fondo(n) { const f = new Lienzo(n, n), M = ['#0f1516', '#172020', '#22302b', '#333f30', '#535034', '#806634', '#b08039'].map(c => hex(c)); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const d = Math.hypot(x + .5 - n * .5, (y + .5 - n * .6) * 1.05) / n, q = (.7 - d) * 12.5 + ((x + y) % 2 ? .22 : -.22); f.p(x, y, M[Math.max(0, Math.min(6, Math.floor(q)))]); } return f; }
/** El icono en `n` puntos por lado. `redondo`: qué tanto se redondean las esquinas. `baja`: cuánto queda debajo del panadero, que Android recorta. */
function icono(n, { lleno = true, redondo = 0, baja = 0 } = {}) {
  const f = lleno ? fondo(n) : new Lienzo(n, n), x = Math.round((n - 160) / 2), y = n - 148 - baja, p = panadero(); f.pega(p, x, y); for (let b = 0; b < baja; b++) for (let a = 0; a < 160; a++) { const c = p.d[147 * 160 + a]; if (c >>> 24) f.p(x + a, y + 148 + b, c); }
  for (const [a, b, t] of [[134, 94, 4], [140, 104, 3], [128, 86, 3], [137, 114, 4]]) f.caja(x + a, y + b, 3, 2, R.pan[t]).p(x + a, y + b + 2, R.pan[1]);
  if (redondo) for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) { const u = Math.max(redondo - a - .5, a + .5 - n + redondo, 0), v = Math.max(redondo - b - .5, b + .5 - n + redondo, 0); if (Math.hypot(u, v) > redondo) f.d[b * n + a] = 0; }
  return f;
}
// ---- PNG, sin navegador
const TABLA = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = b => { let c = ~0; for (const v of b) c = TABLA[(c ^ v) & 255] ^ (c >>> 8); return ~c >>> 0; };
const trozo = (q, d) => { const o = Buffer.alloc(d.length + 12); o.writeUInt32BE(d.length, 0); o.write(q, 4); d.copy(o, 8); o.writeUInt32BE(crc(o.subarray(4, d.length + 8)), d.length + 8); return o; };
/** El color de ese pedazo del dibujo. Si el tamaño cae parejo es un solo punto; si no, el promedio, para que no salgan unos puntos más gordos que otros. */
function punto(f, x, y, an, al) {
  if (Number.isInteger(1 / an)) return f.d[Math.floor(y + al / 2) * f.w + Math.floor(x + an / 2)]; let r = 0, v = 0, z = 0, t = 0; const n = 6; for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) { const c = f.lee(Math.floor(x + (a + .5) * an / n), Math.floor(y + (b + .5) * al / n)), k = c >>> 24; r += (c & 255) * k; v += ((c >>> 8) & 255) * k; z += ((c >>> 16) & 255) * k; t += k; }
  return t ? (Math.round(t / n / n) << 24 | Math.round(z / t) << 16 | Math.round(v / t) << 8 | Math.round(r / t)) >>> 0 : 0;
}
function png(f, w, h = Math.round(w * f.h / f.w)) {
  const a = Buffer.alloc(h * (w * 4 + 1)); for (let y = 0, i = 0; y < h; y++) { i++; for (let x = 0; x < w; x++, i += 4) a.writeUInt32LE(punto(f, x * f.w / w, y * f.h / h, f.w / w, f.h / h), i); }
  const c = Buffer.alloc(13); c.writeUInt32BE(w, 0); c.writeUInt32BE(h, 4); c.set([8, 6, 0, 0, 0], 8); return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), trozo('IHDR', c), trozo('IDAT', deflateSync(a, { level: 9 })), trozo('IEND', Buffer.alloc(0))]);
}
for (const d of [PUBLICO, MEDIA, join(RES, 'mipmap-xxxhdpi'), join(RES, 'drawable-xxxhdpi')]) mkdirSync(d, { recursive: true });
const suelto = icono(152, { redondo: 32 });
for (const [archivo, lado, dibujo] of [
  [join(PUBLICO, `icono-${V}-192.png`), 192, suelto], [join(PUBLICO, `icono-${V}-512.png`), 512, suelto], [join(PUBLICO, `icono-${V}-completo-512.png`), 512, icono(176)], [join(PUBLICO, `icono-${V}-iphone.png`), 180, icono(152)], [join(MEDIA, `icono-${V}.png`), 288, suelto],
  [join(RES, 'mipmap-xxxhdpi/icono.png'), 192, suelto], [join(RES, 'drawable-xxxhdpi/icono_frente.png'), 432, icono(216, { lleno: false, baja: 32 })], [join(RES, 'drawable-xxxhdpi/icono_fondo.png'), 432, fondo(216)], [join(RES, 'drawable-xxxhdpi/portada.png'), 640, suelto],
]) writeFileSync(archivo, png(dibujo, lado));

// Para la página del juego: las cosas en una sola hoja, de 48 en 48 y en este orden, y el nombre.
const COSAS = ['cosa:pan', 'cosa:pan_platano', 'cosa:pan_bayas', 'cosa:empanada', 'cosa:trigo', 'cosa:madera', 'cosa:platano', 'cosa:baya', 'cosa:pescado', 'signo:sol', 'signo:luna', 'signo:hoja', 'cosa:cobre', 'cosa:hierro', 'cosa:piedra', 'cosa:fibra', 'cosa:flor', 'cosa:vino', 'cosa:ramo', 'cosa:perla', 'cosa:anillo', 'signo:vida', 'cosa:pan_cerezo', 'cosa:pan_calabaza', 'cosa:pan_tuna', 'cosa:pan_hongos', 'cosa:pan_pinon', 'cosa:pan_chile', 'cosa:petalo', 'cosa:calabaza', 'cosa:tuna', 'cosa:hongo', 'cosa:pinon', 'cosa:chile', 'signo:azar'], hoja = new Lienzo(48 * COSAS.length, 48); COSAS.forEach((q, n) => { const f = dibujoDe(q); hoja.pega(f, n * 48 + Math.round((48 - f.w) / 2), Math.round((48 - f.h) / 2)); }); writeFileSync(join(MEDIA, 'cosas-v3.png'), png(hoja, hoja.w)); const nombre = logo('MIGAJAS', 4); writeFileSync(join(MEDIA, `nombre-${V}.png`), png(nombre, nombre.w)); console.log('nombre', nombre.w, nombre.h);

// La gente del pueblo con quien se puede ligar, seria arriba y contenta abajo, y diez panaderos distintos.
const gente = new Lienzo(RW * LIGAN.length, RH * 2), filas = [0, 1].map(k => LIGAN.map(v => retrato(deVecino(v), k ? 'feliz' : 'normal'))); filas.forEach((l, b) => l.forEach((f, a) => gente.pega(f, a * RW, b * RH))); writeFileSync(join(MEDIA, `gente-${V}.png`), png(gente, gente.w));
const DIEZ = [[1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1], [0, 2, 5, 2, 1, 10, 0, 1, 0, 1, 1], [3, 0, 0, 0, 2, 4, 4, 1, 0, 1, 1], [4, 4, 9, 1, 1, 6, 0, 4, 2, 2, 0], [0, 3, 1, 0, 1, 3, 5, 3, 0, 1, 0], [5, 0, 8, 1, 2, 8, 0, 2, 0, 1, 1], [2, 7, 6, 0, 0, 9, 1, 2, 4, 2, 0], [1, 9, 0, 1, 0, 7, 0, 3, 3, 2, 0], [5, 5, 3, 0, 1, 1, 3, 0, 1, 2, 1], [4, 2, 4, 1, 1, 8, 0, 4, 1, 0, 0]].map(([piel, pelo, ropa, sexo, cuerpo, peinado, barba, estilo, gorro, ojos, mandil]) => ({ piel, pelo, ropa, sexo, cuerpo, peinado, barba, estilo, gorro, ojos, mandil }));
const diez = new Lienzo(72 * DIEZ.length, ALTO - BAJA); DIEZ.forEach((a, n) => diez.pega(persona(traje(a), 0, -1), n * 72 - (ANCHO - 72) / 2, -BAJA)); writeFileSync(join(MEDIA, 'panaderos-v3.png'), png(diez, diez.w));

// La carta que enseña la página mientras nadie escribe otra semilla. Sale del mismo código que corre ahí; los renglones que imprime son los de sitio/paginas/migajas.html.
globalThis.self = { postMessage: ({ f, W, l }) => { writeFileSync(join(MEDIA, 'mar-v3.png'), png({ w: W, h: W, d: f, c: (x, y) => f[y * W + x] }, W)); for (const s of l) console.log(s.isla, s.bioma, s.nombre, `--x:${s.x}%;--y:${s.y}%`); } }; await import('../../../sitio/codigo/migajas-mar.js'); self.onmessage({ data: { texto: '1808', W: 640, n: 0 } });
