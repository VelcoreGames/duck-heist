/* ============================================================
   MÓDULO 1 · NÚCLEO: utilidades, vista, entrada y escenas
   ============================================================ */
const TILE = 16;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const RND = { f: Math.random };                       // fuente de azar sustituible en pruebas
const rnd = () => RND.f();
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = a => a[Math.floor(rnd() * a.length)];
const chance = p => rnd() * 100 < p;
const wpick = tbl => {                                // elección ponderada {clave:peso}
  let s = 0; for (const k in tbl) s += tbl[k];
  let r = rnd() * s; for (const k in tbl) { r -= tbl[k]; if (r <= 0) return k; }
  return Object.keys(tbl)[0];
};
const hash2 = (x, y, s = 0) => {                      // ruido determinista 0..1 para texturas
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
};
const mulberry = a => () => {
  a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296;
};
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); return c; };
const _rgb = {};
const rgb = h => _rgb[h] || (_rgb[h] = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
const hex = a => '#' + a.map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return hex([0, 1, 2].map(i => lerp(x[i], y[i], t))); };
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };

/* ---------- Vista: resolución lógica adaptable ---------- */
const View = {
  W: 320, H: 180, sl: 0, sr: 0, ox: 0, cv: null, cx: null, touch: false, portrait: false,
  init() {
    this.cv = document.getElementById('game');
    this.cx = this.cv.getContext('2d');
    const coarse = matchMedia('(pointer:coarse)');
    this.setTouch(coarse.matches);
    coarse.addEventListener?.('change', e => this.setTouch(e.matches));
    addEventListener('touchstart', () => { if (!this.touch) this.setTouch(true); }, { passive: true });
    new ResizeObserver(() => this.resize()).observe(document.getElementById('stage'));
    addEventListener('resize', () => this.resize());
    this.resize();
  },
  setTouch(v) { this.touch = v; document.body.classList.toggle('touch', v); this.resize(); },
  resize() {
    const st = document.getElementById('stage'); if (!st || !this.cv) return;
    const dpr = window.devicePixelRatio || 1;
    let w = st.clientWidth * dpr, h = st.clientHeight * dpr;
    if (w < 40 || h < 40) return;
    let s = Math.min(w / 240, h / 172);
    if (s >= 2) s = (dpr >= 2 && s >= 3) ? Math.floor(s * 4) / 4 : Math.floor(s);
    if (s > 6) s = Math.floor(s / 2) * 2;
    s = Math.max(s, w / 480);
    /* Llena la pantalla: lo que sobra de un cuadro se reparte y se corta en las orillas. Solo una ventana larguísima deja franjas */
    let W = Math.ceil(w / s - .01), H = Math.ceil(h / s - .01); H = Math.min(H, Math.round(W * 1.4)); W = Math.min(W, Math.round(H * 2.5)); W += W & 1;
    /* Lo que tapa la cámara del celular acostado, en unidades del juego */
    const o = getComputedStyle(document.getElementById('orilla')), q = v => Math.ceil((parseFloat(v) || 0) * dpr / s); this.sl = q(o.paddingLeft); this.sr = q(o.paddingRight);
    this.W = W; this.H = H; this.portrait = H > W * .95;
    /* El lienzo lleva al menos 2 pixeles por unidad. Si la pantalla no da un múltiplo exacto, se pinta de más y el navegador lo reduce parejo */
    const e = s >= 2 && s % 2 === 0, k = this.k = e || s < 2 ? 2 : Math.ceil(s / 2) * 2; this.cv.width = W * k; this.cv.height = H * k; this.cv.style.imageRendering = e ? '' : 'auto';
    /* La escena siempre se pinta a 2 pixeles por unidad; si hace falta más, se amplía una sola vez al final del cuadro */
    this.fin = this.cv.getContext('2d'); if (k > 2) { const b = document.createElement('canvas'); b.width = W * 2; b.height = H * 2; this.buf = b; this.cx = b.getContext('2d'); } else { this.buf = null; this.cx = this.fin; }
    this.cx.setTransform(2, 0, 0, 2, 0, 0);
    this.cv.style.width = (W * s / dpr) + 'px'; this.cv.style.height = (H * s / dpr) + 'px';
    this.cx.imageSmoothingEnabled = false;
  },
  /* Dibuja dentro de lo que no tapa la cámara; el fondo sí llega a la orilla */
  dentro(fn) { const { sl, sr, W } = this; if (!sl && !sr) return fn(); this.cx.save(); this.cx.translate(sl, 0); this.ox = sl; this.W = W - sl - sr; fn(); this.W = W; this.ox = 0; this.cx.restore(); },
  mostrar() { if (this.buf) { this.fin.imageSmoothingEnabled = false; this.fin.drawImage(this.buf, 0, 0, this.cv.width, this.cv.height); } }
};

