/* ===== /entrar/: la única puerta de la cuenta. Los juegos mandan aquí con ?volver=/su/direccion/ (y ?ir=1 si ya tocaron el botón) ===== */
// Supabase lleva a Google y regresa aquí con un código de un solo uso, que solo sirve con la clave al azar que se quedó en este navegador (PKCE).
{
  const IDA = 'vg_google_ida', q = new URLSearchParams(location.search), caja = document.querySelector('.entrar'), dice = $('e-dice');
  /** Solo se vuelve a una página de aquí: un enlace ajeno no puede mandar a otro sitio. */
  const deAqui = v => { try { const u = new URL(v || '', location.origin); return v && u.origin === location.origin && !u.pathname.startsWith('/entrar') ? u.pathname + u.search + u.hash : ''; } catch (e) { return ''; } };
  const aTexto = b => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const pon = (estado, es = '', en = es) => { caja.dataset.estado = estado; dice.textContent = es ? di(es, en) : ''; dice.hidden = !es; };
  let volver = deAqui(q.get('volver')), sesion = VelcoreCuenta.sesion();

  const { pide, deRespuesta } = VelcoreCuenta, guarda = s => { sesion = s; VelcoreCuenta.guardaSesion(s); };

  async function aGoogle() {
    pon('espera');
    try {
      if (!await VelcoreCuenta.google()) return pon('apagado');
      const c = await VelcoreCuenta.config(), clave = aTexto(crypto.getRandomValues(new Uint8Array(48))), reto = aTexto(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(clave))));
      localStorage.setItem(IDA, JSON.stringify({ clave, volver }));
      // Con la flecha de atrás se llega a esta página, no otra vez a Google.
      history.replaceState(null, '', `/entrar/${volver ? `?volver=${encodeURIComponent(volver)}` : ''}`);
      location.assign(`${c.url}/auth/v1/authorize?${new URLSearchParams({ provider: 'google', redirect_to: `${location.origin}/entrar/`, code_challenge: reto, code_challenge_method: 's256', prompt: 'select_account' })}`);
    } catch (e) { pon('pide', 'No se pudo abrir Google. Revisa tu internet e intenta otra vez.', 'Google could not be opened. Check your connection and try again.'); }
  }
  /** Ya hay sesión: si falta el nombre de usuario se pide; si no, de regreso al juego. */
  async function sigue() {
    if (!sesion.username) {
      sesion = await VelcoreCuenta.fresca();
      const p = await pide('/rest/v1/rpc/vg_auth_get_profile', {}, sesion.accessToken);
      if (!p.ok) { if (p.code !== 'not_found') throw new Error(p.code); $('e-correo').textContent = sesion.email; pon('nombre'); return $('e-usuario').focus(); }
      guarda({ ...sesion, username: p.username });
    }
    if (volver) { pon('espera'); return location.replace(volver); }
    $('e-hola').textContent = sesion.username; $('e-correo2').textContent = sesion.email; pon('dentro');
  }

  $('e-google').addEventListener('click', aGoogle);
  $('e-no').addEventListener('click', () => { location.href = volver || '/'; });
  $('e-forma').addEventListener('submit', async e => {
    e.preventDefault(); const campo = $('e-usuario'), b = e.target.querySelector('[type=submit]'), u = campo.value.trim(), lista = $('e-libres'); if (b.disabled) return;
    lista.replaceChildren();
    if (!/^[A-Za-z0-9_]{3,20}$/.test(u)) { pon('nombre', 'Usa de 3 a 20 letras, números o guion bajo, sin espacios ni acentos.', 'Use 3 to 20 letters, numbers or underscores, with no spaces.'); return campo.focus(); }
    b.disabled = true; pon('nombre');
    try {
      const r = await pide('/rest/v1/rpc/vg_auth_claim_username', { p_username: u }, sesion.accessToken);
      if (r.ok) { guarda({ ...sesion, username: r.username || u }); await sigue(); }
      else if (r.code === 'username_taken') {
        pon('nombre', r.suggestions?.length ? 'Ese nombre ya está ocupado. Estos están libres:' : 'Ese nombre ya está ocupado. Prueba con otro.', r.suggestions?.length ? 'That name is taken. These are free:' : 'That name is taken. Try another one.');
        lista.append(...(r.suggestions || []).slice(0, 3).map(n => { const x = document.createElement('button'); x.type = 'button'; x.textContent = n; x.addEventListener('click', () => { campo.value = n; lista.replaceChildren(); pon('nombre'); b.focus(); }); return x; }));
      } else pon('nombre', r.code === 'reserved_username' ? 'Ese nombre está reservado. Prueba con otro.' : 'No se pudo guardar. Intenta otra vez.', r.code === 'reserved_username' ? 'That name is reserved. Try another one.' : 'It could not be saved. Try again.');
    } catch (x) { pon('nombre', 'No hay conexión. Intenta otra vez.', 'No connection. Try again.'); }
    b.disabled = false;
  });
  $('e-salir').addEventListener('click', async () => {
    await VelcoreCuenta.salir(); sesion = null; volver = ''; pon('pide', 'Cerraste tu sesión en este navegador.', 'You signed out on this browser.');
    if (!await VelcoreCuenta.google()) pon('apagado');
  });
  addEventListener('pageshow', e => { if (e.persisted && caja.dataset.estado === 'espera') pon('pide'); });

  // Google no deja entrar desde el navegador que traen adentro Facebook, Instagram o TikTok.
  const otraApp = /FBAN|FBAV|Instagram|musical_ly|BytedanceWebview|Line\/|; wv\)/.test(navigator.userAgent);
  const empieza = async () => {
    // Google solo regresa a la dirección sin www, y ahí no se ve lo guardado aquí.
    if (location.hostname.startsWith('www.')) return location.replace(`${location.protocol}//${location.host.slice(4)}/entrar/${location.search}`);
    const h = new URLSearchParams(location.hash.slice(1)), codigo = q.get('code'), error = q.get('error') || h.get('error');
    if (codigo || error) {
      let ida = null; try { ida = JSON.parse(store.get(IDA)); localStorage.removeItem(IDA); } catch (e) { }
      volver = deAqui(ida?.volver); history.replaceState(null, '', `/entrar/${volver ? `?volver=${encodeURIComponent(volver)}` : ''}`);
      if (error) return pon('pide', ...(error === 'access_denied' ? ['No entraste con Google. Todo sigue como estaba.', 'You did not sign in with Google. Nothing changed.'] : ['No se pudo entrar con Google. Intenta otra vez.', 'Google sign-in did not work. Try again.']));
      if (ida?.clave) { // sin eso no se pidió desde aquí: se ignora
        try {
          const b = await pide('/auth/v1/token?grant_type=pkce', { auth_code: codigo, code_verifier: ida.clave }), nombre = b.user?.user_metadata?.name || b.user?.user_metadata?.full_name || '';
          guarda(deRespuesta(b)); $('e-usuario').value = nombre.split(' ')[0].normalize('NFD').replace(/[^A-Za-z0-9_]/g, '').slice(0, 20);
        } catch (e) { return pon('pide', 'No se pudo entrar con Google. Intenta otra vez.', 'Google sign-in did not work. Try again.'); }
      }
    }
    // Quien ya tocó "Entrar con Google" con una sesión a medias o vencida no debe rebotar: primero se comprueba que sirva.
    if (sesion) try { if (q.get('ir')) sesion = await VelcoreCuenta.fresca(true); return await sigue(); } catch (e) {
      if (!(e.estado >= 400 && e.estado < 500)) return pon('pide', 'No hay conexión. Intenta otra vez.', 'No connection. Try again.');
      await VelcoreCuenta.salir(); sesion = null;
    }
    if (otraApp) return pon('otra');
    if (q.get('ir')) return aGoogle();
    pon(await VelcoreCuenta.google() ? 'pide' : 'apagado');
  };
  document.addEventListener('DOMContentLoaded', empieza);
}
