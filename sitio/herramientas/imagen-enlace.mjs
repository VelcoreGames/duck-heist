// La imagen que sale al compartir velcoregames.com (WhatsApp, redes): la partida de cada juego, en tiras.
// Uso: node sitio/herramientas/imagen-enlace.mjs <salida.jpg>. Si cambia, súbela con otro número y actualízala en scripts/sitio.mjs.
import { createRequire } from 'node:module';
import { readFileSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { ESCENAS } from '../escenas.mjs';
import { JUEGOS } from '../juegos.mjs';

const MEDIA = fileURLToPath(new URL('../media/', import.meta.url)), { chromium } = createRequire(import.meta.url)('playwright');
const en64 = f => `data:image/${f.endsWith('.svg') ? 'svg+xml' : f.split('.').pop()};base64,${readFileSync(MEDIA + f).toString('base64')}`, letra = f => `data:font/woff2;base64,${readFileSync(MEDIA + 'fuentes/' + f).toString('base64')}`;
const tira = (j, i) => { const e = ESCENAS[j.id], foto = e.video ? `inicio/${e.video}.webp` : `${e.celes[1]}.webp`; return `<div class="t" style="--f:${e.fondo};--i:${i}"><div class="d"><img class="${e.video ? 'v' : 'c'}" src="${en64(foto)}"></div></div>`; };
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 });
await p.setContent(`<style>@font-face{font-family:T;src:url(${letra('sora-latin-800-normal.woff2')})}
*{box-sizing:border-box}body{margin:0;width:1200px;height:630px;background:#17122e;overflow:hidden;position:relative;color:#fff;font-family:T}
.t{position:absolute;top:0;bottom:0;left:calc(var(--i)*240px - 40px);width:322px;clip-path:polygon(25% 0,100% 0,75% 100%,0 100%);background:var(--f)}
.d{position:absolute;inset:0 0 0 0}.v{height:100%;width:100%;object-fit:cover}.c{position:absolute;left:50%;top:-4px;width:322px;translate:-50% 0}
.s{position:absolute;inset:0;background:linear-gradient(to top,#17122e 27%,#17122ee6 38%,transparent 62%)}
h1{position:absolute;left:54px;right:54px;bottom:52px;margin:0;white-space:nowrap;font:800 74px/1 T;letter-spacing:-.05em}img.l{position:absolute;left:58px;bottom:148px;height:72px;filter:brightness(0) invert(1)}</style>
${JUEGOS.map(tira).join('')}<div class="s"></div><img class="l" src="${en64('velcore-logo.svg')}"><h1>Haz clic y ya estás jugando.</h1>`);
await p.evaluate(() => document.fonts.ready); const png = `${process.argv[2]}.png`; await p.screenshot({ path: png }); await b.close();
execFileSync('convert', [png, '-resize', '1200x630', '-quality', '86', process.argv[2]]); rmSync(png);
