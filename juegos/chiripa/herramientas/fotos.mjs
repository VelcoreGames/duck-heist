// Saca las fotos de Chiripa para su página en velcoregames.com: el menú y cinco juegos a media partida, en un celular.
// Uso: NODE_PATH=$(npm root -g) node juegos/chiripa/herramientas/fotos.mjs (antes: compilar el juego). Si cambian, sube V aquí y en sitio/paginas/chiripa.html.
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { levantar } from '../pruebas/servidor.mjs';

const V = 'v5', { chromium, devices } = createRequire(import.meta.url)('playwright'), MEDIA = fileURLToPath(new URL('../../../sitio/media/chiripa', import.meta.url));
const s = await levantar(), b = await chromium.launch(); s.sinTabla = true; mkdirSync(MEDIA, { recursive: true });
const guarda = async (p, n) => { const png = `${MEDIA}/${n}.png`; await p.screenshot({ path: png }); execFileSync('convert', [png, '-resize', '520x', '-quality', '84', `${MEDIA}/foto-${n}-${V}.webp`]); rmSync(png); };
/** `clics`: cuántas jugadas se hacen al azar antes de la foto. */
for (const [id, op, clics] of [['menu'], ['ajedrez', { nivel: 'normal' }, 60], ['solitario', { nivel: 'facil' }, 0], ['poker', { nivel: 'normal', gente: '4' }, 0], ['sudoku', { nivel: 'normal' }, 0], ['reto']]) {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, userAgent: devices['Pixel 7'].userAgent, serviceWorkers: 'block' }), p = await c.newPage();
  await p.addInitScript(([id, op]) => { localStorage.setItem('vg_ahora_no_chiripa', Date.now()); if (id === 'reto') { const d = k => { const x = new Date(Date.now() - k * 864e5); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; }; localStorage.ch_retos = JSON.stringify({ [d(0)]: [74, null, null], [d(1)]: [60, 210, 380], [d(2)]: [88, 190, null], [d(3)]: [51, null, null], [d(4)]: [90, 240, 410] }); } if (op) localStorage.ch_opciones = JSON.stringify({ [id]: op }); let n = 20270101; Math.random = () => { n = (n * 1664525 + 1013904223) >>> 0; return n / 2 ** 32; }; }, [id, op]);
  await p.goto(id === 'menu' ? s.url : id === 'reto' ? `${s.url}?reto` : `${s.url}?juego=${id}`);
  if (id !== 'menu' && id !== 'reto') { await p.locator('.pie .boton').click(); await p.waitForTimeout(2800); }
  for (let n = 0; n < (clics ?? 0); n++) { await p.evaluate(() => { const e = [...document.querySelectorAll('main.solo button:not(:disabled)')].filter(x => !x.closest('.solo-arriba') && !/Pista|Deshacer/.test(x.textContent)); e[Math.floor(Math.random() * e.length)]?.click(); }); await p.waitForTimeout(90); }
  await p.waitForTimeout(1600); await guarda(p, id); await c.close();
}
await b.close(); await s.cerrar();
