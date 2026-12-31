/* ============================================================
   MÓDULO 16 · APARATO: instalar, sin internet, versión nueva,
   pantalla completa, vibración y botón Atrás de Android
   ============================================================ */
const VERSION = '{{VERSION}}';                         // la llena construir.js
const UA = navigator.userAgent, ANDROID = /Android/i.test(UA), IPHONE = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1);
const WEB = location.protocol.startsWith('http');      // abierto como archivo no hay instalación, copia ni cuenta
const calmo = () => OPTS.calm;

/* Instalar, pantalla completa, archivos y compartir solo se permiten al levantar el dedo; el juego responde al ponerlo */
const conDedo = fn => { if (!Input.finger) return fn(); addEventListener('touchend', () => fn(), { once: true, capture: true }); };

function buzz(ms, k = .5) {                            // vibra el teléfono o el control
  if (!OPTS.vib) return; try { if (View.touch) navigator.vibrate?.(ms); if (Input.padOn) Input.padNow()?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms * 2, strongMagnitude: k, weakMagnitude: k })?.catch?.(() => { }); } catch (e) { /* sin vibración */ }
}
const Full = {
  get can() { return !!document.documentElement.requestFullscreen && document.fullscreenEnabled && !App.on; }, get on() { return !!document.fullscreenElement; },
  toggle() { if (!this.can) return; conDedo(() => { const p = this.on ? document.exitFullscreen() : document.documentElement.requestFullscreen({ navigationUI: 'hide' }); p?.catch?.(() => Toast.add('Aquí no se puede usar pantalla completa')); }); }
};
const App = {                                          // instalar el juego como app
  ev: null, on: false,
  init() {
    this.on = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; if (!WEB) return;
    addEventListener('beforeinstallprompt', e => { e.preventDefault(); this.ev = e; }); addEventListener('appinstalled', () => { this.ev = null; this.on = true; });
    navigator.serviceWorker?.register('sw.js').catch(() => { /* sin copia para jugar sin internet */ });
  },
  get can() { return WEB && !this.on && !!(this.ev || IPHONE); },
  async install() {
    if (this.ev) return conDedo(() => { const e = this.ev; this.ev = null; e?.prompt?.()?.catch?.(() => { }); });
    await say(['En Safari, toca el botón Compartir y luego "Agregar a inicio".', 'Se abre como una app, sin las barras del navegador, y también sin internet. En iPhone la app guarda aparte: lleva tu partida con tu cuenta o con un archivo.']);
  }
};
const Nueva = {                                        // aviso de que ya se publicó otra versión
  v: null, last: 0,
  async look() {
    if (!WEB || this.v || Date.now() - this.last < 6e4) return; this.last = Date.now();
    try { const r = await fetch('version.json', { cache: 'no-store', signal: AbortSignal.timeout(8000) }), v = (await r.json()).web; let tried = ''; try { tried = sessionStorage.getItem('forjalma.version') || ''; } catch (e) { /* opcional */ } if (typeof v === 'string' && v && v !== VERSION && v !== tried) this.v = v; } catch (e) { /* sin internet: se revisa después */ }
  },
  go() { try { sessionStorage.setItem('forjalma.version', this.v); } catch (e) { /* opcional */ } location.reload(); }
};
/* Atrás de Android: hace lo mismo que B; en el título sale. Se gasta un paso extra del historial, que se repone al siguiente toque */
const Atras = {
  on: false, tap: false, quit: false, get put() { return history.state?.fj === 1; },
  init() { if (!ANDROID || !WEB) return; this.on = true; addEventListener('pointerup', () => this.tap = true, true); addEventListener('popstate', () => { if (this.quit) { this.quit = false; return; } this.tap = false; if (Hoja.open) return Hoja.close(); Input.press('b', 'key'); Input.release('b'); }); },
  look() { if (!this.on || this.quit) return; if (Scenes.length === 1 && top_() instanceof TitleScene) { if (this.put) { this.quit = true; history.back(); } } else if (this.tap && !this.put) history.pushState({ fj: 1 }, ''); }
};

