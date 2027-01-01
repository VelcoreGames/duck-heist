/* ============================================================
   MÓDULO 16 · APARATO: instalar, sin internet, versión nueva,
   pantalla completa, vibración y botón Atrás de Android
   ============================================================ */
const VERSION = '{{VERSION}}';                         // la llena construir.js
const NUMERO = '{{NUMERO}}';                           // la que ve la gente: la misma en la PC, el celular y la app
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
  toggle() {
    if (!this.can) return; conDedo(() => { const no = () => Toast.add('Aquí no se puede usar pantalla completa'); OPTS.lleno = !this.on; saveOpts(); if (this.on) return document.exitFullscreen()?.catch?.(no); Mando.pedida = true; document.documentElement.requestFullscreen({ navigationUI: 'hide' })?.then?.(() => View.touch && screen.orientation?.lock?.('landscape')?.catch?.(() => { /* se juega igual */ }), no); });
  }
};
/* La app de Android abre el juego con ?app=N, su número; dura mientras siga abierta */
const APP_N = (() => {
  const u = new URL(location.href), n = u.searchParams.get('app'), K = 'forjalma.app'; let g = 0;
  try { if (/^\d{1,6}$/.test(n || '')) sessionStorage.setItem(K, n); g = +sessionStorage.getItem(K) || 0; } catch (e) { g = +n || 0; }
  if (n !== null && WEB) { u.searchParams.delete('app'); history.replaceState(history.state, '', u.pathname + u.search + u.hash); } return g;
})();
/* Dónde se juega: cada lugar enseña solo lo suyo. pc: computadora; cel: navegador del celular; app: la app de Android */
const LUGAR = APP_N ? 'app' : ANDROID || IPHONE ? 'cel' : 'pc';
const publicada = async () => (await fetch('version.json', { cache: 'no-store', signal: AbortSignal.timeout(8000) })).json();
const baja = a => conDedo(() => { const e = document.createElement('a'); e.href = 'descargas/' + a.archivo; e.download = a.archivo; e.click(); });
const App = {                                          // instalar el juego en el celular
  ev: null, on: false, pide: false,
  init() {
    this.on = !!APP_N || matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; if (!WEB) return;
    const u = new URL(location.href); if (u.searchParams.has('instalar')) { this.pide = this.can; u.searchParams.delete('instalar'); history.replaceState(history.state, '', u.pathname + u.search + u.hash); }
    addEventListener('beforeinstallprompt', e => { e.preventDefault(); this.ev = e; }); addEventListener('appinstalled', () => { this.ev = null; this.on = true; });
    navigator.serviceWorker?.register('sw.js').catch(() => { /* sin copia para jugar sin internet */ });
  },
  get can() { return WEB && !this.on && LUGAR === 'cel'; },
  async install() {
    if (IPHONE) return say(['En Safari, toca el botón Compartir y luego "Agregar a inicio".', 'Se abre como una app, sin las barras del navegador, y también sin internet. En iPhone la app guarda aparte: lleva tu partida con tu cuenta o con un archivo.']);
    let a = null; try { a = (await publicada()).app; } catch (e) { /* sin internet */ } const ev = this.ev, L = [...(a ? [[`Descargar la app ${a.nombre}`, 1]] : []), ...(ev ? [['Agregar desde el navegador', 2]] : []), ['Ahora no', 0]];
    if (L.length < 2) return say('Para instalar hace falta internet. Inténtalo otra vez en un momento.');
    const c = L[await choose('Forjalma en tu celular: con su icono, a pantalla completa y sin barras.', L.map(l => l[0]))]?.[1];
    if (c === 2) return conDedo(() => { this.ev = null; ev.prompt?.()?.catch?.(() => { }); });
    if (c === 1) { baja(a); await say(['Abre el archivo que se descargó y toca Instalar. Si Android pregunta, permite instalar desde tu navegador.', 'Si aquí juegas en Chrome, la app abre tu misma partida. Con otro navegador, llévala con tu cuenta o con un archivo.']); }
  }
};
const Nueva = {                                        // aviso de que ya se publicó otra versión, del juego o de la app
  v: null, n: '', app: null, asked: false, last: 0,
  async look() {
    if (!WEB || this.v || Date.now() - this.last < 6e4) return; this.last = Date.now();
    try {
      const p = await publicada(), v = p.web; let tried = ''; try { tried = sessionStorage.getItem('forjalma.version') || ''; } catch (e) { /* opcional */ }
      this.app = APP_N && p.app && APP_N < p.app.codigo ? p.app : null; if (typeof v === 'string' && v && v !== VERSION && v !== tried) { this.n = p.version || ''; this.v = v; }
    } catch (e) { /* sin internet: se revisa después */ }
  },
  get dice() { return this.n && this.n !== NUMERO ? `Versión ${this.n}: actualizar` : 'Versión nueva: actualizar'; },
  go() { try { sessionStorage.setItem('forjalma.version', this.v); } catch (e) { /* opcional */ } location.reload(); },
  /* la app pide actualizarse cada vez que se abre, hasta que se instale la nueva */
  async pide() {
    this.asked = true; const a = this.app; if (await choose(`Actualiza la app: ya salió la versión ${a.nombre}. Se instala encima de la que tienes y tu partida se queda como está.`, [`Descargar la ${a.nombre}`, 'Más tarde']) !== 0) return;
    baja(a); await say('Abre el archivo que se descargó y toca Actualizar.');
  }
};
/* Atrás de Android: hace lo mismo que B; en el título sale. Se gasta un paso extra del historial, que se repone al siguiente toque */
const Atras = {
  on: false, tap: false, quit: false, get put() { return history.state?.fj === 1; },
  init() { if (!ANDROID || !WEB) return; this.on = true; addEventListener('pointerup', () => this.tap = true, true); addEventListener('popstate', () => { if (this.quit) { this.quit = false; return; } this.tap = false; if (Hoja.open) return Hoja.close(); Input.press('b', 'key'); Input.release('b'); }); },
  look() { if (!this.on || this.quit) return; if (Scenes.length === 1 && top_() instanceof TitleScene) { if (this.put) { this.quit = true; history.back(); } } else if (this.tap && !this.put) history.pushState({ fj: 1 }, ''); }
};

