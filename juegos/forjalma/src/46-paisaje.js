/* ============================================================
   MÓDULO 46 · PAISAJE: lo que se oye en cada lugar.
   · CAMAS: ruido continuo filtrado (viento, mar, fuego...). Entran y salen
     despacio, y el agua y el fuego suenan según qué tan cerca estén.
   · SUELTOS: sonidos de un momento (una gota, un perro, una puerta).
   Todo se hace aquí mismo, sin archivos, y sale por su propio volumen (AudioSys.ag).
   ============================================================ */
/* la hora de Zaah sale del tiempo jugado: 14 minutos por día */
const CICLO = 14 * 6e4;
const Hora = {
  t() { const v = (G.time || 0) + (G.flags.hora0 || 0); return (v % CICLO + CICLO) % CICLO / CICLO; },
  oscuro() { const t = this.t(); return t < .55 ? 0 : t < .65 ? (t - .55) * 10 : t < .93 ? 1 : (1 - t) / .07; },
  noche() { const t = this.t(); return t >= .62 && t < .96; },
  ocaso() { const t = this.t(); return t >= .55 && t < .65; },
  /* lleva el reloj a una parte del día (0 a 1) */
  pon(t) { G.flags.hora0 = Math.ceil((t * CICLO - (G.time || 0) % CICLO + CICLO * 2) % CICLO); },
  amanece() { this.pon(0); },
  _t: {},
  tinta(N, z) {
    if (!AFUERA.has(z)) return N; const k = Math.round(this.oscuro() * 8), o = this.ocaso() ? 1 : 0; if (!k) return N;
    return this._t[z + k + o + N] ??= [mix(mix(N[0], '#98a4d4', k * .04), '#f09860', o * .14), mix(mix(N[1], '#10142e', k * .068), '#a04838', o * .16)];
  }
};

