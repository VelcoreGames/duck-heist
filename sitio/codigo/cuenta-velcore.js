/* ===== La cuenta de Velcore Games, para la página y para cualquier juego de velcoregames.com =====
   Se publica tal cual en /cuenta.js (scripts/sitio.mjs). Cómo usarla en un juego nuevo: README, "La cuenta".
   La sesión vive en el navegador con el formato de Duck Heist (juegos/duck-heist/src/cloud/cloudClient.ts) y se entra en /entrar/. */
const VelcoreCuenta = (() => {
  const SESION = 'vg_account_session_v2', APARATO = 'vg_device_id', DIA = 864e5;
  const LOGO = '<svg class="g" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
  const lee = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, pon = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* modo privado */ } };
  const falla = (codigo, estado = 0) => Object.assign(new Error(codigo), { codigo, estado });
  let cfg, prendido;
  const config = () => cfg ??= fetch('/velcore-cloud.json').then(r => r.json()).then(c => ({ url: c.supabaseUrl.replace(/\/+$/, ''), llave: c.anonKey })).catch(e => { cfg = null; throw falla('sin_internet'); });
  /** Quién está dentro: { userId, email, username, … }, o null. */
  const sesion = () => { try { const s = JSON.parse(lee(SESION)); return s?.accessToken && s.refreshToken && s.userId ? s : null; } catch (e) { return null; } };
  const guardaSesion = s => pon(SESION, JSON.stringify(s));
  const deRespuesta = (b, username = '') => { if (!b.access_token || !b.refresh_token || !b.user?.id) throw falla('error'); return { userId: b.user.id, email: b.user.email || '', username, accessToken: b.access_token, refreshToken: b.refresh_token, expiresAt: b.expires_at ? b.expires_at * 1000 : Date.now() + (b.expires_in || 3600) * 1000 }; };
  async function pide(ruta, cuerpo, token) {
    const c = await config(); let r; try { r = await fetch(c.url + ruta, { method: 'POST', headers: { apikey: c.llave, 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) }, body: JSON.stringify(cuerpo), signal: AbortSignal.timeout(15000) }); } catch (e) { throw falla('sin_internet'); }
    const b = await r.json().catch(() => ({})); if (!r.ok) throw falla(String(b.error_code || b.code || 'error'), r.status); return b;
  }
  /** ¿Ya está prendido Google en Supabase? Mientras no, nadie ofrece entrar. Se pregunta una vez por visita. */
  const google = () => prendido ??= (async () => {
    try {
      if (sessionStorage.getItem('vg_google') === '1') return true;
      const c = await config(), r = await fetch(`${c.url}/auth/v1/settings`, { headers: { apikey: c.llave }, signal: AbortSignal.timeout(8000) }), si = r.ok && !!(await r.json()).external?.google;
      if (si) sessionStorage.setItem('vg_google', '1'); return si;
    } catch (e) { prendido = null; return false; }
  })();
  /** La sesión lista para usarse: la renueva si ya va a vencer. El permiso de renovar se usa una sola vez, así que va una pestaña a la vez. */
  async function fresca(forzar) {
    const antes = sesion(); if (!antes) throw falla('sin_sesion'); if (!forzar && antes.expiresAt - Date.now() > 9e4) return antes;
    const renueva = async () => {
      const s = sesion(); if (!s) throw falla('sin_sesion'); if (s.accessToken !== antes.accessToken) return s;
      try { const n = deRespuesta(await pide('/auth/v1/token?grant_type=refresh_token', { refresh_token: s.refreshToken }), s.username); guardaSesion(n); return n; }
      catch (e) { const n = sesion(); if (n && n.accessToken !== s.accessToken) return n; if (e.estado >= 400 && e.estado < 500 && e.estado !== 429) { try { localStorage.removeItem(SESION); } catch (x) { } throw falla('sin_sesion', e.estado); } throw e; }
    };
    return navigator.locks ? navigator.locks.request('vg_sesion', renueva) : renueva();
  }
  async function llamar(funcion, args = {}) {
    const ruta = `/rest/v1/rpc/${funcion}`, s = await fresca();
    try { return await pide(ruta, args, s.accessToken); } catch (e) { if (e.estado !== 401) throw e; return pide(ruta, args, (await fresca(true)).accessToken); }
  }
  const aqui = () => location.pathname + location.search;
  const enlace = (volver = aqui(), ir = true) => `/entrar/?${ir ? 'ir=1&' : ''}volver=${encodeURIComponent(volver)}`;
  const aparato = () => { let a = lee(APARATO); if (!a) pon(APARATO, a = crypto.randomUUID()); return a; };

  return {
    SESION, LOGO, config, sesion, guardaSesion, deRespuesta, pide, google, fresca, llamar, enlace,
    /** Lleva a Google y regresa a esta misma página. Guarda la partida antes de llamarla. */
    entrar: volver => location.assign(enlace(volver)),
    async salir() { const t = sesion()?.accessToken; this.ahoraNo('sitio'); try { localStorage.removeItem(SESION); } catch (e) { } if (t) await pide('/auth/v1/logout?scope=local', {}, t).catch(() => { }); },
    /** La partida de un juego en la nube: { datos, revision, cuando }, o null si todavía no hay. */
    async cargar(juego) { const r = await llamar('vg_auth_load_game_save', { p_game_slug: juego }); if (!r.ok && r.code !== 'not_found') throw falla(r.code); return r.ok ? { datos: r.payload?.datos, revision: r.revision, cuando: r.updated_at } : null; },
    /** Guarda sin pisar: `revision` es la última que se leyó o guardó (0 la primera vez). Si otro aparato guardó antes, regresa { choque } y el juego pregunta. */
    async guardar(juego, datos, revision = 0) { const r = await llamar('vg_auth_save_game_save', { p_game_slug: juego, p_expected_revision: revision, p_payload: { datos, savedAt: new Date().toISOString(), deviceId: aparato() }, p_device_id: aparato(), p_force: false }); if (r.ok) return { revision: r.revision }; if (r.code === 'conflict') return { choque: { datos: r.payload?.datos, revision: r.revision, cuando: r.updated_at } }; throw falla(r.code); },
    /** ¿Toca ofrecer la cuenta? No, si ya entró, si Google está apagado o si hace poco dijo "Ahora no" en este mismo lugar. */
    async toca(lugar, dias = 3) { return !sesion() && Date.now() - (+lee(`vg_ahora_no_${lugar}`) || 0) > dias * DIA && await google(); },
    ahoraNo: lugar => pon(`vg_ahora_no_${lugar}`, String(Date.now())),
    /** La ventana de "Entrar con Google / Ahora no". Un juego nuevo la llama al abrir: VelcoreCuenta.invita('mi-juego'). */
    async invita(lugar, { dias = 3, en = document.documentElement.lang === 'en', titulo, texto, suelta = false } = {}) {
      if (!await this.toca(lugar, dias) || document.querySelector('dialog[open]')) return false;
      const d = document.createElement('dialog'), pon = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; d.append(e); return e; };
      d.className = suelta ? 'invita' : 'invita vg-suelta'; d.setAttribute('aria-labelledby', 't-invita');
      if (!suelta) pon('style', '', '.vg-suelta{box-sizing:border-box;width:min(430px,calc(100% - 32px));padding:28px 26px 16px;border:4px solid #17122e;border-radius:20px;background:#352d63;color:#f6f3ff;font:400 17px/1.5 system-ui,sans-serif;text-align:center}.vg-suelta::backdrop{background:rgba(12,8,28,.72)}.vg-suelta h2{margin:0;font-size:26px;line-height:1.1}.vg-suelta p{margin:12px 0 20px}.vg-suelta a{display:flex;align-items:center;justify-content:center;gap:10px;min-height:54px;border-radius:14px;background:#fff;color:#1f1f1f;font-weight:700;text-decoration:none}.vg-suelta .g{width:22px;height:22px}.vg-suelta button{min-height:48px;margin-top:10px;padding:8px 18px;border:0;background:none;color:inherit;font:inherit;text-decoration:underline;cursor:pointer}.vg-suelta :focus-visible{outline:3px solid #00a8ff;outline-offset:3px}');
      pon('h2', '', titulo || (en ? 'Save your games' : 'Guarda tus partidas')).id = 't-invita';
      pon('p', '', texto || (en ? 'Sign in with Google and pick up where you left off, on your computer or phone.' : 'Entra con Google y sigue donde te quedaste, en la computadora o en el celular.'));
      const a = pon('a', 'btn google'); a.href = enlace(); a.innerHTML = LOGO; a.append(en ? 'Sign in with Google' : 'Entrar con Google'); a.onclick = () => this.ahoraNo(lugar); // si se arrepiente allá, no se le ofrece otra vez al volver
      const no = pon('button', 'enlace', en ? 'Not now' : 'Ahora no'); no.type = 'button'; no.onclick = () => d.close();
      d.addEventListener('click', e => { if (e.target === d) d.close(); });
      return new Promise(listo => { d.addEventListener('close', () => { this.ahoraNo(lugar); d.remove(); listo(true); }); document.body.append(d); d.showModal(); });
    },
  };
})();
