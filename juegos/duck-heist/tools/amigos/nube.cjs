// La nube de cuentas para las pruebas de amigos y de marcas: las llamadas del juego llegan a un Postgres temporal con las migraciones
// del sitio, así que contestan las funciones de verdad. No se toca ninguna cuenta real.
//   const n = await nube(); const ana = await n.cuenta('Ana'); await n.conecta(contexto, ana);
//   n.pedidos  [usuario, función] · n.sinAmigos, n.sinMarcas = true  la base todavía sin esas funciones · n.caida  sin conexión
//   n.frena = fn → Promise  detiene una llamada hasta que se cumpla · n.vence(ana)  su sesión ya no sirve y hay que renovarla
const { join } = require('path'), { pathToFileURL } = require('url');
exports.nube = async () => {
  const { levantarBase } = await import(pathToFileURL(join(__dirname, '../../../zafo/pruebas/base.mjs'))), db = await levantarBase();
  const n = { db, pedidos: [], sinAmigos: false, sinMarcas: false, caida: false, frena: null, renovadas: 0, repetidas: 0, gente: [] }, cab = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
  const persona = u => ({ id: u.id, email: u.correo, email_confirmed_at: '2026-01-01T00:00:00Z' }), da = u => ({ access_token: `t-${u.n}-${u.id}`, refresh_token: `r-${u.n}-${u.id}`, expires_in: 3600, token_type: 'bearer', user: persona(u) });
  n.cuenta = async usuario => {
    const correo = `${usuario.toLowerCase()}@prueba.test`, id = await db.nuevaCuenta({ anonima: false, email: correo }), llama = (fn, args) => db.llamarComo('authenticated', id, fn, args), u = { id, usuario, correo, n: 1, llama };
    const r = await llama('vg_auth_claim_username', { p_username: usuario }); if (!r.ok) throw new Error(`${usuario}: ${r.code}`); n.gente.push(u); return u;
  };
  n.vence = u => { u.n++; u.viejo = true; };
  n.amigos = async (a, b) => { await a.llama('vg_amigos_pedir', { p_usuario: b.usuario }); await b.llama('vg_amigos_contestar', { p_usuario: a.usuario, p_si: true }); };
  n.conecta = async (contexto, quien) => {
    if (quien) await contexto.addInitScript(([s, id]) => { if (!localStorage.getItem('vg_account_session_v2') && !sessionStorage.getItem('ya')) { localStorage.setItem('vg_account_session_v2', s); sessionStorage.setItem('ya', id); } },
      [JSON.stringify({ userId: quien.id, email: quien.correo, username: quien.usuario, accessToken: da(quien).access_token, refreshToken: da(quien).refresh_token, expiresAt: Date.now() + 36e5 }), quien.id]);
    await contexto.route(/supabase\.co/, async ruta => {
      const r = ruta.request(), url = new URL(r.url()), que = url.pathname.replace(/^\/(auth\/v1|rest\/v1\/rpc|functions\/v1)\//, '');
      if (r.method() === 'OPTIONS') return ruta.fulfill({ status: 200, headers: cab }); if (n.caida) return ruta.abort('internetdisconnected');
      const pon = (cuerpo, status = 200) => ruta.fulfill({ status, headers: { ...cab, 'content-type': 'application/json' }, body: JSON.stringify(cuerpo) }).catch(() => {});
      let d = {}; try { d = JSON.parse(r.postData() || '{}'); } catch { /* sin cuerpo */ }
      const suyo = n.gente.find(u => r.headers().authorization === `Bearer ${da(u).access_token}`); n.pedidos.push([suyo?.usuario ?? '', que]);
      if (que === 'health') return pon({ ok: true });
      if (que === 'token') { const u = n.gente.find(x => String(d.refresh_token).endsWith(x.id)); if (!u) return pon({ error_code: 'invalid_credentials' }, 400);
        if (u.usados?.has(d.refresh_token)) { n.repetidas++; return pon({ error_code: 'refresh_token_already_used' }, 400); } (u.usados ??= new Set()).add(d.refresh_token); n.renovadas++; if (!u.viejo) u.n++; u.viejo = false; await new Promise(z => setTimeout(z, 120)); return pon(da(u)); }
      if (que === 'settings') return pon({ external: { google: false } });
      if (!suyo) return pon({ error_code: 'bad_jwt', message: 'JWT expired' }, 401);
      if (que === 'user') return pon(persona(suyo)); if (que === 'logout') return ruta.fulfill({ status: 204, headers: cab });
      if (!/^vg_[a-z_]+$/.test(que) || n.sinAmigos && que.startsWith('vg_amigos') || n.sinMarcas && que.startsWith('vg_marcas')) return pon({ code: 'PGRST202', message: 'no existe' }, 404);
      if (n.frena) await n.frena(suyo.usuario, que);
      try { return pon(await suyo.llama(que, d)); } catch (e) { return pon({ code: e.code, message: e.message }, 400); }
    });
  };
  return n;
};
