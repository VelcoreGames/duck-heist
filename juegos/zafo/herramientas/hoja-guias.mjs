// Hoja con las escenas de las explicaciones, para revisarlas de un vistazo.
// Uso: node juegos/zafo/herramientas/hoja-guias.mjs hoja.png [ancho] [alto] [juego,juego…]   (necesita Playwright)
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

const JUEGO = join(dirname(fileURLToPath(import.meta.url)), '..'), [salida, ancho = 350, alto = 330, cuales] = process.argv.slice(2);
const requiere = createRequire(import.meta.url), { chromium } = requiere('playwright');
const letra = (paquete, archivo) => `data:font/woff2;base64,${readFileSync(join(dirname(requiere.resolve(`@fontsource/${paquete}/package.json`)), 'files', archivo)).toString('base64')}`;
globalThis.window ??= { addEventListener() {}, matchMedia: () => ({ matches: false }) }; globalThis.localStorage ??= { getItem: () => null, setItem() {} }; globalThis.location ??= new URL('https://velcoregames.com/zafo/'); globalThis.document ??= { addEventListener() {} };
const vite = await createServer({ configFile: join(JUEGO, 'vite.config.ts'), server: { middlewareMode: true, ws: false }, appType: 'custom', logLevel: 'error' });
const { GUIAS } = await vite.ssrLoadModule('/src/pantallas/Guias.tsx'), { MODOS } = await vite.ssrLoadModule('/src/textos.ts');
const juegos = cuales ? cuales.split(',') : MODOS.map(m => m.id);
const navegador = await chromium.launch(), p = await navegador.newPage({ viewport: { width: 12 + 3 * (Number(ancho) + 12), height: 900 } });
await p.setContent(`<!doctype html><style>
@font-face { font-family: 'Lilita One'; src: url(${letra('lilita-one', 'lilita-one-latin-400-normal.woff2')}); }
@font-face { font-family: Figtree; font-weight: 500 900; src: url(${letra('figtree', 'figtree-latin-800-normal.woff2')}); }
${readFileSync(join(JUEGO, 'src/estilos.css'), 'utf8').replaceAll('url(/', `url(file://${JUEGO}/publico/`)}
*, ::before, ::after { animation-duration: 1ms !important; animation-delay: 0s !important; animation-iteration-count: 1 !important; }
html, body { height: auto; } .todas { display: grid; grid-template-columns: repeat(3, ${ancho}px); gap: 12px; padding: 12px; width: max-content; } .guia-escena { height: ${alto}px; min-height: 0 !important; } .todas p { font-size: 14px; }</style>
<div class="todas">${juegos.flatMap(j => GUIAS[j].map(x => `<div class="f-${MODOS.find(m => m.id === j).color}"><div class="guia-escena"><div class="g">${renderToStaticMarkup(x.e)}</div></div><p><b>${j}: ${x.t}</b><br>${x.d}</p></div>`)).join('')}</div>`);
await p.evaluate(() => document.fonts.ready);
await p.waitForTimeout(300);
// Lo que se sale de su escena, por los lados o por arriba.
console.log((await p.evaluate(() => [...document.querySelectorAll('.guia-escena')].flatMap(e => {
  const r = e.getBoundingClientRect(), malos = [...e.querySelectorAll('.g *')].filter(x => { const q = x.getBoundingClientRect(); return q.width && (q.left < r.left - 1 || q.right > r.right + 1 || q.top < r.top - 1 || q.bottom > r.bottom + 1) && !x.closest('.g-lanza, .g-cartas svg, .carta svg'); });
  return malos.length ? [`${e.nextElementSibling.querySelector('b').textContent} → ${[...new Set(malos.map(m => m.className?.baseVal ?? m.className ?? m.tagName))].slice(0, 3).join(', ')}`] : [];
}))).join('\n') || 'todo cabe');
await p.locator('.todas').screenshot({ path: salida });
await navegador.close(); await vite.close();
