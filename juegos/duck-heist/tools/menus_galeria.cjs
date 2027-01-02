// Fotografía todas las pantallas del menú, una por una, en PC y en celular.
//   npx vite --port 5199
//   NODE_PATH=$(npm root -g) node tools/menus_galeria.cjs <carpeta> [pc|cel] [parte del nombre, o varias separadas por |]
const { chromium } = require('playwright'), fs = require('fs');
const [, , CARPETA = '.', CUAL = '', SOLO = ''] = process.argv, X = Number(process.env.X || 1), URL_ = process.env.URL_ || 'http://127.0.0.1:5199';
const TAM = { pc: [1280, 720, false], cel: [844, 390, true], ...(process.env.TAM ? { [CUAL]: [...process.env.TAM.split('x').map(Number), CUAL === 'cel'] } : {}) };
(async () => {
  fs.mkdirSync(CARPETA, { recursive: true }); const b = await chromium.launch(), t0 = Date.now(); let n = 0;
  // Dos pestañas por tamaño: cada una fotografía la mitad.
  await Promise.all(Object.entries(TAM).filter(([k]) => !CUAL || k === CUAL).flatMap(([k, [w, h, movil]]) => [0, 1].map(async mitad => {
    const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: movil, isMobile: movil, deviceScaleFactor: X }), p = await c.newPage();
    p.on('pageerror', e => console.log(k, 'error:', e.message.slice(0, 200)));
    await p.route('**/src/game/selftest.ts*', r => r.fulfill({ contentType: 'text/javascript', body: 'export const runSelfChecks=()=>({passed:0,failures:[],manifest:{count:0,entries:[]}});' }));
    await p.addInitScript(() => (localStorage.setItem('vg_guest_duck-heist', '1'), localStorage.setItem('vg_ahora_no_duck-heist', String(Date.now()))));
    await p.goto(URL_ + (movil ? '/duck-heist-movil' : '/duck-heist') + '?auditoria=1'); await p.waitForSelector('.mn-guarida', { timeout: 40000 });
    const nombres = await p.evaluate(async ([w, h, movil]) => { const g = window.__g = await (await import('/src/menus/revision.tsx')).galeria({ w, h }, movil); return g.nombres; }, [w, h, movil]);
    for (const [i, nombre] of nombres.entries()) if (i % 2 === mitad && SOLO.split('|').some(s => nombre.includes(s))) {
      await p.evaluate(x => window.__g.ve(x), nombre); await p.mouse.move(w - 1, 1); await p.waitForTimeout(nombre.includes('ticket') ? 1500 : 700);
      await p.screenshot({ path: `${CARPETA}/${k}-${String(i).padStart(2, '0')}-${nombre.normalize('NFD').replace(/[^a-z0-9 ]/gi, '').replace(/ +/g, '-')}.png` }); n++;
    }
  })));
  await b.close(); console.log(`${n} fotos en ${((Date.now() - t0) / 1000).toFixed(0)} s`);
})();
