// Saca los iconos de la página y de la app de Android, y la imagen que sale al compartir el enlace, a partir de la marca (src/dibujos/marca.ts).
// Uso: node juegos/chiripa/herramientas/iconos.mjs (necesita Playwright). Si cambia el dibujo, sube V aquí, en index.html y en vite.config.ts: los celulares guardan el anterior.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { AMARILLO, MARCA } from '../src/dibujos/marca.ts';
import { DIBUJO } from '../src/dibujos/juegos.ts';
import { trazo } from '../src/dibujos/trazo.ts';

const V = 'v2', requiere = createRequire(import.meta.url), { chromium } = requiere('playwright');
const AQUI = dirname(fileURLToPath(import.meta.url)), PUBLICO = join(AQUI, '../publico'), RES = join(AQUI, '../android/app/src/main/res'), MEDIA = join(AQUI, '../../../sitio/media/chiripa');
const JUEGO = JSON.parse(readFileSync(join(AQUI, '../juego.json'), 'utf8'));
const MURO = '#eef1ec';
/** `aire`: cuánto espacio queda alrededor de los signos. Con esquinas redondas para la página; completo para que el celular le dé su forma. */
const icono = ({ aire = 12.5, redondo = 0, fondo = AMARILLO } = {}) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-aire} ${-aire} ${100 + aire * 2} ${100 + aire * 2}">${fondo ? `<rect x="${-aire}" y="${-aire}" width="${100 + aire * 2}" height="${100 + aire * 2}" rx="${redondo}" fill="${fondo}"/>` : ''}${MARCA}</svg>`;
const suelto = icono({ redondo: 27 }), cuadrado = icono(), completo = icono({ aire: 18 }), frente = icono({ aire: 32, fondo: '' }), portada = suelto;
for (const d of [PUBLICO, MEDIA, join(RES, 'mipmap-xxxhdpi'), join(RES, 'drawable-xxxhdpi')]) mkdirSync(d, { recursive: true });
writeFileSync(join(PUBLICO, `icono-${V}.svg`), suelto + '\n'); writeFileSync(join(MEDIA, `icono-${V}.svg`), suelto + '\n');

const navegador = await chromium.launch(), p = await navegador.newPage();
for (const [archivo, lado, dibujo] of [
  [join(PUBLICO, `icono-${V}-192.png`), 192, suelto], [join(PUBLICO, `icono-${V}-512.png`), 512, suelto], [join(PUBLICO, `icono-${V}-completo-512.png`), 512, completo], [join(PUBLICO, `icono-${V}-iphone.png`), 180, cuadrado],
  [join(RES, 'mipmap-xxxhdpi/icono.png'), 192, suelto], [join(RES, 'drawable-xxxhdpi/icono_frente.png'), 432, frente], [join(RES, 'drawable-xxxhdpi/portada.png'), 640, portada],
]) {
  await p.setViewportSize({ width: lado, height: lado });
  await p.setContent(`<style>*{margin:0}svg{display:block;width:100vw;height:100vh}</style>${dibujo}`);
  await p.screenshot({ path: archivo, omitBackground: true });
}

// La imagen del enlace: el nombre en el centro (algunas apps la recortan en cuadrado) y el piso a los lados.
const TONO = { h: 'hondo', n: 'oscuro', c: 'claro', f: 'fondo' };
const capas = d => d.map(c => { if (typeof c !== 'string') return `<g transform="translate(${c.x} ${c.y}) rotate(${c.g}) scale(${c.e})">${capas(c.n)}</g>`; const t = trazo(c), v = `var(--${TONO[t.tono]})`; return `<path d="${t.d}" ${t.grosor ? `fill="none" stroke="${v}" stroke-width="${t.grosor}" stroke-linecap="round" stroke-linejoin="round"` : `fill="${v}"`}/>`; }).join('');
const css = readFileSync(join(AQUI, '../src/casa.css'), 'utf8').match(/^\.g-.*$/gm).join('\n');
const letra = `data:font/woff2;base64,${readFileSync(join(dirname(requiere.resolve('@fontsource-variable/bricolage-grotesque/package.json')), 'files/bricolage-grotesque-latin-wdth-normal.woff2')).toString('base64')}`;
const LADO = [['ajedrez', 'tableros'], ['solitario', 'solitarios'], ['poker', 'cartas'], ['sudoku', 'pensar'], ['secreta', 'palabras'], ['bloques', 'mana'], ['domino', 'tableros'], ['brisca', 'cartas'], ['mahjong', 'mana'], ['blanca', 'solitarios'], ['senku', 'pensar'], ['damas', 'tableros']];
const losa = ([j, g], i) => `<div class="losa g-${g} ${(Math.floor(i / 2) + i) % 2 ? 'p' : ''}"><svg viewBox="0 0 100 100">${capas(DIBUJO[j])}</svg></div>`;
await p.setViewportSize({ width: 1200, height: 630 });
await p.setContent(`<!doctype html><style>@font-face{font-family:T;src:url(${letra});font-weight:200 800;font-stretch:75% 100%}${css}*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;background:${MURO};color:#12302b;display:grid;grid-template-columns:284px 1fr 284px;overflow:hidden}.lado{display:grid;grid-template-columns:repeat(2,140px);grid-auto-rows:140px;gap:4px;margin-top:-35px;height:700px}.losa{background:var(--fondo);padding:26px}.losa.p{--fondo:var(--p-fondo);--hondo:var(--p-hondo);--claro:var(--p-claro);--oscuro:var(--p-oscuro)}.losa svg{width:100%;overflow:visible}.centro{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;text-align:center}.centro svg{width:190px}h1 b{font-weight:inherit;color:#b43c26}h1{font:800 semi-condensed 124px/.9 T;letter-spacing:-.02em}p{font:700 semi-condensed 42px/1.1 T;max-width:520px;text-wrap:balance}</style><body><div class="lado">${[...LADO.slice(0, 6), ...LADO.slice(6, 10)].map(losa).join('')}</div><div class="centro">${suelto}<h1>${JUEGO.nombre.replace("i", "<b>¡</b>").replace("i", "<b>!</b>")}</h1><p>${JUEGO.lema}</p></div><div class="lado">${[...LADO.slice(4), ...LADO.slice(0, 2)].map(losa).join('')}</div></body>`);
await p.evaluate(() => document.fonts.ready);
await p.screenshot({ path: join(PUBLICO, `enlace-${V}.jpg`), type: 'jpeg', quality: 90 });
await navegador.close();
