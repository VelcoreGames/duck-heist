// Dibuja las cartas sueltas (con fondo transparente) que salen en la portada de Velcore Games.
// Uso: node juegos/me-debes-una/herramientas/cartas-portada.mjs   (necesita Playwright y ImageMagick)
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

const AQUI = dirname(fileURLToPath(import.meta.url)), JUEGO = join(AQUI, '..'), MEDIA = join(JUEGO, '../../sitio/media');
const requiere = createRequire(import.meta.url);
const { chromium } = requiere('playwright');
const vite = await createServer({ configFile: join(JUEGO, 'vite.config.ts'), server: { middlewareMode: true, ws: false }, appType: 'custom', logLevel: 'error' });
const { Carta } = await vite.ssrLoadModule('/src/piezas/Carta.tsx');
const letra = (paquete, archivo) => `data:font/woff2;base64,${readFileSync(join(dirname(requiere.resolve(`@fontsource/${paquete}/package.json`)), 'files', archivo)).toString('base64')}`;
const tmp = mkdtempSync(join(tmpdir(), 'mdu-portada-'));

const navegador = await chromium.launch();
const p = await navegador.newPage({ viewport: { width: 400, height: 500 }, deviceScaleFactor: 2 });
for (const num of [29, 73, 1, 81, 139]) {
  await p.setContent(`<!doctype html><style>
@font-face { font-family: 'Lilita One'; src: url(${letra('lilita-one', 'lilita-one-latin-400-normal.woff2')}); }
@font-face { font-family: Figtree; font-weight: 700; src: url(${letra('figtree', 'figtree-latin-700-normal.woff2')}); }
${readFileSync(join(JUEGO, 'src/estilos.css'), 'utf8')}
html, body { background: none !important; } .pieza { width: 180px; margin: 20px; }
</style><body><div class="pieza">${renderToStaticMarkup(createElement(Carta, { num, mini: true }))}</div></body>`);
  await p.evaluate(() => document.fonts.ready);
  const png = join(tmp, `${num}.png`);
  await p.locator('.carta').first().screenshot({ path: png, omitBackground: true });
  execFileSync('convert', [png, '-define', 'webp:alpha-quality=100', '-quality', '88', join(MEDIA, `mdu-carta-${num}.webp`)]);
}
await navegador.close(); await vite.close(); rmSync(tmp, { recursive: true, force: true });
