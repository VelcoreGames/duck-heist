// Saca los iconos de la página y de la app de Android, y la imagen que sale al compartir el enlace. Todo con el mismo pincel que dibuja el juego.
// Uso: node juegos/migajas/herramientas/iconos.mjs (la imagen del enlace necesita Playwright). Si cambia el dibujo, sube V aquí, en index.html y en vite.config.ts: los celulares guardan el anterior.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';
import { hex, Lienzo, R } from '../src/pinta/lienzo.ts';
import { logo } from '../src/pinta/escenas.ts';
import { icono as dibujoDe } from '../src/pinta/iconos.ts';
import * as C from '../src/pinta/cosas.ts';
import * as G from '../src/pinta/gente.ts';
import { LADO, pintaSuelo } from '../src/pinta/suelo.ts';
import { N, S } from '../src/motor/datos.ts';

const V = 'v1', AQUI = dirname(fileURLToPath(import.meta.url)), PUBLICO = join(AQUI, '../publico'), RES = join(AQUI, '../android/app/src/main/res'), MEDIA = join(AQUI, '../../../sitio/media/migajas');

const GORRO = ['..........444433..........', '....33444444444443322.....', '..344444444444444433332...', '.34444444444444444333322..', '3444444444444444443333221.', '3444444434444434443333221.', '.344444334444334433332221.', '..23344333443334333322211.', '....2433323433234332221...', '....2433323433234332221...', '....3433333433334332221...', '....3444433333333322221...', '....2222222222211111111...'];
/** El panadero, de frente y con la mirada en sombra, detrás de una hogaza mordida. Mide 32 × 34. */
function panadero() {
  const f = new Lienzo(32, 34, 16, 34), P = G.PIELES[0], C = G.PELOS[1], B = R.tela, K = R.rojo, x = 7, y = 12, O = hex('#170d0b');
  // Hombros, orejas, cara, quijada marcada
  f.caja(2, 26, 28, 8, K[1]).caja(2, 26, 5, 8, K[2]).caja(27, 26, 3, 8, K[0]).caja(12, 24, 9, 4, P[1]); f.caja(x - 1, y + 5, 2, 4, P[3]).p(x - 1, y + 7, P[2]).caja(x + 18, y + 5, 2, 4, P[1]);
  for (let b = 0; b < 16; b++) { const q = b > 14 ? 5 : b > 13 ? 3 : b > 11 ? 1 : 0; for (let a = q; a < 19 - q; a++) f.p(x + a, y + b, P[b < 4 ? 1 : b > 13 ? 1 : a > 15 - q ? 1 : a > 12 - q ? 2 : a < 3 ? 4 : 3]); }
  f.caja(x, y, 19, 2, C[0]).caja(x, y + 1, 2, 6, C[2]).caja(x + 17, y + 1, 2, 6, C[1]).p(x + 2, y + 2, C[1]).p(x + 16, y + 2, C[1]);
  // Cejas, ojos, nariz y pómulos
  f.caja(x + 3, y + 4, 5, 1, C[0]).caja(x + 11, y + 4, 5, 1, C[0]).p(x + 7, y + 5, C[0]).p(x + 11, y + 5, C[0]); for (const a of [4, 12]) f.caja(x + a, y + 6, 3, 1, P[0]).caja(x + a + Number(a < 9), y + 6, 2, 2, O).p(x + a + 1, y + 6, hex('#8e7a64')); f.caja(x + 9, y + 5, 1, 5, P[4]).caja(x + 10, y + 6, 1, 4, P[2]).caja(x + 8, y + 10, 3, 1, P[1]).ps(P[2], x + 3, y + 9, x + 4, y + 10, x + 14, y + 9, x + 13, y + 10);
  f.letras(3, 0, GORRO, { 1: B[1], 2: B[2], 3: B[3], 4: B[4] }); f.orilla();
  // El pan: la mordida se saca antes de la orilla, para que la línea la siga
  const pan = new Lienzo(34, 34), M = [[27, 24.6, 3.2], [30.2, 28.6, 2.8]]; pan.bola(16, 29, 13.8, 4.9, R.pan, { trama: .2, sube: .1 }); for (const a of [7, 13, 19]) for (let q = 0; q < 4; q++) pan.p(a + q, 28 - q, R.hueso[3]).p(a + q + 1, 28 - q, R.hueso[2]).p(a + q + 1, 29 - q, R.pan[1]);
  for (let b = 20; b < 34; b++) for (let a = 20; a < 34; a++) { if (!pan.lee(a, b)) continue; const d = Math.min(...M.map(([u, v, r]) => Math.hypot(a + .5 - u, b + .5 - v) - r)); if (d < 0) pan.p(a, b, 0); else if (d < 1) pan.p(a, b, R.hueso[4]); else if (d < 2) pan.p(a, b, R.hueso[2]); }
  pan.orilla(); f.pega(pan, 0, 0); return f;
}
/** La luz del horno en la noche: anillos tibios sobre verde oscuro. */
function fondo(n) { const f = new Lienzo(n, n), M = ['#141d1c', '#1d2b27', '#2c3a2c', '#4a4a2e', '#75602f', '#a67a34'].map(c => hex(c)); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const d = Math.hypot(x + .5 - n * .5, (y + .5 - n * .62) * 1.05) / n; f.p(x, y, M[Math.max(0, Math.min(5, Math.floor((.68 - d) * 11)))]); } return f; }
/** El icono en `n` cuadritos por lado. `mancha`: redondea las esquinas. */
function icono(n, { lleno = true, redondo = 0 } = {}) {
  const f = lleno ? fondo(n) : new Lienzo(n, n), x = Math.round((n - 32) / 2), y = Math.round((n - 34) / 2); f.pega(panadero(), x, y);
  if (lleno) for (const [a, b, t] of [[29, 22, 3], [32, 25, 4], [30, 19, 4], [33, 29, 3]]) if (x + a < n && y + b < n) f.p(x + a, y + b, R.pan[t]).p(x + a - 1, y + b, R.pan[4]);
  if (redondo) for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) { const u = Math.max(redondo - a - .5, a + .5 - n + redondo, 0), v = Math.max(redondo - b - .5, b + .5 - n + redondo, 0); if (Math.hypot(u, v) > redondo) f.d[b * n + a] = 0; }
  return f;
}
// ---- PNG, sin navegador
const TABLA = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = b => { let c = ~0; for (const v of b) c = TABLA[(c ^ v) & 255] ^ (c >>> 8); return ~c >>> 0; };
const trozo = (q, d) => { const o = Buffer.alloc(d.length + 12); o.writeUInt32BE(d.length, 0); o.write(q, 4); d.copy(o, 8); o.writeUInt32BE(crc(o.subarray(4, d.length + 8)), d.length + 8); return o; };
function png(f, w, h = Math.round(w * f.h / f.w)) {
  const a = Buffer.alloc(h * (w * 4 + 1)); for (let y = 0, i = 0; y < h; y++) { i++; const Y = Math.floor((y + .5) * f.h / h); for (let x = 0; x < w; x++, i += 4) a.writeUInt32LE(f.d[Y * f.w + Math.floor((x + .5) * f.w / w)], i); }
  const c = Buffer.alloc(13); c.writeUInt32BE(w, 0); c.writeUInt32BE(h, 4); c.set([8, 6, 0, 0, 0], 8); return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), trozo('IHDR', c), trozo('IDAT', deflateSync(a, { level: 9 })), trozo('IEND', Buffer.alloc(0))]);
}
for (const d of [PUBLICO, MEDIA, join(RES, 'mipmap-xxxhdpi'), join(RES, 'drawable-xxxhdpi')]) mkdirSync(d, { recursive: true });
const suelto = icono(38, { redondo: 8 });
for (const [archivo, lado, dibujo] of [
  [join(PUBLICO, `icono-${V}-192.png`), 192, suelto], [join(PUBLICO, `icono-${V}-512.png`), 512, suelto], [join(PUBLICO, `icono-${V}-completo-512.png`), 512, icono(48)], [join(PUBLICO, `icono-${V}-iphone.png`), 180, icono(38)], [join(MEDIA, `icono-${V}.png`), 288, suelto],
  [join(RES, 'mipmap-xxxhdpi/icono.png'), 192, suelto], [join(RES, 'drawable-xxxhdpi/icono_frente.png'), 432, icono(56, { lleno: false })], [join(RES, 'drawable-xxxhdpi/icono_fondo.png'), 432, fondo(56)], [join(RES, 'drawable-xxxhdpi/portada.png'), 640, suelto],
]) writeFileSync(archivo, png(dibujo, lado));

