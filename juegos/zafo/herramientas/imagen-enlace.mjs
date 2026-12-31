// Dibuja la imagen que sale al compartir el enlace: el logo y, a los lados, cartas del juego.
// Uso: node juegos/zafo/herramientas/imagen-enlace.mjs   (necesita Playwright)
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';
import { logo } from './logo.mjs';

const AQUI = dirname(fileURLToPath(import.meta.url)), JUEGO = join(AQUI, '..');
const requiere = createRequire(import.meta.url);
const { chromium } = requiere('playwright');
const vite = await createServer({ configFile: join(JUEGO, 'vite.config.ts'), server: { middlewareMode: true, ws: false }, appType: 'custom', logLevel: 'error' });
const { Carta } = await vite.ssrLoadModule('/src/piezas/Carta.tsx');
const letra = (paquete, archivo) => `data:font/woff2;base64,${readFileSync(join(dirname(requiere.resolve(`@fontsource/${paquete}/package.json`)), 'files', archivo)).toString('base64')}`;

// El centro (630 de ancho) se entiende solo: algunas apps recortan la imagen en cuadrado. A los lados, cartas del juego.
const LADOS = [[29, -14, 26, 262], [73, -6, 146, 48], [211, 14, 988, 262], [107, 6, 868, 48]];
const html = `<!doctype html><style>
@font-face { font-family: 'Lilita One'; src: url(${letra('lilita-one', 'lilita-one-latin-400-normal.woff2')}); }
@font-face { font-family: Figtree; font-weight: 700; src: url(${letra('figtree', 'figtree-latin-700-normal.woff2')}); }
${readFileSync(join(JUEGO, 'src/estilos.css'), 'utf8')}
body { width: 1200px; height: 630px; overflow: hidden; position: relative; }
.pieza { position: absolute; width: 186px; }
svg.marca { position: absolute; left: 50%; top: 50%; width: 440px; transform: translate(-50%, -50%); }
</style><body>${LADOS.map(([n, giro, x, y]) => `<div class="pieza" style="left:${x}px;top:${y}px;transform:rotate(${giro}deg)">${renderToStaticMarkup(createElement(Carta, { num: n, mini: true }))}</div>`).join('')}${logo('cuadro', { extra: ' class="marca"' })}</body>`;

const navegador = await chromium.launch();
const p = await navegador.newPage({ viewport: { width: 1200, height: 630 } });
await p.setContent(html);
await p.evaluate(() => document.fonts.ready);
await p.screenshot({ path: join(JUEGO, 'publico/enlace-v3.jpg'), type: 'jpeg', quality: 90 });
await navegador.close();
await vite.close();
