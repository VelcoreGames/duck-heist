// Sirve el juego compilado junto con una imitación de Supabase sobre el Postgres temporal.
import { createServer } from 'node:http';
import { createHash, randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.apk': 'application/vnd.android.package-archive', '.woff2': 'font/woff2', '.json': 'application/json', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.txt': 'text/plain; charset=utf-8' };
const BASE = '/zafo/', ANTES = '/me-debes-una/';

export async function levantarServidor(db, carpeta) {
  const accesos = new Map();       // access_token → { id, vence }
  const renovaciones = new Map();  // refresh_token → id
  const correos = new Map();       // id → correo, de quien entró con Google
  const nombres = new Map([['ana@ejemplo.com', 'Ana_MX'], ['lupe@ejemplo.com', 'Lupe_7']]); // correo → nombre de usuario
  const codigos = new Map();       // código de un solo uso → { id, reto }
  const ajustes = { invitados: true, google: false, salidas: 0, duracionSesion: 3600, renovadas: 0, creadas: 0, llamadas: 0, version: null, caido: false };

  const sesion = id => {
    const access_token = randomUUID(), refresh_token = randomUUID();
    accesos.set(access_token, { id, vence: Date.now() + ajustes.duracionSesion * 1000 });
    renovaciones.set(refresh_token, id);
    return { access_token, refresh_token, expires_in: ajustes.duracionSesion, token_type: 'bearer', user: correos.has(id) ? { id, email: correos.get(id), is_anonymous: false } : { id, email: '', is_anonymous: true } };
  };
  const leer = async req => { let t = ''; for await (const x of req) t += x; return t ? JSON.parse(t) : {}; };

  const servidor = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const json = (estado, cuerpo) => { res.writeHead(estado, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(cuerpo)); };
    try {
      if (url.pathname === '/velcore-cloud.json') return json(200, { supabaseUrl: `http://${req.headers.host}/sb`, anonKey: 'llave-de-prueba' });
      // La página de Google, de mentira: escoges una cuenta o cancelas.
      if (url.pathname === '/sb/auth/v1/authorize') {
        const q = url.searchParams, volver = new URL(q.get('redirect_to'));
        if (q.get('provider') !== 'google' || q.get('code_challenge_method') !== 's256' || volver.host !== `localhost:${servidor.address().port}`) return json(400, { msg: 'mal pedido' });
        const correo = q.get('cuenta');
        if (correo || q.has('cancelar')) {
          if (correo) {
            let id = [...correos].find(([, c]) => c === correo)?.[0];
            if (!id) { id = await db.nuevaCuenta({ anonima: false, email: correo }); correos.set(id, correo); }
            const codigo = randomUUID(); codigos.set(codigo, { id, reto: q.get('code_challenge') });
            volver.searchParams.set('code', codigo);
          } else { volver.searchParams.set('error', 'access_denied'); volver.searchParams.set('error_description', 'The user denied access'); }
          res.writeHead(302, { Location: volver.href }); return res.end();
        }
        res.writeHead(200, { 'Content-Type': TIPOS['.html'] });
        return res.end(`<!doctype html><title>Google</title><h1>Escoge una cuenta</h1>${['ana@ejemplo.com', 'lupe@ejemplo.com'].map(c => `<p><a href="${url.pathname}?${new URLSearchParams([...q, ['cuenta', c]])}">${c}</a></p>`).join('')}<a href="${url.pathname}?${new URLSearchParams([...q, ['cancelar', '1']])}">Cancelar</a>`);
      }
      if (url.pathname.startsWith('/sb/')) {
        if (req.headers.apikey !== 'llave-de-prueba') return json(401, { message: 'No API key found in request' });
        if (url.pathname === '/sb/auth/v1/signup') {
          if (!ajustes.invitados) return json(422, { code: 422, error_code: 'anonymous_provider_disabled', msg: 'Anonymous sign-ins are disabled' });
          ajustes.creadas++;
          return json(200, sesion(await db.nuevaCuenta()));
        }
        if (url.pathname === '/sb/auth/v1/settings') return json(200, { external: { google: ajustes.google, anonymous_users: ajustes.invitados } });
        if (url.pathname === '/sb/auth/v1/logout') {
          const id = accesos.get((req.headers.authorization ?? '').replace('Bearer ', ''))?.id;
          for (const [t, s] of accesos) if (s.id === id) accesos.delete(t);
          ajustes.salidas++;
          res.writeHead(204); return res.end();
        }
        if (url.pathname === '/sb/auth/v1/token' && url.searchParams.get('grant_type') === 'pkce') {
          const { auth_code, code_verifier } = await leer(req), c = codigos.get(auth_code);
          codigos.delete(auth_code);
          if (!c || createHash('sha256').update(code_verifier).digest('base64url') !== c.reto) return json(400, { code: 400, error_code: 'bad_code_verifier', msg: 'code challenge does not match' });
          return json(200, sesion(c.id));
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
        // La cuenta de Velcore Games (vg_*) vive en otras tablas: aquí solo hace falta saber quién es.
        if (fn === 'vg_auth_get_profile') { const u = nombres.get(correos.get(accesos.get((req.headers.authorization ?? '').replace('Bearer ', ''))?.id)); return json(200, u ? { ok: true, username: u } : { ok: false, code: 'not_found' }); }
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
      // /entrar/, la puerta de la cuenta, es de la página (sitio/).
      if (/^\/(entrar|media)\//.test(url.pathname)) { const a = url.pathname.replace(/\/$/, '/index.html'); const t = await readFile(join(carpeta, normalize(a))); res.writeHead(200, { 'Content-Type': TIPOS[extname(a)] }); return res.end(t); }
      const casa = [BASE, ANTES].find(d => url.pathname.startsWith(d));
      if (casa) {
        const ruta = normalize(url.pathname.slice(casa.length)) || 'index.html';
        const archivo = await readFile(join(carpeta, casa, ruta === '.' ? 'index.html' : ruta));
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