/* ---------- Partida y copias ---------- */
const slim = s => `${s.name} · ${fmtTime(s.time)} · ${s.emb.filter(Boolean).length} emblemas`;
const when = t => { const d = new Date(t), n = new Date(), h = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; return d.toDateString() === n.toDateString() ? `hoy ${h}` : `${d.getDate()}/${d.getMonth() + 1} ${h}`; };
class CopiesScene {
  constructor() { this.mk(); }
  mk() { const have = !!readSave(); this.copies = Copias.read(); this.list = new List({ items: [{ n: 'Guardar en un archivo', f: 'out', off: !have, why: 'Todavía no hay partida que guardar' }, { n: 'Traer de un archivo', f: 'in' }, ...this.copies.map(c => ({ n: slim(c.s), r: when(c.at), c }))], cur: this.list?.cur || 0, onPick: it => this.pick(it), onBack: () => this.done(), render: (it, x, y, w, h, sel) => { if (sel) { box(x, y, w, h, '#e8dcae'); cursor(x + 3, y + (h - 11) / 2); } const ty = y + (h - 11) / 2, rw = it.r ? textW(it.r) + 10 : 0; text(fit(it.n, w - 20 - rw), x + 12, ty, it.off ? '#a8a498' : INK); if (it.r) textR(it.r, x + w - 6, ty, '#a05020', SH_D); } }); }
  key(a) { this.list.key(a); }
  async pick(it) {
    if (it.f === 'out') { if (worldScene && canAuto()) saveGame(true); const txt = Store.get(SAVE_KEY), s = readSave(txt); if (s) conDedo(() => this.out(txt, s)); return; }
    if (it.f === 'in') return conDedo(() => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json,text/plain'; i.onchange = async () => { const f = i.files[0]; if (!f) return; const txt = f.size < 4e6 ? await f.text() : '', s = readSave(txt); if (!s) { sfx('deny'); return say('Ese archivo no es una partida de Forjalma.'); } this.use(txt, s); }; this.input = i; i.click(); });
    this.use(it.c.t, it.c.s);
  }
  async out(txt, s) {
    const n = `forjalma-${s.name.replace(/[^\wáéíóúüñ-]+/gi, '_')}-${new Date().toISOString().slice(0, 10)}.json`, f = new File([txt], n, { type: 'application/json' });
    if (View.touch && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return Toast.add('Partida compartida'); } catch (e) { if (e.name === 'AbortError') return; } }
    const u = URL.createObjectURL(f), a = document.createElement('a'); a.href = u; a.download = n; a.click(); setTimeout(() => URL.revokeObjectURL(u), 2e4); sfx('save'); Toast.add('Archivo guardado');
  }
  async use(txt, s) { if (await choose(`¿Seguir con ${slim(s)}? La partida de ahora se queda en la lista de copias.`, ['Volver', 'Seguir con esta']) !== 1) return; if (worldScene && canAuto()) saveGame(true); if (!putSave(txt)) return say('Este navegador no deja guardar.'); sfx('save'); this.done('quit'); }
  draw() { menuBg('Partida y copias', '#5c6880'); backBtn(this); const w = Math.min(View.W - 10, 320), x = (View.W - w) / 2, h = View.H - 24 - 46; win(x, 22, w, h); this.list.rh = 20; this.list.draw(x + 7, 29, w - 14, h - 14); if (!this.copies.length) textC('Aquí aparecerán las copias.', View.W / 2, 78, '#888878', SH_D); const y = View.H - 43; win(x, y, w, 40); wrap(['El archivo sirve para llevar la partida a otro aparato.', 'Elige una partida que hayas guardado en un archivo.'][this.list.cur] || 'Copia que el juego hizo solo. Elígela para volver a ese momento.', w - 20).slice(0, 2).forEach((l, i) => text(l, x + 10, y + 7 + i * 12)); }
}
