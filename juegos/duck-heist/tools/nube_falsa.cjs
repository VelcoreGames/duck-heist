// Una nube de mentiras para las pruebas: contesta lo mismo que la de verdad, pero todo vive en la
// memoria del programa. Así se prueban entrar, crear cuenta y guardar sin tocar cuentas reales.
//   const nube = await nubeFalsa(contexto, { usuarios: [{ correo, clave, usuario }] });
//   nube.google = true   prende Google: su página de mentira deja escoger una cuenta o cancelar
//   nube.pedidos   lo que el juego pidió, en orden · nube.caida = true   deja de contestar
async function nubeFalsa(contexto, { usuarios = [] } = {}) {
  const n = { usuarios: usuarios.map((u, i) => ({ id: `u${i + 1}`, confirmado: true, guardado: null, revision: 0, ...u })), pedidos: [], ocupados: ['PatoLadron'], caida: false, google: false, codigos: new Map() };
  const cab = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
  const persona = u => ({ id: u.id, email: u.correo, email_confirmed_at: u.confirmado ? '2026-01-01T00:00:00Z' : null });
  const sesion = u => ({ access_token: `t-${u.id}`, refresh_token: `r-${u.id}`, expires_in: 3600, token_type: 'bearer', user: persona(u) });
  await contexto.route(/supabase\.co/, async ruta => {
    const r = ruta.request(), url = new URL(r.url()), que = url.pathname.replace(/^\/(auth\/v1|rest\/v1\/rpc|functions\/v1)\//, ''), metodo = r.method();
    if (metodo === 'OPTIONS') return ruta.fulfill({ status: 200, headers: cab });
    if (n.caida) return ruta.abort('internetdisconnected');
    let d = {}; try { d = JSON.parse(r.postData() || '{}'); } catch { /* sin cuerpo */ }
    n.pedidos.push(metodo === 'GET' ? que : `${que}${url.searchParams.get('grant_type') ? ':' + url.searchParams.get('grant_type') : metodo === 'PUT' ? ':cambia' : ''}`);
    const da = (cuerpo, estado = 200) => ruta.fulfill({ status: estado, headers: { ...cab, 'content-type': 'application/json' }, body: JSON.stringify(cuerpo) });
    const no = (codigo, estado = 400) => da({ error_code: codigo, msg: codigo }, estado);
    const suyo = n.usuarios.find(u => r.headers().authorization === `Bearer t-${u.id}`);
    switch (que) {
      case 'health': return da({ ok: true });
      case 'settings': return da({ external: { google: n.google, email: true } });
      case 'authorize': {
        const q = url.searchParams, vuelve = (k, v) => { const u = new URL(q.get('redirect_to')); u.searchParams.set(k, v); return u.href; };
        if (q.get('provider') !== 'google' || q.get('code_challenge_method') !== 's256' || !q.get('code_challenge')) return no('mal_pedido');
        const cuentas = [...new Set([...n.usuarios.map(u => u.correo), 'nueva@gmail.com'])].map(c => { const k = 'c' + n.codigos.size; n.codigos.set(k, { correo: c, reto: q.get('code_challenge') }); return `<p><a href="${vuelve('code', k)}">${c}</a></p>`; }).join('');
        return ruta.fulfill({ status: 200, contentType: 'text/html', body: `<title>Google</title>${cuentas}<a href="${vuelve('error', 'access_denied')}">Cancelar</a>` });
      }
      case 'signup': {
        if (n.usuarios.some(u => u.correo === d.email)) return no('user_already_exists', 422);
        const u = { id: `u${n.usuarios.length + 1}`, correo: d.email, clave: d.password, usuario: '', confirmado: false, guardado: null, revision: 0 }; n.usuarios.push(u); return da(persona(u));
      }
      case 'resend': case 'recover': return da({});
      case 'token': {
        if (url.searchParams.get('grant_type') === 'pkce') {
          const c = n.codigos.get(d.auth_code); n.codigos.delete(d.auth_code);
          if (!c || require('crypto').createHash('sha256').update(d.code_verifier).digest('base64url') !== c.reto) return no('bad_code_verifier');
          let u = n.usuarios.find(x => x.correo === c.correo); if (!u) n.usuarios.push(u = { id: `u${n.usuarios.length + 1}`, correo: c.correo, clave: '', usuario: '', confirmado: true, guardado: null, revision: 0 });
          const s = sesion(u); s.user.user_metadata = { name: 'José Ángel Ruiz' }; return da(s);
        }
        const u = d.refresh_token ? n.usuarios.find(x => `r-${x.id}` === d.refresh_token) : n.usuarios.find(x => x.correo === d.email && x.clave === d.password);
        return !u ? no('invalid_credentials') : !u.confirmado ? no('email_not_confirmed') : da(sesion(u));
      }
      case 'user': if (!suyo) return no('bad_jwt', 401); if (metodo === 'PUT') suyo.clave = d.password; return da(persona(suyo));
      case 'logout': return ruta.fulfill({ status: 204, headers: cab });
      case 'vg-login': { const u = n.usuarios.find(x => x.usuario.toLowerCase() === String(d.username).toLowerCase() && x.clave === d.password); return u ? da({ ok: true, ...sesion(u), username: u.usuario }) : da({ ok: false, code: 'invalid_credentials' }, 401); }
      case 'vg_auth_get_profile': return da(suyo?.usuario ? { ok: true, code: 'ok', username: suyo.usuario } : { ok: false, code: 'not_found' });
      case 'vg_auth_claim_username': {
        if (n.ocupados.includes(d.p_username)) return da({ ok: false, code: 'username_taken', suggestions: [`${d.p_username}2`, `${d.p_username}_7`, `${d.p_username}MX`] });
        suyo.usuario = d.p_username; return da({ ok: true, code: 'ok', username: suyo.usuario });
      }
      case 'vg_auth_load_game_save': return da(suyo.guardado ? { ok: true, code: 'ok', payload: suyo.guardado, revision: suyo.revision, updated_at: suyo.cuando } : { ok: false, code: 'not_found' });
      case 'vg_auth_save_game_save': suyo.guardado = d.p_payload; suyo.revision++; suyo.cuando = new Date().toISOString(); return da({ ok: true, code: 'ok', revision: suyo.revision, updated_at: suyo.cuando });
      default: return no('not_found', 404);
    }
  });
  return n;
}
module.exports = { nubeFalsa };
