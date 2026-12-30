// Un equipo de 2 a 4 en navegadores de verdad: el primero abre en PC, el segundo es un celular, el tercero PC y el cuarto celular.
const { chromium, devices } = require('playwright'); const U = process.env.U || 'http://127.0.0.1:5199';
const NOMBRES = (process.env.NOMBRES || 'Ana,Beto,Caro,Dani').split(',');
const args = ['--disable-features=WebRtcHideLocalIpsWithMdns', '--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'];
const lanza = () => chromium.launch({ ...(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: '127.0.0.1,localhost' } } : {}), args });
const oye = (p, n, q) => { p.on('pageerror', e => q.push(`${n}: ${e.message} ${(e.stack || '').split('\n').slice(1, 4).join(' | ')}`)); p.on('console', m => m.type() === 'error' && q.push(`${n} consola: ${m.text().slice(0, 300)}`)); };
exports.espera = ms => new Promise(r => setTimeout(r, ms));
exports.otro = async (i, mal) => { const b = await lanza(), p = await (await b.newContext(i % 2 ? { ...devices['Pixel 7 landscape'] } : { viewport: { width: 1280, height: 720 } })).newPage(); oye(p, 'otro', mal); return [b, p]; };
exports.equipo = async (n, { extra = '', hd = false, chico = false, entran = true } = {}) => {
  const bs = await Promise.all(Array.from({ length: n }, lanza)), mal = [], ps = [];
  for (let i = 0; i < n; i++) { const cel = (i % 2 === 1) !== !!process.env.AL_REVES, v = chico ? { viewport: { width: +(process.env.ANCHO || 640), height: +(process.env.ALTO || 360) }, deviceScaleFactor: 1 } : cel ? { ...devices['Pixel 7 landscape'] } : { viewport: { width: 1280, height: 720 }, deviceScaleFactor: hd ? 2 : 1 }; if (chico && cel) Object.assign(v, { hasTouch: true, isMobile: true, userAgent: devices['Pixel 7 landscape'].userAgent }); const p = await (await bs[i].newContext(v)).newPage(); p.cel = cel; oye(p, 'j' + i, mal); ps.push(p); }
  await ps[0].addInitScript(q => localStorage.setItem('dh_juntos_nombre', q), NOMBRES[0]); for (let i = 1; i < n; i++) await ps[i].addInitScript(q => localStorage.setItem('dh_juntos_nombre', q), NOMBRES[i]);
  await ps[0].goto(`${U}/duck-heist?juntos${extra}`); await ps[0].getByRole('button', { name: 'Abrir una sala' }).click(); await ps[0].waitForSelector('.jt-clave'); const codigo = (await ps[0].textContent('.jt-clave')).trim();
  const entra = async i => { await ps[i].goto(`${U}/duck-heist?juntos=${codigo}${extra}`); await ps[i].locator('.vg-account-primary').click(); await ps[i].waitForSelector('.jt-sala', { timeout: 20000 }); };
  if (entran) for (let i = 1; i < n; i++) await entra(i);
  return { ps, bs, mal, codigo, entra, empieza: () => ps[0].locator('[data-id=empezar]').click(), cierra: () => Promise.all(bs.map(b => b.close())) };
};
exports.mira = p => p.evaluate(() => { const j = window.juntos, e = j.engine, q = j.partida, s = q.estado(), c = e.contents.get(e.currentKey), r = e.map.rooms.get(e.currentKey); return { fase: s.fase, estado: e.state, piso: e.map.floorIndex, fuga: !!e.fuga, k: e.currentKey, tipo: r?.type, n: q.n, limpia: r?.cleared, quietos: q.quietos, callado: s.callado, hp: e.player.hp, x: Math.round(e.player.x), y: Math.round(e.player.y), g: c?.enemies.map(g => [g.id, g.type, Math.round(g.x), Math.round(g.y), +g.hp.toFixed(1)]), balas: e.projectiles.length, gente: s.gente.map(g => `${g.lugar}${g.nombre}${g.presente ? '' : '-'}${g.aqui ? '' : '~'}${g.vida}`).join(' '), via: s.via, ms: s.ms, alerta: +e.alert.toFixed(1), llaves: e.player.bankKeys, sale: s.sale }; });
