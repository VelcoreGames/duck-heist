// Prueba la función vg-login (entrar con nombre de usuario) sin tocar la base: node tools/entrada_prueba.cjs
const assert = require('node:assert/strict'), path = require('node:path'), test = require('node:test'), { build } = require('esbuild');
const LLAVE = 'publica-de-prueba', SITIO = 'https://velcoregames.com', CUENTA = { usuario: 'PatoLadron', clave: 'contrasena-larga', correo: 'pato@ejemplo.test' };
const limites = new Map(); let atender;

// Lo mínimo de Supabase que usa la función: perfiles, límite de intentos y contraseña.
function createClient() {
  return {
    from: tabla => {
      let busca;
      const q = {
        select: () => q, delete: () => ({ eq: async (_, v) => { limites.delete(v); return {}; } }), eq: (_, v) => { busca = v; return q; },
        upsert: async f => { limites.set(f.key_hash, f); return {}; },
        maybeSingle: async () => ({ data: tabla === 'vg_auth_login_limits' ? limites.get(busca) ?? null : busca === CUENTA.usuario.toLowerCase() ? { user_id: 'u1', username: CUENTA.usuario } : null }),
      };
      return q;
    },
    auth: {
      admin: { getUserById: async () => ({ data: { user: { email: CUENTA.correo, email_confirmed_at: '2026-01-01' } } }) },
      signInWithPassword: async ({ email, password }) => email === CUENTA.correo && password === CUENTA.clave
        ? { data: { session: { access_token: 'a', refresh_token: 'r', expires_in: 3600, expires_at: 1, token_type: 'bearer' }, user: { id: 'u1', email } }, error: null }
        : { data: {}, error: { message: 'no' } },
    },
  };
}

test.before(async () => {
  const { outputFiles: [f] } = await build({
    entryPoints: [path.join(__dirname, '../../../supabase/functions/vg-login/index.ts')], bundle: true, write: false, format: 'iife', logLevel: 'error',
    plugins: [{ name: 'supabase-falso', setup(b) {
      b.onResolve({ filter: /^(jsr|npm):/ }, a => ({ path: a.path, namespace: 'falso' }));
      b.onLoad({ filter: /./, namespace: 'falso' }, () => ({ contents: 'export const createClient = globalThis.createClientFalso;' }));
    } }],
  });
  globalThis.createClientFalso = createClient;
  const ambiente = { SUPABASE_URL: 'https://ejemplo.test', SUPABASE_PUBLISHABLE_KEYS: JSON.stringify({ default: LLAVE }), SUPABASE_SECRET_KEYS: JSON.stringify({ default: 'secreta-de-prueba' }) };
  globalThis.Deno = { env: { get: k => ambiente[k] }, serve: f => { atender = f; } };
  (0, eval)(f.text);
});

const URL_FUNCION = 'https://ejemplo.test/functions/v1/vg-login';
const preguntar = origen => atender(new Request(URL_FUNCION, { method: 'OPTIONS', headers: { origin: origen, 'access-control-request-method': 'POST', 'access-control-request-headers': 'apikey,content-type' } }));
const entrar = (username, password, ip = '1.1.1.1', apikey = LLAVE) => atender(new Request(URL_FUNCION, { method: 'POST', headers: { origin: SITIO, apikey, 'content-type': 'application/json', 'x-forwarded-for': ip }, body: JSON.stringify({ username, password }) }));

test('el navegador pregunta antes de entrar y le dicen que sí', async () => {
  const r = await preguntar(SITIO);
  assert.equal(r.status, 204); assert.equal(await r.text(), '');
  assert.equal(r.headers.get('access-control-allow-origin'), SITIO);
  assert.match(r.headers.get('access-control-allow-methods'), /POST/);
  for (const h of ['apikey', 'content-type']) assert.ok(r.headers.get('access-control-allow-headers').includes(h), h);
});
test('también desde la dirección con www', async () => assert.equal((await preguntar('https://www.velcoregames.com')).headers.get('access-control-allow-origin'), 'https://www.velcoregames.com'));
test('a otra página no le dan permiso', async () => {
  for (const o of ['https://otra-pagina.test', 'http://velcoregames.com', 'https://velcoregames.com.otra.test', 'https://wwwvelcoregames.com', 'null']) {
    const r = await preguntar(o);
    assert.equal(r.status, 204); assert.equal(r.headers.get('access-control-allow-origin'), null, o);
  }
});
test('entra con su usuario, sin importar mayúsculas', async () => {
  const r = await entrar('patoladron', CUENTA.clave), b = await r.json();
  assert.equal(r.status, 200); assert.equal(r.headers.get('access-control-allow-origin'), SITIO);
  assert.equal(b.ok, true); assert.equal(b.username, CUENTA.usuario); assert.equal(b.access_token, 'a'); assert.equal(b.refresh_token, 'r');
});
test('contraseña mala y usuario que no existe contestan igual', async () => {
  for (const [u, c] of [[CUENTA.usuario, 'otra-contrasena'], ['NadieSeLlamaAsi', CUENTA.clave]]) {
    const r = await entrar(u, c, '2.2.2.2'); assert.equal(r.status, 400); assert.deepEqual(await r.json(), { ok: false, code: 'invalid_credentials' });
  }
});
test('tras ocho intentos malos se espera', async () => {
  for (let i = 0; i < 8; i++) assert.equal((await entrar(CUENTA.usuario, 'otra-contrasena', '3.3.3.3')).status, 400);
  assert.equal((await entrar(CUENTA.usuario, CUENTA.clave, '3.3.3.3')).status, 429);
});
test('sin la llave del juego no pasa', async () => assert.equal((await entrar(CUENTA.usuario, CUENTA.clave, '4.4.4.4', 'otra')).status, 401));