/* ---------- Pila de escenas y tiempo ---------- */
const Scenes = [];
let Zones = [];
const Clock = { t: 0, frame: 0, speed: 1, timers: [] };
const top_ = () => Scenes[Scenes.length - 1];
function run(scene) {                                 // muestra una escena y espera su resultado
  return new Promise(res => {
    scene.done = v => { const i = Scenes.indexOf(scene); if (i >= 0) { Scenes.splice(i, 1); scene.leave?.(); res(v); } };
    Scenes.push(scene); scene.enter?.();
  });
}
const wait = ms => new Promise(r => Clock.timers.push({ t: ms, r }));
const tween = (ms, fn) => new Promise(r => { fn(0); Clock.timers.push({ t: ms, d: ms, fn, r }); });
const zone = (x, y, w, h, tap, hover) => Zones.push({ x: x + View.ox, y, w, h, tap, hover });
const Fade = { a: 0, c: '#000000' };
const fadeOut = (ms = 260, c = '#000000') => { Fade.c = c; return tween(ms, t => Fade.a = t); };
const fadeIn = (ms = 260) => tween(ms, t => Fade.a = 1 - t);

/* ---------- Entrada: teclado, ratón y controles táctiles ---------- */
const Input = {
  held: {}, rep: { a: null, t: 0 }, finger: false, padOn: false, padB: {},
  map: {
    ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
    KeyZ: 'a', Enter: 'a', NumpadEnter: 'a', Space: 'a', KeyX: 'b', Escape: 'b', Backspace: 'b', ShiftLeft: 'run', ShiftRight: 'run', KeyM: 'mute', KeyF: 'full', KeyQ: 'auto'
  },
  clear() { this.held = {}; this.rep.a = null; },
  init() {
    addEventListener('keydown', e => {
      if (Hoja.open) return; const sc = top_();
      if (sc?.char && (e.key.length === 1 || e.key === 'Backspace' || e.key === 'Enter') && !e.ctrlKey && !e.metaKey) {
        if (sc.char(e.key)) { e.preventDefault(); return; }
      }
      const n = /^(?:Digit|Numpad)([1-9])$/.exec(e.code)?.[1]; if (n && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && Fade.a < .5 && sc?.num?.(+n)) { e.preventDefault(); AudioSys.unlock(); return; }
      const a = this.map[e.code]; if (!a || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault(); AudioSys.unlock();
      if (e.repeat) return;
      if (a === 'mute') { AudioSys.toggle(); return; }
      if (a === 'full') { Full.toggle(); return; }
      this.press(a, 'key');
    });
    addEventListener('keyup', e => { const a = this.map[e.code]; if (a) this.release(a); });
    addEventListener('blur', () => this.clear());
    addEventListener('pointerdown', e => { if (e.pointerType === 'touch') this.finger = true; }, true); for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, () => this.finger = false, true);
    const cv = View.cv, pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * View.W, (e.clientY - r.top) / r.height * View.H]; };
    const find = (x, y) => { for (let i = Zones.length - 1; i >= 0; i--) { const z = Zones[i]; if (x >= z.x && y >= z.y && x < z.x + z.w && y < z.y + z.h) return z; } };
    cv.addEventListener('pointerdown', e => {
      e.preventDefault(); AudioSys.unlock(); if (Fade.a > .5) return;
      const [x, y] = pos(e), z = find(x, y);
      if (z) { z.hover?.(); z.tap?.(x, y); this.jala = z.drag; if (z.drag) cv.setPointerCapture?.(e.pointerId); } else top_()?.tap?.(x, y);
    });
    for (const ev of ['pointerup', 'pointercancel']) cv.addEventListener(ev, () => this.jala = null);
    cv.addEventListener('pointermove', e => { if (this.jala) return this.jala(...pos(e)); if (e.pointerType !== 'mouse') return; const [x, y] = pos(e), z = find(x, y); z?.hover?.(); cv.style.cursor = z?.tap ? 'pointer' : 'default'; });
    cv.addEventListener('wheel', e => { e.preventDefault(); const n = performance.now(); if (n - (this.wt || 0) < 70) return; this.wt = n; top_()?.key?.(e.deltaY > 0 ? 'down' : 'up', 'wheel'); }, { passive: false });
    cv.addEventListener('contextmenu', e => { e.preventDefault(); this.press('b', 'key'); this.release('b'); });
    this.pads();
  },
  pads() {
    const pad = document.getElementById('dpad'), nub = {};
    pad.querySelectorAll('[data-d]').forEach(n => nub[n.dataset.d] = n);
    let cur = null;
    const set = d => { if (d === cur) return; if (cur) { this.release(cur); nub[cur].classList.remove('on'); } cur = d; if (d) { nub[d].classList.add('on'); this.press(d, 'touch'); } };
    const mv = e => {
      const r = pad.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
      if (Math.hypot(x, y) < r.width * .09) return;
      set(Math.abs(x) > Math.abs(y) ? (x < 0 ? 'left' : 'right') : (y < 0 ? 'up' : 'down'));
    };
    pad.addEventListener('pointerdown', e => { e.preventDefault(); AudioSys.unlock(); pad.setPointerCapture(e.pointerId); mv(e); });
    pad.addEventListener('pointermove', e => { if (pad.hasPointerCapture(e.pointerId)) mv(e); });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(ev, () => set(null));
    document.querySelectorAll('[data-b]').forEach(b => {
      const a = b.dataset.b;
      b.addEventListener('pointerdown', e => { e.preventDefault(); AudioSys.unlock(); b.classList.add('on'); this.press(a, 'touch'); });
      for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, () => { b.classList.remove('on'); this.release(a); });
    });
    document.getElementById('controls').addEventListener('contextmenu', e => e.preventDefault()); Mando.init();
  },
  press(a, src) {
    this.held[a] = src; if (a === 'b' && (src === 'touch' || src === 'pad')) this.held.run = src;
    if (a in DIRS) this.rep = { a, t: 330 };
    if (Fade.a > .5) return;
    top_()?.key?.(a, src);
  },
  release(a) { delete this.held[a]; if (a === 'b') delete this.held.run; if (this.rep.a === a) this.rep.a = null; },
  /* Control de consola con el acomodo estándar: palanca o cruceta, A acepta, B vuelve o corre, X, Y o Start abren el menú, gatillos corren */
  padNow() { try { return [...(navigator.getGamepads?.() || [])].find(g => g?.connected && g.mapping === 'standard'); } catch (e) { return null; } },
  pad() {
    const g = this.padNow(), now = {}; if (!g && !this.padOn) return;
    if (g && !document.hidden && !Hoja.open) { const on = i => g.buttons[i]?.pressed || g.buttons[i]?.value > .6, [x = 0, y = 0] = g.axes, far = Math.max(Math.abs(x), Math.abs(y)) > .5, h = Math.abs(x) > Math.abs(y); Object.assign(now, { a: on(0), b: on(1), menu: on(2) || on(3) || on(9), run: on(6) || on(7), up: on(12) || far && !h && y < 0, down: on(13) || far && !h && y > 0, left: on(14) || far && h && x < 0, right: on(15) || far && h && x > 0 }); }
    if (!!g !== this.padOn) { this.padOn = !!g; Toast.add(g ? 'Control conectado' : 'Control desconectado'); }
    for (const a of ['up', 'down', 'left', 'right', 'a', 'b', 'menu', 'run']) if (!!now[a] !== !!this.padB[a]) { this.padB[a] = !!now[a]; if (now[a]) { AudioSys.unlock(); this.press(a, 'pad'); } else this.release(a); }
  },
  update(dt) {
    this.pad(); if (this.rep.a && this.held[this.rep.a] && (this.held[this.rep.a] !== 'touch' || Mando.en === 'mundo')) { this.rep.t -= dt; if (this.rep.t <= 0) { this.rep.t = 95; if (Fade.a < .5) top_()?.key?.(this.rep.a, 'repeat'); } }
  },
  dir() { for (const d of ['up', 'down', 'left', 'right']) if (this.held[d] && this.rep.a === d) return d; for (const d in DIRS) if (this.held[d]) return d; return null; }
};

