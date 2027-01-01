/* Abre el juego compilado. Con ENLACE=https://velcoregames.com/forjalma/ prueba lo publicado. */
const { chromium } = require('playwright'); const path = require('path');
const VP = { pc: { viewport: { width: 1280, height: 760 } }, movil: { viewport: { width: 667, height: 375 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }, apaisado: { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true } };
exports.open = async (kind = 'pc', o = {}) => { const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }), c = await b.newContext({ ...VP[kind], ...o }), p = await c.newPage(), err = []; p.on('pageerror', e => err.push(e.stack || e.message)); p.on('console', m => { if (m.type() === 'error') err.push(m.text()); }); await p.goto((process.env.ENLACE || 'file://' + path.join(__dirname, '../../../dist/forjalma/index.html')) + '#prueba'); await p.waitForFunction(() => window.AF && AF.top); return { b, c, p, err }; };
exports.shot = (p, n) => p.screenshot({ path: path.join(__dirname, 'fotos', n + '.png') });
/* Ayudas para jugar solo: pulsa teclas y avanza diálogos */
exports.key = async (p, k, n = 1, ms = 60) => { for (let i = 0; i < n; i++) { await p.keyboard.press(k); await p.waitForTimeout(ms); } };
exports.kind = p => p.evaluate(() => AF.top?.constructor.name);
exports.untilScene = async (p, name, key = 'z', max = 200) => { for (let i = 0; i < max; i++) { if (await exports.kind(p) === name) return true; if (key) await p.keyboard.press(key); await p.waitForTimeout(50); } throw Error('No llegó a ' + name + ', está en ' + await exports.kind(p)); };
