/* ============================================================
   MÓDULO 17 · CUENTA DE VELCORE GAMES: la misma de Duck Heist.
   La sesión se comparte (vg_account_session_v2); la partida va en
   su propio espacio, game_slug 'forjalma'. El juego nunca espera
   a la nube ni borra una partida: la que no se elige queda en copias.
   ============================================================ */
const Hoja = {                                         // la única pantalla con campos de texto del navegador
  get el() { return document.getElementById('cuenta'); }, get open() { return !!this.el?.open; }, close() { this.el.close(); },
  show() { return new Promise(res => { const d = this.el, f = d.querySelector('form'), m = d.querySelector('[role=status]'), b = f.querySelector('[type=submit]'); m.textContent = ''; Input.clear();
    f.onsubmit = async e => { e.preventDefault(); if (b.disabled) return; b.disabled = true; m.textContent = 'Entrando…'; try { await Nube.login(f.usuario.value, f.clave.value); f.clave.value = ''; d.close(); } catch (x) { m.textContent = x.nice || 'No hay conexión. Intenta de nuevo.'; } b.disabled = false; };
    d.onclose = () => { f.clave.value = ''; res(!!Nube.session()); }; d.querySelector('[data-x]').onclick = () => d.close(); d.showModal(); f.usuario.focus(); }); }
};
const Nube = {
  SES: 'vg_account_session_v2', META: 'vg_cloud_meta_forjalma', DEV: 'vg_device_id', state: '', busy: null, clash: null, timer: 0,
  json(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } },
  put(k, v) { try { localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); } catch (e) { /* sin espacio */ } },
  session() { const s = this.json(this.SES); return s?.accessToken && s.refreshToken && s.userId ? s : null; },
  dev() { let d = ''; try { d = localStorage.getItem(this.DEV) || ''; } catch (e) { /* opcional */ } if (!d) { d = crypto.randomUUID?.() || Math.random().toString(36).slice(2); this.put(this.DEV, d); } return d; },
  hash(t) { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } return (a >>> 0).toString(36) + (b >>> 0).toString(36) + t.length; },
  fail(code, status) { const e = Error(code); e.code = code; e.status = status; e.nice = { invalid_credentials: 'Usuario o contraseña incorrectos.', invalid_username: 'Usuario o contraseña incorrectos.', too_many_attempts: 'Demasiados intentos. Espera 15 minutos.', email_not_confirmed: 'Primero confirma tu correo.', email_not_verified: 'Primero confirma tu correo.', profile_required: 'Falta elegir tu nombre de usuario. Hazlo en Duck Heist.', invalid_session: 'La sesión venció. Entra otra vez.', payload_too_large: 'La partida es demasiado grande para la nube.' }[code] || 'No se pudo completar. Intenta más tarde.'; return e; },
  async cfg() { if (this.c) return this.c; const r = await fetch('/velcore-cloud.json', { signal: AbortSignal.timeout(8000) }), c = await r.json(); if (!/^https:\/\//.test(c.supabaseUrl) || !c.anonKey) throw this.fail('sin_nube'); return this.c = { url: c.supabaseUrl.replace(/\/+$/, ''), key: c.anonKey }; },
  async ask(path, body, token, keep) {
    const c = await this.cfg(), t = JSON.stringify(body), r = await fetch(c.url + path, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: c.key, ...(token && { Authorization: 'Bearer ' + token }) }, body: t, keepalive: !!keep && t.length < 5e4, signal: AbortSignal.timeout(12000) });
    const j = await r.json().catch(() => ({})); if (!r.ok) throw this.fail(j.error_code || j.code || j.error || 'error', r.status); return j;
  },
  keep(j, name) { const u = j.user || j; if (!j.access_token || !j.refresh_token || !u.id) throw this.fail('error'); const s = { userId: u.id, email: u.email || '', username: name || '', accessToken: j.access_token, refreshToken: j.refresh_token, expiresAt: j.expires_at ? j.expires_at * 1000 : Date.now() + Math.max(60, j.expires_in || 3600) * 1000 }; this.put(this.SES, s); return s; },
  async login(user, pass) { user = user.trim(); if (!/^[A-Za-z0-9_]{3,20}$/.test(user)) throw Object.assign(Error(), { nice: 'Escribe tu nombre de usuario, no tu correo.' }); if (!pass) throw Object.assign(Error(), { nice: 'Escribe tu contraseña.' }); const j = await this.ask('/functions/v1/vg-login', { username: user, password: pass }); if (j.ok === false) throw this.fail(j.code); this.state = ''; return this.keep(j, j.username || user); },
  async fresh(force) { const s = this.session(); if (!s) throw this.fail('invalid_session'); if (!force && s.expiresAt - Date.now() > 9e4) return s; try { return this.keep(await this.ask('/auth/v1/token?grant_type=refresh_token', { refresh_token: s.refreshToken }), s.username); } catch (e) { const n = this.session(); if (n && n.accessToken !== s.accessToken) return n; throw e.status >= 400 && e.status < 500 ? this.fail('invalid_session', 401) : e; } },
  async rpc(name, body, keep) { const s = await this.fresh(), go = t => this.ask('/rest/v1/rpc/' + name, body, t, keep); try { return await go(s.accessToken); } catch (e) { if (e.status !== 401) throw e; return go((await this.fresh(true)).accessToken); } },
  meta() { const m = this.json(this.META); return m && typeof m.revision === 'number' ? m : null; },
  mark(uid, revision, txt) { this.put(this.META, { userId: uid, revision, hash: this.hash(txt), updatedAt: new Date().toISOString() }); },
  async up(uid, txt, rev, force, keep) { const r = await this.rpc('vg_auth_save_game_save', { p_game_slug: 'forjalma', p_expected_revision: rev, p_payload: { schemaVersion: 1, gameVersion: VERSION, savedAt: new Date().toISOString(), deviceId: this.dev(), storage: { [SAVE_KEY]: txt } }, p_device_id: this.dev(), p_force: !!force }, keep); if (r.ok) { this.mark(uid, r.revision, txt); this.clash = null; this.state = 'ok'; } return r; },
  /* Google: se entra en /entrar/ (sitio/codigo/entrar.js), que regresa aquí con la sesión puesta. Mientras no esté prendido en Supabase, no se ofrece */
  LUEGO: 'vg_ahora_no_forjalma', pide: false,
  google() { return this.g ??= (async () => { const c = await this.cfg(), r = await fetch(c.url + '/auth/v1/settings', { headers: { apikey: c.key }, signal: AbortSignal.timeout(8000) }); return r.ok && !!(await r.json()).external?.google; })().catch(() => { this.g = null; return false; }); },
  goGoogle() { if (worldScene && canAuto()) saveGame(true); location.assign('/entrar/?ir=1&volver=' + encodeURIComponent(location.pathname)); return new Promise(() => { }); },
  async init() { if (WEB && !this.session() && Date.now() - (+Store.get(this.LUEGO) || 0) > 2592e5 && await this.google()) this.pide = true; },
  async invita() { this.pide = false; this.put(this.LUEGO, String(Date.now())); if (await choose('Entra con Google y tu partida se guarda en tu cuenta. Así sigues donde te quedaste en cualquier aparato.', ['Entrar con Google', 'Ahora no']) === 0) return this.goGoogle(); },
  /* Compara lo de aquí con lo de la cuenta. Lo que no se puede decidir solo queda en `clash` y se pregunta en el título */
  sync(keep) { if (!WEB || !this.session()) return Promise.resolve(); clearTimeout(this.timer); return this.busy ||= this.work(keep).catch(e => { this.state = e.nice && e.code !== 'error' ? e.nice : 'Sin conexión: se guarda aquí y sube después.'; }).finally(() => { this.busy = null; }); },
  async work(keep) {
    const uid = this.session().userId, txt = Store.get(SAVE_KEY), mine = readSave(txt) ? txt : null, m = this.meta(), own = m?.userId === uid;
    if (own && mine && this.hash(mine) === m.hash && worldScene) { this.state = 'ok'; return; }
    if (own && mine && this.hash(mine) !== m.hash) { const r = await this.up(uid, mine, m.revision, false, keep); if (r.ok) return; if (r.code !== 'conflict') throw this.fail(r.code); return this.other(uid, mine, r); }
    const r = await this.rpc('vg_auth_load_game_save', { p_game_slug: 'forjalma' }); if (!r.ok && r.code !== 'not_found') throw this.fail(r.code);
    if (!r.ok) { if (!mine) { this.state = 'ok'; return; } if (m && !own) { this.clash = { uid, rev: 0, mine, txt: null }; this.state = 'Falta decidir qué hacer con esta partida.'; return; } const u = await this.up(uid, mine, 0, false, keep); if (!u.ok) throw this.fail(u.code); return; }
    return this.other(uid, mine, r, own);
  },
  other(uid, mine, r, own) {
    const txt = r.payload?.storage?.[SAVE_KEY]; if (typeof txt !== 'string' || !readSave(txt)) { this.state = 'La partida de tu cuenta no se pudo leer. No se cambió nada.'; return; }
    if (txt === mine) { this.mark(uid, r.revision, txt); this.state = 'ok'; return; }
    if ((!mine || own && this.hash(mine) === this.meta()?.hash) && !worldScene && mine === (readSave() ? Store.get(SAVE_KEY) : null)) { if (putSave(txt)) { this.mark(uid, r.revision, txt); this.state = 'ok'; } return; }
    this.clash = { uid, rev: r.revision, mine, txt }; this.state = 'Hay otra partida en tu cuenta. Elige con cuál sigues en la pantalla de título.'; if (worldScene) Toast.add('Tu cuenta tiene otra partida');
  },
  async settle() {                                     // en el título: pregunta con qué partida seguir
    const c = this.clash; if (!c || worldScene) return; const a = readSave(), b = c.txt && readSave(c.txt), txt = a && Store.get(SAVE_KEY);
    try {
      if (!b) { if (a && await choose(`Esta partida (${slim(a)}) se guardó con otra cuenta. ¿La subes a la tuya?`, ['No', 'Subirla a mi cuenta']) === 1) { const r = await this.up(c.uid, txt, 0); if (!r.ok) throw this.fail(r.code); } this.clash = null; return; }
      const k = a ? await choose(`En tu cuenta (${when(b.at)}): ${slim(b)}.\nAquí (${when(a.at)}): ${slim(a)}.\n¿Con cuál sigues? La otra queda en copias.`, ['La de mi cuenta', 'La de este aparato']) : 0; if (k < 0) return;
      if (k === 0) { if (putSave(c.txt)) { this.mark(c.uid, c.rev, c.txt); this.clash = null; this.state = 'ok'; } } else { Copias.add(c.txt, true); const r = await this.up(c.uid, txt, c.rev, false); if (r.code === 'conflict') { this.other(c.uid, txt, r); return say('Tu cuenta cambió otra vez. Vuelve a intentarlo.'); } if (!r.ok) throw this.fail(r.code); }
    } catch (e) { await say(e.nice || 'No hay conexión. Tu partida sigue a salvo en este aparato.'); }
  },
  later() { if (!WEB || !this.session() || this.clash) return; clearTimeout(this.timer); this.timer = setTimeout(() => this.sync(), 15000); },
  async menu() {                                       // desde Opciones
    if (!WEB) return say('La cuenta funciona cuando abres el juego desde velcoregames.com.'); let s = this.session();
    if (s && !s.username && await this.google()) return this.goGoogle();   // entró, pero le falta elegir su nombre
    if (!s) { if (await this.google()) { const k = await choose('Tu partida se guarda en la nube y te sigue a cualquier aparato. ¿Cómo quieres entrar?', ['Entrar con Google', 'Con usuario y contraseña', 'Ahora no']); if (k === 0) return this.goGoogle(); if (k !== 1) return; } if (!await Hoja.show()) return; await this.sync(); s = this.session(); await say(this.state === 'ok' ? `Hola, ${s.username}. Tu partida se guarda en tu cuenta y te sigue a cualquier aparato.` : this.state); return !worldScene; }
    const c = await choose(`Tu perfil: ${s.username || s.email}\n${s.username ? s.email + '\n' : ''}Sesión iniciada. ${this.state === 'ok' ? 'Tu partida está guardada en la nube.' : this.state || 'Todavía no se revisa.'}`, ['Guardar ahora', 'Cerrar sesión', 'Volver']);
    if (c === 0) { if (worldScene && canAuto()) saveGame(true); if (this.busy) await this.busy; await this.sync(); await say(this.state === 'ok' ? 'Listo. Tu partida está en tu cuenta.' : this.state); return !worldScene; }
    if (c === 1 && await choose('Se cierra en todos los juegos de Velcore de este navegador. Tu partida se queda aquí.', ['Volver', 'Cerrar sesión']) === 1) { await this.sync(); const t = this.session()?.accessToken; try { localStorage.removeItem(this.SES); } catch (e) { /* opcional */ } this.put(this.LUEGO, String(Date.now())); this.state = ''; this.clash = null; if (t) this.ask('/auth/v1/logout?scope=local', {}, t).catch(() => { }); await say('Sesión cerrada.'); }
  }
};