/* ---------- Partida y copias ---------- */
const slim = s => `${s.name} · ${fmtTime(s.time)} · ${Object.keys(s.orbes).length} orbes`;
const when = t => { const d = new Date(t), n = new Date(), h = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; return d.toDateString() === n.toDateString() ? `hoy ${h}` : `${d.getDate()}/${d.getMonth() + 1} ${h}`; };
class CopiesScene {
  constructor() { this.mk(); }
  mk() { const have = !!readSave(); this.copies = Copias.read(); this.list = new List({ items: [{ n: 'Guardar en un archivo', f: 'out', off: !have, why: 'Todavía no hay partida que guardar' }, { n: 'Traer de un archivo', f: 'in' }, ...this.copies.map(c => ({ n: slim(c.s), r: when(c.at), c }))], cur: this.list?.cur || 0, onPick: it => this.pick(it), onBack: () => this.done(), render: (it, x, y, w, h, sel) => { if (sel) { fila(x, y, w, h); cursor(x + 3, y + (h - 11) / 2); } const ty = y + (h - 11) / 2, rw = it.r ? textW(it.r) + 10 : 0; text(fit(it.n, w - 20 - rw), x + 12, ty, it.off ? '#a8a498' : INK); if (it.r) textR(it.r, x + w - 6, ty, '#e0a060', SH_D); } }); }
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
  draw() { menuBg('Partida y copias', '#5c6880', 'partida'); backBtn(this); const w = Math.min(View.W - 10, 320), x = (View.W - w) / 2, h = View.H - 24 - 46; win(x, 22, w, h); this.list.rh = 20; this.list.draw(x + 7, 29, w - 14, h - 14); if (!this.copies.length) textC('Aquí aparecerán las copias.', View.W / 2, 78, '#888878', SH_D); const y = View.H - 43; win(x, y, w, 40); wrap(['El archivo sirve para llevar la partida a otro aparato.', 'Elige una partida que hayas guardado en un archivo.'][this.list.cur] || 'Copia que el juego hizo solo. Elígela para volver a ese momento.', w - 20).slice(0, 2).forEach((l, i) => text(l, x + 10, y + 7 + i * 12)); }
}
