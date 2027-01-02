// Sirve dist/ como si fuera velcoregames.com, con una nube de mentira: las pruebas nunca tocan la verdadera.
import { createRequire } from 'node:module'; import http from 'node:http'; import { readFileSync } from 'node:fs'; import { extname, join } from 'node:path'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright'), RAIZ = fileURLToPath(new URL('../../..', import.meta.url));
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.apk': 'application/vnd.android.package-archive' };
export async function sirve() {
  const nube = { google: true, partidas: new Map(), guardados: 0, caida: false }, cambia = new Map(); // cambia: ruta → texto que reemplaza a lo publicado
  const s = http.createServer(async (q, r) => {
    const ruta = new URL(q.url, 'http://x').pathname, da = (d, tipo = 'application/json', e = 200) => { r.writeHead(e, { 'content-type': tipo, 'cache-control': 'no-store' }); r.end(typeof d === 'string' || Buffer.isBuffer(d) ? d : JSON.stringify(d)); };
    if (cambia.has(ruta)) return da(cambia.get(ruta), T[extname(ruta)]);
    if (ruta === '/cuenta.js') return da(readFileSync(join(RAIZ, 'sitio/codigo/cuenta-velcore.js'), 'utf8') + '\nglobalThis.VelcoreCuenta = VelcoreCuenta;', T['.js']);
    if (ruta === '/velcore-cloud.json') return da({ supabaseUrl: `http://localhost:${s.address().port}/nube`, anonKey: 'k' });
    if (ruta === '/entrar/') return da('<title>entrar</title>', 'text/html');
    if (ruta.startsWith('/nube/')) {
      if (nube.caida) return da({}, undefined, 503); if (ruta.endsWith('/settings')) return da({ external: { google: nube.google } }); if (ruta.endsWith('/logout')) return da({});
      let t = ''; for await (const p of q) t += p; const c = JSON.parse(t || '{}'), quien = q.headers.authorization, hay = nube.partidas.get(quien);
      if (ruta.endsWith('load_game_save')) return da(hay ? { ok: true, ...hay } : { ok: false, code: 'not_found' });
      if (ruta.endsWith('save_game_save')) { if ((hay?.revision ?? 0) !== c.p_expected_revision) return da({ ok: false, code: 'conflict', ...hay }); nube.guardados++; nube.partidas.set(quien, { payload: c.p_payload, revision: (hay?.revision ?? 0) + 1, updated_at: new Date().toISOString() }); return da({ ok: true, revision: (hay?.revision ?? 0) + 1 }); }
    }
    try { da(readFileSync(join(RAIZ, 'dist', ruta.endsWith('/') ? ruta + 'index.html' : ruta)), T[extname(ruta)] ?? 'text/html'); } catch { da('', 'text/plain', 404); }
  }); await new Promise((ok) => s.listen(0, ok));
  return { url: `http://localhost:${s.address().port}/trono-vacio/`, nube, cambia, cierra: () => { s.close(); s.closeAllConnections(); } };
}
export const CEL = { viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true, deviceScaleFactor: 0.5, userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36' };
export const IPHONE = { ...CEL, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' };
export const PC = { viewport: { width: 1000, height: 640 }, deviceScaleFactor: 0.5 };
/** Abre el juego en un aparato nuevo. `sesion`: quién está dentro de la cuenta. */
export async function abre(url, op = {}, { sesion, ruta = '', nav } = {}) {
  const b = nav ?? await chromium.launch(), c = await b.newContext(op), p = await c.newPage(); p.errores = [];
  p.on('pageerror', (e) => p.errores.push('ERR ' + e.message)); p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/ReadPixels|Failed to load resource|net::ERR/.test(m.text())) p.errores.push(m.text().slice(0, 300)); });
  if (sesion) await c.addInitScript((u) => { if (!localStorage.getItem('puesta')) { localStorage.setItem('puesta', '1'); localStorage.setItem('vg_account_session_v2', JSON.stringify({ userId: u, email: '', username: u, accessToken: u, refreshToken: 'r', expiresAt: Date.now() + 9e9 })); } }, sesion);
  const listo = () => p.waitForFunction("document.getElementById('carga')?.hidden && window.__juego", null, { timeout: 30000 }); await p.goto(url + ruta); await listo();
  return { b, c, p, listo, J: (x) => p.evaluate(x), esp: (x, t = 15000) => p.waitForFunction(x, null, { timeout: t }) };
}