const CAMAS = {
  /* [filtro, frecuencia, Q, vaivén de frecuencia [Hz, cuánto], vaivén de fuerza [Hz, cuánto], ruido] */
  viento: [['bandpass', 380, .7, [.07, 190], [.11, .45], 'g', 2.2], ['bandpass', 860, 7, [.05, 260], [.083, .9], 'g', 1.1]],
  hojas: [['bandpass', 3200, .5, [.09, 700], [.17, .7], 'r', 1.2]],
  mar: [['lowpass', 520, .4, [.1, 220], [.1, .75], 'g', 1.5], ['bandpass', 2600, .5, [.1, 500], [.1, .95], 'r', .2]],
  agua: [['bandpass', 1100, .8, [.31, 160], [.4, .2], 'r', .8]],
  fuego: [['lowpass', 260, .5, [2.3, 60], [3.1, .3], 'g', 1.5], ['bandpass', 1500, .6, [.7, 300], [5.3, .5], 'r', .1]],
  lava: [['lowpass', 120, 1.2, [.13, 40], [.21, .4], 'g', 1.7], ['bandpass', 420, 1, [.3, 90], [.27, .6], 'g', .8]],
  hondo: [['lowpass', 170, .8, [.04, 50], [.06, .35], 'g', 1.2], ['bandpass', 330, 4, [.05, 60], [.07, .6], 'g', 1]],
  murmullo: [['bandpass', 420, 3.2, [1.7, 90], [3.3, .75], 'r', 1.5], ['bandpass', 1050, 4, [1.1, 220], [4.6, .9], 'r', .7], ['bandpass', 600, 4, [.6, 120], [2.3, .9], 'r', 1.1]],
  maquina: [['lowpass', 150, 2, [.9, 30], [.9, .8], 'g', 1.7], ['bandpass', 2400, 3, [.9, 400], [1.8, .95], 'r', .3]]
};
/* un nodo por sonido: cerca o lejos, izquierda o derecha. En los sitios huecos además rebota */
const SUELTO = {
  gota: (A, t) => { const f = 900 + Math.random() * 900; A.tone(f, t, .09, { tri: 1, v: .3, slide: f * 1.7 }); A.tone(f * .5, t + .05, .16, { tri: 1, v: .1, slide: f * .7 }); },
  chispa: (A, t) => { for (let i = 0, n = 1 + Math.random() * 4; i < n; i++) A.hiss(t + Math.random() * .3, .02 + Math.random() * .03, { v: .16, f: 2400 + Math.random() * 3000, type: 'bandpass', q: 2 }); },
  perro: (A, t) => { for (let i = 0, n = 2 + Math.random() * 3; i < n; i++) { const s = t + i * (.26 + Math.random() * .1); A.tone(420, s, .11, { w: 1, v: .1, slide: 230 }); A.hiss(s, .1, { v: .09, f: 900, type: 'bandpass', q: 2, slide: 500 }); } },
  martillo: (A, t) => { for (let i = 0; i < 3; i++) { const s = t + i * .62; A.tone(1720, s, .34, { w: 0, v: .045 }); A.tone(2490, s, .2, { w: 0, v: .022 }); A.hiss(s, .03, { v: .12, f: 3200 }); } },
  postigo: (A, t) => { A.hiss(t, .09, { v: .22, f: 500, type: 'lowpass' }); A.tone(120, t, .1, { tri: 1, v: .2, slide: 70 }); A.hiss(t + .3, .07, { v: .12, f: 420, type: 'lowpass' }); },
  tos: (A, t) => { for (let i = 0; i < 2; i++) A.hiss(t + i * .24, .13, { v: .14, f: 720, type: 'bandpass', q: 2.4, slide: 420 }); },
  grillo: (A, t) => { const f = 4100 + Math.random() * 500; for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) A.tone(f, t + j * .42 + i * .034, .022, { tri: 1, v: .045 }); },
  lechuza: (A, t) => { A.tone(392, t, .22, { tri: 1, v: .14, a: .05, slide: 372 }); A.tone(392, t + .42, .6, { tri: 1, v: .15, a: .07, slide: 340 }); },
  rama: (A, t) => { A.hiss(t, .035, { v: .22, f: 1700, type: 'bandpass' }); A.hiss(t + .07, .05, { v: .1, f: 900, type: 'bandpass' }); },
  gaviota: (A, t) => { for (let i = 0; i < 3; i++) A.tone(1250, t + i * .32, .24, { w: 1, v: .03, a: .04, slide: 820 }); },
  cuerda: (A, t) => { A.tone(92, t, .7, { w: 0, v: .05, a: .2, slide: 128 }); A.hiss(t + .1, .6, { v: .05, f: 420, type: 'bandpass', q: 7, slide: 640 }); },
  trueno: (A, t) => { A.hiss(t, 2.6, { v: .5, f: 190, type: 'lowpass', slide: 60 }); A.hiss(t + .5, 2.2, { v: .3, f: 120, type: 'lowpass', slide: 45 }); },
  hielo: (A, t) => { A.tone(1900, t, .09, { w: 0, v: .05, slide: 600 }); A.hiss(t, .16, { v: .12, f: 3600, type: 'bandpass', slide: 900 }); A.tone(210, t + .05, .7, { tri: 1, v: .12, slide: 90 }); },
  piedra: (A, t) => { for (let i = 0; i < 5; i++) A.hiss(t + i * .11 * (1 - i * .09), .035, { v: .2 - i * .03, f: 1100 + i * 190, type: 'bandpass', q: 2 }); },
  aleteo: (A, t) => { for (let i = 0; i < 8; i++) A.hiss(t + i * .06, .035, { v: .08, f: 1500 + i * 90, type: 'bandpass' }); },
  cadena: (A, t) => { for (let i = 0; i < 7; i++) A.tone(1500 + (i * 577) % 900, t + i * .085, .07, { w: 0, v: .03 }); A.hiss(t, .5, { v: .04, f: 5200 }); },
  susurro: (A, t) => { for (let i = 0; i < 5; i++) A.hiss(t + i * .19, .14, { v: .07, f: 2100 + (i * 733) % 1900, type: 'bandpass', q: 3, slide: 1500 + (i * 419) % 1700 }); },
  burbuja: (A, t) => { for (let i = 0; i < 4; i++) A.tone(110 + Math.random() * 70, t + i * .13 * (1 + Math.random()), .1, { tri: 1, v: .26, slide: 260 }); },
  vapor: (A, t) => A.hiss(t, 1.1, { v: .12, f: 3000, type: 'bandpass', slide: 6200, q: .8 }),
  tumbo: (A, t) => { A.tone(62, t, .5, { tri: 1, v: .4, slide: 34 }); A.hiss(t, .35, { v: .2, f: 200, type: 'lowpass' }); },
  canto: (A, t) => { [[220, 0], [261.6, 1.1], [246.9, 2.2], [220, 3.3]].forEach(([f, d]) => { A.tone(f, t + d, 1.5, { tri: 1, v: .05, a: .4 }); A.tone(f * 1.5, t + d, 1.5, { tri: 1, v: .02, a: .5 }); }); },
  llanto: (A, t) => { A.tone(520, t, .5, { tri: 1, v: .035, a: .15, slide: 440 }); A.tone(500, t + .7, .7, { tri: 1, v: .03, a: .2, slide: 390 }); }
};
/* c: camas; s: sueltos [cuál, cada cuántos segundos, fuerza]; n: lo que se suma de noche; eco: 1 si rebota */
const LUGAR_S = {
  pueblo: { c: { viento: .3, murmullo: .3 }, s: [['martillo', 17, .5], ['perro', 24, .5], ['postigo', 20, .6], ['tos', 26, .5]], n: { c: { viento: .42 }, s: [['grillo', 5, .6], ['perro', 30, .35], ['postigo', 26, .5], ['llanto', 48, .6]] } },
  pradera: { c: { viento: .62, hojas: .2 }, s: [['rama', 16, .4], ['aleteo', 22, .5]], n: { c: { viento: .5 }, s: [['grillo', 3.5, .7], ['lechuza', 22, .5]] } },
  bosque: { c: { hojas: .6, viento: .26 }, s: [['rama', 9, .7], ['aleteo', 14, .7]], n: { c: { hojas: .4, viento: .3 }, s: [['lechuza', 12, .7], ['grillo', 5, .5], ['rama', 12, .8], ['susurro', 34, .6]] } },
  volcan: { c: { lava: .5, viento: .34 }, s: [['vapor', 12, .5], ['piedra', 13, .6], ['tumbo', 21, .6]] },
  ruinas: { c: { viento: .65 }, s: [['hielo', 15, .6], ['piedra', 22, .4]] },
  bastion: { c: { viento: .55, murmullo: .1 }, s: [['cadena', 19, .5], ['postigo', 24, .4]], n: { c: { viento: .65 }, s: [['cadena', 24, .5], ['lechuza', 30, .5]] } },
  puerto: { c: { mar: .55, viento: .24 }, s: [['gaviota', 13, .8], ['cuerda', 12, .8]], n: { c: { mar: .6, viento: .34 }, s: [['cuerda', 10, .9], ['canto', 46, .8]] } },
  canon: { c: { viento: .7 }, s: [['piedra', 11, .7], ['martillo', 23, .35]], n: { c: { viento: .7 }, s: [['piedra', 13, .7], ['grillo', 9, .4]] } },
  cumbre: { c: { viento: .7 }, s: [['trueno', 19, .6], ['piedra', 20, .4]] },
  torre: { c: { viento: .6, hondo: .3 }, s: [['trueno', 13, .8], ['cadena', 15, .6]], eco: 1 },
  capilla: { c: { hondo: .34, viento: .16 }, s: [['canto', 21, .8], ['gota', 15, .4]], eco: 1 },
  umbria: { c: { viento: .56, hojas: .16 }, s: [['susurro', 19, .6], ['rama', 15, .6], ['postigo', 28, .3]], n: { c: { viento: .6 }, s: [['lechuza', 15, .7], ['susurro', 13, .8], ['grillo', 9, .3]] } },
  cripta: { c: { hondo: .6 }, s: [['gota', 7, .6], ['cadena', 17, .5], ['susurro', 20, .7]], eco: 1 },
  ciudad: { c: { maquina: .5, viento: .2 }, s: [['martillo', 11, .5], ['vapor', 13, .6], ['cadena', 17, .5]], n: { c: { maquina: .4, viento: .3 }, s: [['vapor', 17, .5], ['cadena', 15, .6], ['tos', 30, .5]] } },
  primera: { c: { hondo: .7, lava: .3 }, s: [['tumbo', 9, .8], ['susurro', 14, .7], ['martillo', 19, .4]], eco: 1 },
  cueva: { c: { hondo: .5 }, s: [['gota', 3.4, .7], ['piedra', 15, .6], ['aleteo', 17, .6]], eco: 1 },
  ventosa: { c: { viento: .55, hondo: .3 }, s: [['gota', 8, .5], ['piedra', 11, .6], ['aleteo', 16, .6]], eco: 1 },
  anegado: { c: { agua: .34, hondo: .5 }, s: [['gota', 2.4, .8], ['burbuja', 8, .6], ['canto', 40, .5]], eco: 1 },
  horno: { c: { lava: .8, fuego: .4 }, s: [['burbuja', 6, .8], ['vapor', 10, .6], ['tumbo', 14, .7]], eco: 1 },
  glaciar: { c: { viento: .5, hondo: .4 }, s: [['hielo', 8, .8], ['gota', 12, .4]], eco: 1 },
  santuario: { c: { hondo: .4 }, s: [['gota', 6, .6], ['canto', 30, .5]], eco: 1 },
  casa: { c: { viento: .1 }, s: [['postigo', 26, .25], ['tos', 34, .2]], n: { c: { viento: .2 }, s: [['postigo', 22, .3], ['grillo', 14, .15]] } }
};
const ESPECIE = { aldea: 'pueblo', gruta: 'ventosa', raices: 'cueva', mina: 'cueva', interior: 'casa' };
const Paisaje = {
  on: {}, sol: [], map: null, luego: 0,
  de: m => LUGAR_S[ESPECIE[m.id] || ESPECIE[m.biome] || m.biome] || LUGAR_S.pradera,
  /* lo que hace ruido en el mapa: agua, lava y fuego */
  focos(m) {
    return m._focos ||= (() => { const F = { fuego: [], mar: [], agua: [], lava: [] }, mar = ['puerto', 'costa'].includes(m.id); for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) { const g = m.g[y][x]; if (m.o[y][x] === 'A') F.fuego.push([x, y, .5]); if (g === 'w') F[mar ? 'mar' : 'agua'].push([x, y, .7]); if (g === 'l') F.lava.push([x, y, 1]); } for (const e of m.ents) if (e.k === 'forge' || e.k === 'brasero') F.fuego.push([e.x, e.y, 1.1]); for (const q of m.props) if (q.kind === 'quemada') F.fuego.push([q.x + q.w / 2, q.y + q.h, .7]); return F; })();
  },
  ruido(c, rosa) {
    const n = c.sampleRate * 5, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0), x = 4000; let v = 0, p = 0; const w = new Float32Array(n + x); let max = 0;
    for (let i = 0; i < n + x; i++) { const r = Math.random() * 2 - 1; v = v * .985 + r * .12; p = p * .7 + r * .3; w[i] = rosa ? p : v; max = Math.max(max, Math.abs(w[i])); } for (let i = 0; i < n; i++) d[i] = (i < x ? w[i] * i / x + w[n + i] * (1 - i / x) : w[i]) / max; return b;
  },
  cama(id) {
    const A = AudioSys, c = A.cx; this.g ||= this.ruido(c, 0); this.r ||= this.ruido(c, 1); const out = c.createGain(), vivos = []; out.gain.value = 0; out.connect(A.ag);
    for (const [tipo, f, q, vf, vg, ru, v] of CAMAS[id]) {
      const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this[ru]; s.loop = true; b.type = tipo; b.frequency.value = f; b.Q.value = q; g.gain.value = v * (1 - vg[1] / 2); s.connect(b); b.connect(g); g.connect(out); s.start(0, Math.random() * 4); vivos.push(s);
      for (const [[hz, k], en] of [[vf, b.frequency], [[vg[0], vg[1] * v / 2], g.gain]]) { const o = c.createOscillator(), a = c.createGain(); o.frequency.value = hz * (.9 + Math.random() * .2); a.gain.value = k; o.connect(a); a.connect(en); o.start(0); vivos.push(o); }
    }
    return { out, vivos, v: 0 };
  },
  /* fuerza de cada cama según el lugar, la hora, lo que está cerca y la pantalla que esté encima */
  meta(W) {
    const m = W.map, L_ = this.de(m), D = Hora.oscuro() > .5 && L_.n || L_, q = { ...D.c }, F = this.focos(m), s = top_(); let paz = EN_GUERRA() ? 1 : .8;
    for (const k in F) { let v = 0; for (const [x, y, n] of F[k]) v = Math.max(v, n * (1 - Math.hypot(x - W.p.x, y - W.p.y) / (k === 'mar' ? 12 : 7))); if (v > 0) q[k] = Math.max(q[k] || 0, v * .8); }
    const k = s === W ? 1 : s instanceof BattleScene ? .3 : s?.overlay ? .75 : .45; for (const i in q) q[i] *= k * paz; this.k = k; return q;
  },
  tick() {
    const A = AudioSys, c = A.cx; if (!c || c.state !== 'running' || !A.ag) return; const ya = c.currentTime; if (ya < this.luego) return; this.luego = ya + .12; const W = worldScene, hay = W?.map && A.on && A.vol.a > 0, q = hay ? this.meta(W) : {};
    for (const id in q) if (!this.on[id] && q[id] > .01) this.on[id] = this.cama(id);
    for (const id in this.on) { const o = this.on[id], v = (q[id] || 0) * .5; if (Math.abs(o.v - v) > .004) { o.out.gain.setTargetAtTime(v, ya, v > o.v ? .7 : .45); o.v = v; } if (!v) { o.fin ??= ya + 3; if (ya > o.fin) { o.vivos.forEach(n => n.stop()); o.out.disconnect(); delete this.on[id]; } } else delete o.fin; }
    if (!hay) { this.map = null; return; } const noche = Hora.oscuro() > .5, clave = W.map.id + noche; if (this.map !== clave) { this.map = clave; const L_ = this.de(W.map), D = noche && L_.n || L_; this.hueco = L_.eco; this.sol = D.s.map(([id, cada, v]) => ({ id, cada, v, t: ya + Math.random() * cada })); }
    for (const s of this.sol) if (ya >= s.t) { s.t = ya + s.cada * (.5 + Math.random()); if (this.k > .3) this.toca(s.id, s.v * (.6 + Math.random() * .4), Math.random() * 1.6 - .8); }
  },
  /* toca un sonido por el volumen de ambiente; los de siempre (SFX) también pueden salir por aquí */
  toca(id, v = 1, lado = 0) {
    const A = AudioSys, c = A.cx, fn = SUELTO[id] || SFX[id]; if (!c || !A.on || c.state !== 'running' || !A.ag || !fn || v <= .02) return; (this.vio ||= {})[id] = (this.vio[id] || 0) + 1;
    const g = c.createGain(), p = c.createStereoPanner?.(); g.gain.value = v; if (p) { p.pan.value = clamp(lado, -1, 1); g.connect(p); p.connect(A.ag); } else g.connect(A.ag); const fuera = [g, p];
    if (this.hueco) { const d = c.createDelay(1), f = c.createGain(), b = c.createBiquadFilter(); d.delayTime.value = .27; f.gain.value = .42; b.type = 'lowpass'; b.frequency.value = 1800; g.connect(d); d.connect(b); b.connect(f); f.connect(d); f.connect(p || A.ag); fuera.push(d, f, b); }
    const s = A.sg; A.sg = g; try { fn(A, c.currentTime + .01); } catch (e) { /* un sonido nunca detiene el juego */ } finally { A.sg = s; } setTimeout(() => fuera.forEach(n => n?.disconnect()), 9000);
  },
  /* desde un punto del mapa: más bajo y hacia su lado */
  desde(W, x, y, id, v = 1, alcance = 9) { const d = Math.hypot(x - W.p.x, y - W.p.y); if (d < alcance) this.toca(id, v * (1 - d / alcance) ** 1.4, (x - W.p.x) / 8); }
};
{ const antes = AudioSys.tick; AudioSys.tick = function () { antes.call(this); try { Paisaje.tick(); } catch (e) { /* el ambiente nunca calla a la música */ } }; }
