// Las imágenes que salen al compartir un enlace por WhatsApp o Facebook (1200 × 630), hechas con las escenas de la página.
//   NODE_PATH=$(npm root -g) node tools/sitio_og.cjs
// Si cambian, súbeles el número aquí y en donde se piden (sitio/juegos.mjs, scripts/sitio.mjs y scripts/build-routes.mjs): las redes guardan la de antes.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const SITIO = path.resolve(__dirname, '../sitio'), TIPOS = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', webp: 'image/webp', png: 'image/png', svg: 'image/svg+xml', woff2: 'font/woff2' };
const BASE = `.og{position:fixed;inset:0;z-index:99;color:#fff3d8;font:400 34px/1.15 "Roboto",sans-serif}.og *{box-sizing:border-box}
  .og .papel{position:absolute;left:52px;top:64px;width:560px;padding:34px 34px 36px;background:#fffaf0;border:6px solid #3a1d1a;color:#3a1d1a;rotate:-1.2deg}
  .og .papel::before{content:"";position:absolute;left:50%;top:-22px;width:36px;height:36px;translate:-50% 0;background:url(/media/pixel/chinche-v4.png) 0 0/100% 100%;image-rendering:pixelated}
  .og img{image-rendering:pixelated}.og .logo-og{width:470px;display:block}.og .sub{font:400 44px/1 "Jersey 15";color:#c8324a;margin-top:12px}.og .dice{font-size:31px;margin-top:22px}
  .og .boton{display:inline-block;margin-top:26px;padding:10px 28px 16px;font:400 42px/1 "Jersey 15";background:#ffc23a;border:6px solid #3a1d1a;box-shadow:inset 0 -8px 0 #d98a1e}
  .og .url{position:absolute;left:52px;bottom:34px;font:400 34px/1 "Jersey 15";color:#fff3d8;background:#3a1d1a;padding:8px 16px 11px}`;
const papel = (dice, boton) => `<div class="papel"><img class="logo-og" src="/media/dh-logo-v4.png"><p class="sub">El Banco del Pan</p><p class="dice">${dice}</p><span class="boton">${boton}</span></div>`;
const IMAGENES = {
  'og-duck-heist-v4.jpg': { x: 330 * 4 + 90, css: '#c-salida{position:fixed;inset:0;z-index:98;width:2300px;height:100vh!important}', html: papel('Baja seis pisos a tiros de pan y sal corriendo con el Pan Dorado.', 'Juega en tu navegador') + '<p class="url">velcoregames.com/duck-heist</p>' },
  'og-duck-heist-movil-v1.jpg': { x: 330 * 5 + 160, css: '#c-salida{position:fixed;inset:0;z-index:98;width:1240px;height:100vh!important}.og .papel{width:480px;left:44px}.og .logo-og{width:400px}.og .cel{position:absolute;right:36px;top:158px;width:600px;padding:14px;border:6px solid #3a1d1a;outline:4px solid #6e3a24;border-radius:36px;background:#0e0714;rotate:1.5deg}.og .cel img{width:100%;border-radius:20px;image-rendering:auto;display:block}', html: papel('El mismo atraco completo, con palanca y botones.', 'Juégalo o instálalo') + '<div class="cel"><img src="/media/dh-movil-v2.webp"></div><p class="url">velcoregames.com/duck-heist-movil</p>' },
  // La pared del inicio con los primeros cuatro carteles. Vuelve a hacerla (con otro número) cuando cambien esos cuatro.
  'og-velcoregames-v11.jpg': { pagina: '/', css: '.barra .util,.barra .nav,.entrada,.cartel .jugar,.cartel:nth-child(n+5),main>:not(.pared){display:none!important}.barra{position:static!important}.barra .caja,.pared .caja{width:1104px!important}.arriba{display:block!important}.pared{padding-top:6px!important;min-height:560px}.pared h1{font-size:62px!important;white-space:nowrap}.pared .carteles{--cuantos:4!important;margin-top:16px!important;gap:22px!important;max-width:none!important}.cartel .pie{padding:14px 16px 18px!important}.cartel .pie small{font-size:18px!important}.cartel .pie b{font-size:25px!important}.cartel .arte{aspect-ratio:3/3.35!important}.cartel{border-radius:14px}' },
};
(async () => {
  const lugar = fs.mkdtempSync(path.join(require('os').tmpdir(), 'sitio-og-')); await (await import(path.join(__dirname, '../scripts/sitio.mjs'))).armaSitio(lugar, { entero: true });
  const s = http.createServer((q, r) => { let f = path.join(lugar, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TIPOS[f.split('.').pop()] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); }).listen(0, '127.0.0.1'); await new Promise(l => s.once('listening', l));
  const nav = await chromium.launch(), sale = process.argv[2] || path.join(SITIO, 'media');
  await Promise.all(Object.entries(IMAGENES).map(async ([n, i]) => {
    const p = await nav.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1, colorScheme: 'dark' }); await p.goto(`http://127.0.0.1:${s.address().port}${i.pagina || '/juegos/duck-heist/'}`, { waitUntil: 'load' });
    await p.evaluate(({ css, html }) => { const e = document.createElement('style'); e.textContent = css; document.head.append(e); if (html) { const d = document.createElement('div'); d.className = 'og'; d.innerHTML = html; document.body.append(d); } }, { css: (i.html ? BASE : '') + i.css, html: i.html }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(600);
    if (i.x) { await p.evaluate(x => { F.x = x; F.dolor = 0; }, i.x); await p.waitForTimeout(120); }
    const png = await p.screenshot({ type: 'png' }); execFileSync('python3', ['-c', 'import sys,io;from PIL import Image;Image.open(io.BytesIO(sys.stdin.buffer.read())).convert("RGB").save(sys.argv[1],quality=86,optimize=True,progressive=True)', path.join(sale, n)], { input: png }); console.log(n, (fs.statSync(path.join(sale, n)).size / 1024).toFixed(0) + ' KB'); await p.close();
  }));
  await nav.close(); s.close(); fs.rmSync(lugar, { recursive: true, force: true });
})();
