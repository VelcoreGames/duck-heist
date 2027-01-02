// Sirve la app compilada junto con una imitación de la cuenta de Velcore Games, para probar sin tocar cuentas reales.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = fileURLToPath(new URL('.', import.meta.url)), RAIZ = join(AQUI, '../../..');
export const { ruta: BASE, nombre: NOMBRE } = JSON.parse(readFileSync(join(AQUI, '../juego.json'), 'utf8'));
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.apk': 'application/vnd.android.package-archive', '.woff2': 'font/woff2', '.json': 'application/json', '.mp3': 'audio/mpeg', '.txt': 'text/plain; charset=utf-8' };

export async function levantar(puerto = 0) {
  /** `nube` son los guardados por persona; `antes` se llama justo antes de guardar, para probar que dos aparatos guarden a la vez. */
  const a = { google: true, nube: new Map(), antes: null, version: null, caido: false, guardadas: 0, pedidas: [], retos: new Map(), sinNombre: false, sinTabla: false };
  const leer = async q => { let t = ''; for await (const x of q) t += x; return t ? JSON.parse(t) : {}; };
  const s = createServer(async (q, r) => {
    const u = new URL(q.url, 'http://localhost'), json = (n, c) => { r.writeHead(n, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); r.end(JSON.stringify(c)); };
    try {
      if (a.caido) return q.socket.destroy();
      if (u.pathname === '/velcore-cloud.json') return json(200, { supabaseUrl: `http://${q.headers.host}/sb`, anonKey: 'prueba' });
      if (u.pathname === '/cuenta.js') { r.writeHead(200, { 'Content-Type': TIPOS['.js'] }); return r.end(await readFile(join(RAIZ, 'sitio/codigo/cuenta-velcore.js'))); }
      if (u.pathname === '/entrar/') { r.writeHead(200, { 'Content-Type': TIPOS['.html'] }); return r.end('<title>Entrar</title>'); }
      if (u.pathname === '/sb/auth/v1/settings') return json(200, { external: { google: a.google } });
      if (u.pathname === '/sb/auth/v1/logout') { r.writeHead(204); return r.end(); }
      if (u.pathname.startsWith('/sb/rest/v1/rpc/')) {
        const quien = (q.headers.authorization ?? '').replace('Bearer ', ''), c = await leer(q), k = `${quien}/${c.p_game_slug}`; a.pedidas.push(u.pathname.split('/').pop());
        if (u.pathname.includes('ch_reto')) {
          if (a.sinTabla) return json(404, { code: 'PGRST202', message: 'no existe' });
          if (a.sinNombre) return json(200, { ok: false, code: 'profile_required' });
          const f = u.pathname.split('/').pop(); if (f === 'ch_reto_salir') { a.retos.delete(quien); return json(200, { ok: true }); }
          if (f === 'ch_reto_poner') { if (!(c.p_hechos >= 1 && c.p_hechos <= 3 && c.p_seg >= 1)) return json(200, { ok: false, code: 'no_se_puede' }); a.retos.set(quien, { n: c.p_hechos, s: c.p_seg }); }
          const l = [...a.retos].sort((x, y) => y[1].n - x[1].n || x[1].s - y[1].s).map(([u, x], i) => ({ u, ...x, l: i + 1, yo: u === quien })); return json(200, { ok: true, van: l.length, gente: l });
        }
        if (!/^[a-z0-9-]{2,40}$/.test(c.p_game_slug)) return json(400, { code: 'mal_nombre' });
        if (u.pathname.endsWith('load_game_save')) { const g = a.nube.get(k); return json(200, g ? { ok: true, payload: g.payload, revision: g.revision, updated_at: '' } : { ok: false, code: 'not_found' }); }
        const antes = a.antes; a.antes = null; antes?.(k);
        const g = a.nube.get(k); if ((g?.revision ?? 0) !== c.p_expected_revision) return json(200, { ok: false, code: 'conflict', payload: g?.payload, revision: g?.revision ?? 0, updated_at: '' });
        a.nube.set(k, { payload: c.p_payload, revision: (g?.revision ?? 0) + 1 }); a.guardadas++; return json(200, { ok: true, revision: (g?.revision ?? 0) + 1 });
      }
      if (a.version && u.pathname === `${BASE}version.json`) return json(200, a.version);
      if (!u.pathname.startsWith(BASE)) { r.writeHead(404); return r.end(); }
      const f = normalize(join(RAIZ, 'dist', u.pathname.endsWith('/') ? `${u.pathname}index.html` : u.pathname));
      const c = await readFile(f); r.writeHead(200, { 'Content-Type': TIPOS[extname(f)] ?? 'application/octet-stream', 'Cache-Control': 'no-cache' }); r.end(c);
    } catch { r.writeHead(404); r.end(); }
  });
  await new Promise(si => s.listen(puerto, '127.0.0.1', si));
  a.url = `http://localhost:${s.address().port}${BASE}`; a.cerrar = () => { s.closeAllConnections(); return new Promise(si => s.close(si)); };
  return a;
}
/** Una sesión de mentira, con el formato de /cuenta.js. */
export const sesion = quien => JSON.stringify({ userId: quien, email: `${quien}@ejemplo.com`, username: quien, accessToken: quien, refreshToken: 'x', expiresAt: Date.now() + 36e5 });
if (process.argv[2] === 'abre') console.log((await levantar(5210)).url);

/** Gana Hanói desde el principio, sin pistas: se acaban. */
export const resuelveHanoi = p => p.evaluate(async () => {
  const pausa = ms => new Promise(si => setTimeout(si, ms)), poste = i => document.querySelector(`.hanoi > button[data-i="${i}"]`);
  while (!poste(0)) await pausa(50); await pausa(600);
  const mueve = async (n, de, a) => { if (!n) return; const x = 3 - de - a; await mueve(n - 1, de, x); poste(de).click(); await pausa(45); poste(a).click(); await pausa(45); await mueve(n - 1, x, a); };
  await mueve(parseInt(poste(0).getAttribute('aria-label').split(': ')[1], 10), 0, 2);
});