/* ---------- Controles del celular: cuándo salen y qué dicen ---------- */
const Mando = {
  en: null, dice: '',
  letra(b, s, k, z = 1.9) { const c = bigText(s, k, ['#fff8e8', '#ffe8b0', '#ffd890'], '#1c0a14'); c.style.width = `calc(${c.width / k * z}*var(--u))`; b.replaceChildren(c); },
  init() {
    const $ = id => document.getElementById(id); this.usar = $('usar'); this.letra($('ba'), 'A', 5, 4); this.letra($('bb'), 'B', 4, 2.8); this.letra($('menu'), 'MENÚ', 2);
    const g = document.querySelector('#gira button'); g.hidden = !Full.can; g.addEventListener('click', () => this.llena());
    /* pantalla completa con el primer toque, donde el navegador lo permite; quien la quita en Opciones, así se queda siempre */
    addEventListener('touchend', () => { if (!this.pedida && OPTS.lleno && View.touch && Full.can && !Full.on) this.llena(); }, true);
  },
  llena() { this.pedida = true; document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape')).catch(() => { /* se juega igual */ }); },
  mira() {
    const s = top_(), en = s instanceof WorldScene && !s.busy ? 'mundo' : s instanceof TitleScene ? 'titulo' : 'otro'; if (en !== this.en) document.body.dataset.en = this.en = en;
    if (!View.touch || en !== 'mundo' || s.p.mv) return; const d = s.enfrente(); if (d === this.dice) return; this.dice = d; this.usar.hidden = !d; if (d) { this.usar.setAttribute('aria-label', d); this.letra(this.usar, d, 2); }
  }
};
