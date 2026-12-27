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

const navegador = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, args: ['--no-sandbox'] } : {});
const p = await navegador.newPage({ viewport: { width: 420, height: 560 }, deviceScaleFactor: 2 });
// Chicas (sin texto) para el abanico y completas para "Saca una carta".
const CHICAS = [29, 73, 1, 81, 139], COMPLETAS = [1, 4, 21, 30, 46, 58, 71, 107, 119, 139, 146, 211, 224, 290];
for (const [num, mini] of [...CHICAS.map(n => [n, true]), ...COMPLETAS.map(n => [n, false])]) {
  await p.setContent(`<!doctype html><style>
@font-face { font-family: 'Lilita One'; src: url(${letra('lilita-one', 'lilita-one-latin-400-normal.woff2')}); }
@font-face { font-family: Figtree; font-weight: 700; src: url(${letra('figtree', 'figtree-latin-700-normal.woff2')}); }
${readFileSync(join(JUEGO, 'src/estilos.css'), 'utf8')}
html, body { background: none !important; } .pieza { width: ${mini ? 180 : 260}px; margin: 20px; }
</style><body><div class="pieza">${renderToStaticMarkup(createElement(Carta, { num, mini }))}</div></body>`);
  await p.evaluate(() => document.fonts.ready);
  const png = join(tmp, `${num}.png`);
  await p.locator('.carta').first().screenshot({ path: png, omitBackground: true });
  execFileSync('convert', [png, '-define', 'webp:alpha-quality=100', '-quality', '88', join(MEDIA, `mdu-carta-${mini ? '' : 'completa-'}${num}.webp`)]);
}
await navegador.close(); await vite.close(); rmSync(tmp, { recursive: true, force: true });
