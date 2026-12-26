// Dibuja la imagen que sale al compartir el enlace, con las cartas del juego.
// Uso: node juegos/me-debes-una/herramientas/imagen-enlace.mjs   (necesita Playwright)
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

const AQUI = dirname(fileURLToPath(import.meta.url)), JUEGO = join(AQUI, '..');
const requiere = createRequire(import.meta.url);
const { chromium } = requiere('playwright');
const vite = await createServer({ configFile: join(JUEGO, 'vite.config.ts'), server: { middlewareMode: true, ws: false }, appType: 'custom', logLevel: 'error' });
const { Carta } = await vite.ssrLoadModule('/src/piezas/Carta.tsx');
const letra = (paquete, archivo) => `data:font/woff2;base64,${readFileSync(join(dirname(requiere.resolve(`@fontsource/${paquete}/package.json`)), 'files', archivo)).toString('base64')}`;

// El centro (630 de ancho) se entiende solo: algunas apps recortan la imagen en cuadrado.
const ABANICO = [[29, -26, -400, 92], [73, -13, -205, 26], [81, 13, 205, 26], [139, 26, 400, 92], [1, 0, 0, 0]];
const html = `<!doctype html><style>
@font-face { font-family: 'Lilita One'; src: url(${letra('lilita-one', 'lilita-one-latin-400-normal.woff2')}); }
@font-face { font-family: Figtree; font-weight: 700; src: url(${letra('figtree', 'figtree-latin-700-normal.woff2')}); }
${readFileSync(join(JUEGO, 'src/estilos.css'), 'utf8')}
body { width: 1200px; height: 630px; overflow: hidden; position: relative; }
.pieza { position: absolute; left: 474px; top: 34px; width: 252px; }
h1 { position: absolute; inset: auto 0 52px; text-align: center; font-size: 102px; line-height: 1; }
</style><body>${ABANICO.map(([n, giro, x, y]) => `<div class="pieza" style="transform:translate(${x}px,${y}px) rotate(${giro}deg)">${renderToStaticMarkup(createElement(Carta, { num: n, mini: true }))}</div>`).join('')}<h1>Me Debes Una</h1></body>`;

const navegador = await chromium.launch();
const p = await navegador.newPage({ viewport: { width: 1200, height: 630 } });
await p.setContent(html);
await p.evaluate(() => document.fonts.ready);
await p.screenshot({ path: join(JUEGO, 'publico/enlace-v1.jpg'), type: 'jpeg', quality: 90 });
await navegador.close();
await vite.close();
