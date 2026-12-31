// Hoja con las cartas del juego, para revisar los dibujos de un vistazo.
// Uso: node juegos/me-debes-una/herramientas/hoja-cartas.mjs hoja.png [desde] [hasta] [mini]   (necesita Playwright)
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

const JUEGO = join(dirname(fileURLToPath(import.meta.url)), '..'), [salida, desde = 1, hasta = 340, mini] = process.argv.slice(2);
const requiere = createRequire(import.meta.url), { chromium } = requiere('playwright');
const letra = (paquete, archivo) => `data:font/woff2;base64,${readFileSync(join(dirname(requiere.resolve(`@fontsource/${paquete}/package.json`)), 'files', archivo)).toString('base64')}`;
const vite = await createServer({ configFile: join(JUEGO, 'vite.config.ts'), server: { middlewareMode: true, ws: false }, appType: 'custom', logLevel: 'error' });
const { Carta } = await vite.ssrLoadModule('/src/piezas/Carta.tsx'), { CARTAS } = await vite.ssrLoadModule('/src/cartas.ts');
const cartas = Object.keys(CARTAS).map(Number).filter(n => n >= desde && n <= hasta);
const navegador = await chromium.launch(), p = await navegador.newPage({ viewport: { width: 1600, height: 900 } });
await p.setContent(`<!doctype html><style>
@font-face { font-family: 'Lilita One'; src: url(${letra('lilita-one', 'lilita-one-latin-400-normal.woff2')}); }
@font-face { font-family: Figtree; font-weight: 700; src: url(${letra('figtree', 'figtree-latin-700-normal.woff2')}); }
${readFileSync(join(JUEGO, 'src/estilos.css'), 'utf8')}
html, body { height: auto; max-width: none; overflow: visible; background: #222 !important; } .todas { display: grid; grid-template-columns: repeat(auto-fill, ${mini ? 110 : 190}px); gap: 10px; padding: 10px; }</style>
<div class="todas">${cartas.map(num => renderToStaticMarkup(createElement(Carta, { num, mini: !!mini }))).join('')}</div>`);
await p.evaluate(() => document.fonts.ready);
await p.locator('.todas').screenshot({ path: salida });
await navegador.close(); await vite.close();