// Para la página del juego: las cosas en una sola hoja, de 24 en 24 y en este orden, y el nombre.
const COSAS = ['cosa:pan', 'cosa:pan_platano', 'cosa:pan_bayas', 'cosa:empanada', 'cosa:trigo', 'cosa:madera', 'cosa:platano', 'cosa:baya', 'cosa:pescado', 'signo:sol', 'signo:luna', 'signo:hoja', 'cosa:cobre', 'cosa:hierro', 'cosa:piedra', 'cosa:fibra'], hoja = new Lienzo(24 * COSAS.length, 24); COSAS.forEach((q, n) => hoja.pega(dibujoDe(q), n * 24 + 2, 2)); writeFileSync(join(MEDIA, `cosas-${V}.png`), png(hoja, hoja.w)); const nombre = logo('MIGAJAS', 4); writeFileSync(join(MEDIA, `nombre-${V}.png`), png(nombre, nombre.w)); console.log('nombre', nombre.w, nombre.h);

// La imagen del enlace: el campamento de noche, con la casa, el horno y la fogata. El nombre va al centro porque algunas apps la recortan en cuadrado.
const W = 300, H = 158, escena = new Lienzo(W, H), suelo = new Uint8Array(N * N).fill(S.pasto); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (y > 3 && Math.hypot(x - 8.6, (y - 5.6) * 1.5) < 2.3) suelo[y * N + x] = S.tierra; else if (x > 10 && y < 3) suelo[y * N + x] = S.bosque;
for (const [cx, cy] of [[0, 0], [1, 0]]) { const o = pintaSuelo('naufragio', suelo, cx, cy).next().value; for (let y = 0; y < H; y++) for (let x = 0; x < LADO; x++) if (x + cx * LADO < W) escena.d[y * W + x + cx * LADO] = o[y * LADO + x]; }
const pon = (f, x, y) => escena.pega(f, Math.round(x - f.ax), Math.round(y - f.ay)), casa = C.tejado(5, 4, 2, true); for (const [x, y, v] of [[196, 62, 0], [232, 54, 2], [268, 60, 1], [164, 46, 2], [292, 84, 0]]) pon(C.arbol(v, 'naufragio'), x, y);
for (let k = 0; k < 5; k++) pon(k === 2 ? C.puerta(false, 10) : C.pared(k ? k > 3 ? 8 : 10 : 2, [1, 0, 0, 3, 1][k]), 14 + k * 24 + 12, 118); escena.pega(casa.f, 14 - 5, 118 - 96 - C.ALTO - casa.sube + 1);
pon(C.horno(1), 168, 104); pon(C.cofre(), 206, 100); pon(C.trigal(3), 258, 112); pon(C.trigal(3), 282, 112); pon(C.fogata(1), 196, 144); pon(G.persona(G.TRAJE.panadero(0, 1, 0), 1, -1), 168, 146); pon(G.chango(3, -1, true), 228, 148); pon(C.barril(), 142, 120); pon(C.arbusto(true, 'naufragio'), 20, 150); pon(C.hierba(1, 'naufragio'), 60, 146); pon(C.hierba(2, 'naufragio'), 268, 150); pon(C.piedrita(), 100, 148); pon(C.roca(0, 'naufragio'), 292, 152);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const q = Math.max(0, 1 - Math.hypot(x - 196, (y - 134) * 1.15) / 120), v = Math.ceil(Math.min(1, q * 1.5) * 12) / 12, c = escena.d[y * W + x], t = [92 + 190 * v, 102 + 140 * v, 132 + 60 * v], k = [0, 8, 16].map((s, i) => Math.min(255, Math.round(((c >>> s) & 255) * Math.min(1.08, t[i] / 255)))); escena.d[y * W + x] = (255 << 24 | k[2] << 16 | k[1] << 8 | k[0]) >>> 0; }
const uri = (f, w) => `data:image/png;base64,${png(f, w).toString('base64')}`, requiere = createRequire(import.meta.url), { chromium } = requiere('playwright'), { readFileSync } = await import('node:fs');
const letra = `data:font/woff2;base64,${readFileSync(join(dirname(requiere.resolve('@fontsource/jersey-15/package.json')), 'files/jersey-15-latin-400-normal.woff2')).toString('base64')}`, marca = logo('MIGAJAS', 4);
const navegador = await chromium.launch(), p = await navegador.newPage({ viewport: { width: 1200, height: 630 } });
await p.setContent(`<!doctype html><style>@font-face{font-family:J;src:url(${letra})}*{margin:0}body{width:1200px;height:630px;background:#120c09;position:relative;overflow:hidden;font-family:J}img{image-rendering:pixelated;position:absolute}.f{inset:0;width:1200px;height:632px}.v{position:absolute;inset:0;background:linear-gradient(#120c09e6 0,#120c09c0 30%,#120c0900 52%)}.l{left:50%;top:26px;transform:translateX(-50%)}p{position:absolute;top:196px;width:100%;text-align:center;font-size:50px;color:#f1e0bd;text-shadow:0 4px #1c0f0a}</style><img class="f" src="${uri(escena, 1200)}"><div class="v"></div><img class="l" src="${uri(marca, marca.w * 4)}"><p>Hornea, construye y sobrevive</p>`);
await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(150); await p.screenshot({ path: join(PUBLICO, `enlace-${V}.jpg`), type: 'jpeg', quality: 90 }); await navegador.close();
