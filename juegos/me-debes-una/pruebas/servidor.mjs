// Sirve el juego compilado junto con una imitación de Supabase sobre el Postgres temporal.
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.apk': 'application/vnd.android.package-archive', '.woff2': 'font/woff2', '.json': 'application/json' };
const BASE = '/me-debes-una/';

export async function levantarServidor(db, carpeta) {
  const accesos = new Map();       // access_token → { id, vence }
  const renovaciones = new Map();  // refresh_token → id
  const ajustes = { invitados: true, duracionSesion: 3600, renovadas: 0, creadas: 0, llamadas: 0, version: null, caido: false };

  const sesion = id => {
    const access_token = randomUUID(), refresh_token = randomUUID();
    accesos.set(access_token, { id, vence: Date.now() + ajustes.duracionSesion * 1000 });
    renovaciones.set(refresh_token, id);
    return { access_token, refresh_token, expires_in: ajustes.duracionSesion, token_type: 'bearer', user: { id, is_anonymous: true } };
  };
  const leer = async req => { let t = ''; for await (const x of req) t += x; return t ? JSON.parse(t) : {}; };

  const servidor = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const json = (estado, cuerpo) => { res.writeHead(estado, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(cuerpo)); };
    try {
      if (url.pathname === '/velcore-cloud.json') return json(200, { supabaseUrl: `http://localhost:${servidor.address().port}/sb`, anonKey: 'llave-de-prueba' });
      if (url.pathname.startsWith('/sb/')) {
        if (req.headers.apikey !== 'llave-de-prueba') return json(401, { message: 'No API key found in request' });
        if (url.pathname === '/sb/auth/v1/signup') {
          if (!ajustes.invitados) return json(422, { code: 422, error_code: 'anonymous_provider_disabled', msg: 'Anonymous sign-ins are disabled' });
          ajustes.creadas++;
          return json(200, sesion(await db.nuevaCuenta()));
        }
        if (url.pathname === '/sb/auth/v1/token') {
          const { refresh_token } = await leer(req), id = renovaciones.get(refresh_token);
          if (!id) return json(400, { code: 400, error_code: 'refresh_token_not_found', msg: 'Invalid Refresh Token' });
          renovaciones.delete(refresh_token);
          ajustes.renovadas++;
          return json(200, sesion(id));
        }
        const fn = /^\/sb\/rest\/v1\/rpc\/([a-z_]+)$/.exec(url.pathname)?.[1];
        if (!fn) return json(404, { message: 'no existe' });
        ajustes.llamadas++;
        const s = accesos.get((req.headers.authorization ?? '').replace('Bearer ', ''));
        if (!s || s.vence < Date.now()) return json(401, { code: 'PGRST303', message: 'JWT expired' });
        try { return json(200, await db.llamarComo('authenticated', s.id, fn, await leer(req))); }
        catch (e) { console.error(`${fn}: ${e.message}`); return json(e.code === '42883' ? 404 : e.code === '42501' ? 403 : 400, { code: e.code, message: e.message }); }
      }
      // Permite fingir que hay señal pero el sitio todavía no responde.
      if (ajustes.caido) return req.socket.destroy();
      // Permite fingir que ya se publicó otra versión.
      if (ajustes.version && url.pathname === BASE + 'version.json') return json(200, ajustes.version);
      if (url.pathname.startsWith(BASE)) {
        const ruta = normalize(url.pathname.slice(BASE.length)) || 'index.html';
        const archivo = await readFile(join(carpeta, ruta === '.' ? 'index.html' : ruta));
        res.writeHead(200, { 'Content-Type': TIPOS[extname(ruta)] ?? 'text/html; charset=utf-8' });
        return res.end(archivo);
      }
      res.writeHead(404); res.end();
    } catch (e) { if (e.code !== 'ENOENT') console.error(e); if (!res.headersSent) res.writeHead(e.code === 'ENOENT' ? 404 : 500); res.end(); }
  });
  await new Promise(r => servidor.listen(0, r));
  return {
    origen: `http://localhost:${servidor.address().port}`, ajustes,
    vencerSesiones: () => { for (const s of accesos.values()) s.vence = 0; },
    parar: () => new Promise(r => { servidor.closeAllConnections(); servidor.close(r); }),
  };
}
