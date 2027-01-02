/* ============================================================
   MÓDULO 10 · AUDIO CHIPTUNE (Web Audio: pulso, triángulo, ruido)
   Melodías originales: cada pista da acordes por compás y una
   melodía 'nota.duración' en semicorcheas; el bajo, el arpegio y
   la percusión se derivan de los acordes.
   ============================================================ */
const NOTE = { c: 0, 'c#': 1, d: 2, 'd#': 3, e: 4, f: 5, 'f#': 6, g: 7, 'g#': 8, a: 9, 'a#': 10, b: 11 };
const freq = n => { const m = /^([a-g]#?)(\d)$/.exec(n); return m ? 440 * Math.pow(2, (NOTE[m[1]] + (m[2] - 4) * 12 - 9) / 12) : 0; };
const CHORD = c => { const m = /^([A-G]#?)(m|7|dim)?$/.exec(c), r = NOTE[m[1].toLowerCase()]; return [r, r + (m[2] === 'm' || m[2] === 'dim' ? 3 : 4), r + (m[2] === 'dim' ? 6 : 7)]; };
const midi = m => 440 * Math.pow(2, (m - 69) / 12);
const SONGS = {
  titulo: { bpm: 96, ch: 'Am F C G Am F G E Am F C G F G Am Am', bass: 'largo', arp: 'olas', drums: '', duty: 1, mel: 'a4.6 c5.2 e5.8 d5.4 c5.4 a4.8 g4.6 c5.2 e5.8 d5.4 b4.4 g4.8 a4.6 c5.2 e5.4 a5.4 g5.4 f5.4 c5.8 d5.6 e5.2 f5.4 d5.4 e5.12 g#4.4 a4.6 c5.2 e5.8 f5.4 e5.4 c5.8 e5.6 d5.2 c5.4 e5.4 d5.12 b4.4 c5.6 d5.2 e5.4 f5.4 g5.6 f5.2 e5.4 d5.4 e5.4 c5.4 a4.8 a4.16' },
  aldea: { bpm: 108, ch: 'C G Am F C G F C F C Dm G F Em Dm G', bass: 'paso', arp: 'suave', drums: 'leve', duty: 1, mel: 'e5.4 g5.2 e5.2 c5.4 d5.4 d5.4 b4.4 g4.8 c5.4 e5.2 c5.2 a4.4 b4.4 c5.6 a4.2 f4.8 e5.4 g5.2 e5.2 c5.4 d5.4 b4.4 d5.4 g5.8 a5.4 g5.2 f5.2 e5.4 d5.4 c5.12 r.4 a4.4 c5.4 f5.6 e5.2 e5.4 c5.4 g4.8 a4.4 d5.4 f5.4 e5.2 d5.2 d5.4 b4.4 g4.8 a4.2 c5.2 f5.4 a5.4 f5.4 g5.4 e5.4 b4.8 a4.2 d5.2 f5.4 a5.4 f5.4 g5.8 d5.8' },
  campo: { bpm: 138, ch: 'G D Em C G D C D G D Em C C D G G Em Bm C G Em Bm C D', bass: 'marcha', arp: 'suave', drums: 'marcha', duty: 0, mel: 'g4.4 b4.2 d5.2 g5.6 f#5.2 f#5.4 d5.4 a4.8 b4.4 e5.2 g5.2 b5.6 a5.2 a5.4 g5.4 e5.8 d5.4 g5.2 b5.2 b5.6 a5.2 a5.4 f#5.4 d5.8 e5.4 g5.4 c6.4 b5.4 a5.12 r.4 g4.4 b4.2 d5.2 g5.6 f#5.2 f#5.4 d5.4 a4.8 b4.4 e5.2 g5.2 b5.6 a5.2 a5.4 g5.4 e5.8 c5.4 e5.2 g5.2 c6.4 b5.4 a5.4 g5.4 f#5.4 a5.4 g5.16 r.8 d5.4 g5.4 e5.6 f#5.2 g5.4 b5.4 a5.6 g5.2 f#5.8 e5.6 f#5.2 g5.4 e5.4 d5.12 r.4 e5.6 f#5.2 g5.4 b5.4 d6.6 b5.2 f#5.8 e5.4 g5.4 c6.4 e6.4 d6.8 a5.8' },
  bosque: { bpm: 100, ch: 'Em C Am B7 Em C D B7 Am Em C G Am Em B7 B7', bass: 'paso', arp: 'olas', drums: 'leve', duty: 2, mel: 'b4.6 e5.2 g5.4 f#5.4 e5.6 g5.2 c5.8 a4.4 c5.4 e5.4 a5.4 f#5.12 r.4 b5.6 a5.2 g5.4 e5.4 g5.6 f#5.2 e5.8 d5.4 f#5.4 a5.4 d5.4 d#5.12 r.4 c5.4 e5.4 a5.6 g5.2 g5.4 e5.4 b4.8 e5.4 g5.4 c6.6 b5.2 b5.4 g5.4 d5.8 c5.4 e5.4 a5.4 c6.4 b5.6 g5.2 e5.8 f#5.4 a5.4 b5.4 a5.4 f#5.8 d#5.8' },
  volcan: { bpm: 126, ch: 'Dm Dm A# C Dm Dm A# A Gm Gm Dm Dm A# C A A', bass: 'pulso', arp: '', drums: 'tribal', duty: 0, mel: 'd5.2 r.2 d5.2 f5.2 e5.4 d5.4 a4.8 r.8 d5.2 r.2 d5.2 f5.2 a#5.4 a5.4 g5.8 e5.8 d5.2 r.2 d5.2 f5.2 e5.4 d5.4 a5.8 r.8 a#5.4 a5.4 g5.4 f5.4 e5.8 c#5.8 g5.4 a#5.2 a5.2 g5.4 d5.4 g5.8 r.8 f5.4 a5.2 g5.2 f5.4 e5.4 d5.8 r.8 a#4.4 d5.4 f5.4 a#5.4 c6.8 g5.8 a5.8 g5.4 f5.4 e5.8 c#5.8' },
  ruinas: { bpm: 84, ch: 'F#m D A E F#m D E E D A Bm F#m D E F#m F#m', bass: 'largo', arp: 'campana', drums: '', duty: 2, mel: 'c#5.8 f#5.4 a5.4 g#5.6 f#5.2 d5.8 e5.8 a5.4 c#6.4 b5.12 r.4 a5.8 g#5.4 f#5.4 f#5.6 e5.2 d5.8 e5.8 g#5.8 b5.12 r.4 a5.6 b5.2 a5.4 f#5.4 e5.8 c#5.8 d5.6 f#5.2 b5.4 a5.4 a5.4 g#5.4 f#5.8 d5.8 f#5.4 a5.4 g#5.8 e5.8 f#5.16 r.16' },
  bastion: { bpm: 112, ch: 'Cm G# A# G Cm G# Fm G Cm A# G# G Fm Cm G Cm', bass: 'marcha', arp: 'olas', drums: 'marcial', duty: 1, mel: 'c5.6 c5.2 d#5.4 g5.4 g#5.6 g5.2 d#5.8 f5.6 f5.2 a#5.4 a5.4 g5.12 r.4 c6.6 a#5.2 g#5.4 g5.4 g#5.6 g5.2 f5.4 d#5.4 f5.4 g#5.4 c6.4 g#5.4 b5.12 r.4 c6.4 g5.4 d#5.4 c5.4 d5.4 f5.4 a#5.8 c6.4 g#5.4 d#5.8 d5.4 g5.4 b5.8 g#5.6 g5.2 f5.4 g#5.4 g5.6 f5.2 d#5.8 d5.4 d#5.4 f5.4 d5.4 c5.12 r.4' },
  puerto: { bpm: 92, ch: 'Am G F E Am G Dm E', bass: 'largo', arp: 'olas', drums: 'leve', duty: 1, mel: 'a4.4 c5.4 e5.8 g5.6 f5.2 d5.8 c5.4 d5.4 f5.4 a5.4 g#5.8 e5.8 a5.6 g5.2 e5.4 c5.4 d5.8 b4.4 g4.4 f5.6 e5.2 d5.4 a4.4 b4.12 r.4' },
  canon: { bpm: 88, ch: 'Em F Em Dm Em F G Em', bass: 'paso', arp: 'suave', drums: 'tribal', duty: 1, mel: 'e5.6 f5.2 e5.4 b4.4 c5.6 a4.2 f5.8 e5.4 g5.4 b5.6 a5.2 a5.4 f5.4 d5.8 e5.6 f5.2 g5.4 b5.4 c6.6 b5.2 a5.4 f5.4 g5.6 f5.2 d5.4 b4.4 e5.12 r.4' },
  abismo: { bpm: 78, ch: 'Dm A# Gm A Dm A# Gm A', bass: 'largo', arp: 'campana', drums: '', duty: 2, mel: 'd5.12 r.4 a#4.8 a4.8 g4.8 a#4.4 d5.4 c#5.12 r.4 f5.8 e5.4 d5.4 a#5.8 a5.8 g5.6 f5.2 e5.4 d5.4 c#5.8 a4.8' },
  batalla: { bpm: 168, ch: 'Am Am F G Am Am F E Am C G D F G Am E Dm Am Dm Am F G E E', bass: 'galope', arp: '', drums: 'rapida', duty: 0, mel: 'a4.2 a4.2 e5.4 d5.2 c5.2 b4.2 c5.2 a4.4 c5.4 e5.4 a5.4 a5.4 g5.2 f5.2 c5.4 f5.4 g5.4 f5.2 e5.2 d5.4 b4.4 a4.2 a4.2 e5.4 d5.2 c5.2 b4.2 c5.2 a5.4 g5.4 e5.4 c5.4 f5.4 a5.4 g5.4 f5.4 e5.8 g#5.8 a5.6 g5.2 e5.4 c5.4 g5.6 e5.2 c5.8 b4.4 d5.4 g5.4 b5.4 a5.8 f#5.8 a5.4 c6.4 a5.4 f5.4 b5.4 g5.4 d5.4 g5.4 a5.12 g5.2 a5.2 b5.8 g#5.8 d6.6 c6.2 a5.4 f5.4 e5.4 a5.4 c6.8 d6.6 c6.2 a5.4 f5.4 e5.8 c5.8 f5.2 g5.2 a5.4 c6.4 a5.4 g5.2 a5.2 b5.4 d6.4 b5.4 e6.8 d6.4 b5.4 g#5.8 e5.8' },
  maestro: { bpm: 178, ch: 'Em Em C D Em Em C B7 G D Am Em C D B7 B7 Em D C B7 Am Em F#dim B7', bass: 'galope', arp: 'fuego', drums: 'furia', duty: 1, mel: 'e5.2 r.2 e5.2 g5.2 f#5.2 e5.2 d5.2 e5.2 b4.8 e5.4 g5.4 c6.4 b5.4 g5.4 e5.4 d5.4 f#5.4 a5.4 f#5.4 e5.2 r.2 e5.2 g5.2 f#5.2 e5.2 d5.2 e5.2 b5.8 a5.4 g5.4 g5.4 e5.4 c5.4 e5.4 f#5.8 d#5.8 d6.6 b5.2 g5.4 b5.4 a5.6 f#5.2 d5.8 c6.6 a5.2 e5.4 a5.4 b5.6 g5.2 e5.8 e5.4 g5.4 c6.4 e6.4 d6.4 a5.4 f#5.4 a5.4 b5.12 a5.2 g5.2 f#5.8 d#5.8 e6.4 b5.4 g5.4 b5.4 d6.4 a5.4 f#5.4 a5.4 c6.4 g5.4 e5.4 g5.4 b5.4 f#5.4 d#5.8 a5.4 c6.4 e6.4 c6.4 b5.4 g5.4 e5.8 f#5.4 a5.4 c6.4 a5.4 b5.16' },
  evolucion: { bpm: 132, ch: 'C D E F# C D E F#', bass: 'pulso', arp: 'fuego', drums: 'leve', duty: 2, mel: 'c5.4 e5.4 g5.8 d5.4 f#5.4 a5.8 e5.4 g#5.4 b5.8 f#5.4 a#5.4 c#6.8 c5.4 e5.4 g5.8 d5.4 f#5.4 a5.8 e5.4 g#5.4 b5.8 f#5.4 a#5.4 c#6.8' },
  victoria: { bpm: 150, ch: 'C F G C C F G C', bass: 'marcha', arp: 'suave', drums: 'marcha', duty: 0, mel: 'g5.2 g5.2 g5.2 c6.6 g5.4 a5.4 c6.4 a5.8 b5.4 a5.2 g5.2 d6.8 c6.12 r.4 e5.4 g5.4 e5.4 c5.4 f5.4 a5.4 f5.4 c5.4 g5.4 b5.4 d6.4 b5.4 c6.12 r.4' }
};
const AudioSys = {
  cx: null, on: true, song: null, want: null, vol: { m: .5, s: .7, a: .6 }, step: 0, next: 0,
  unlock() {
    if (this.cx) { if (this.cx.state === 'suspended') this.cx.resume().catch(() => { }); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { this.cx = new AC(); } catch (e) { return; }
    const c = this.cx; this.master = c.createGain(); this.master.gain.value = this.on ? 1 : 0; const lim = c.createDynamicsCompressor(); this.master.connect(lim); lim.connect(c.destination);
    this.mg = c.createGain(); this.mg.gain.value = this.vol.m; this.mg.connect(this.master); this.sg = c.createGain(); this.sg.gain.value = this.vol.s; this.sg.connect(this.master); this.ag = c.createGain(); this.ag.gain.value = this.vol.a; this.ag.connect(this.master);
    this.waves = [.125, .25, .5].map(d => { const n = 32, re = new Float32Array(n), im = new Float32Array(n); for (let i = 1; i < n; i++) im[i] = 2 / (i * Math.PI) * Math.sin(Math.PI * i * d) * 1.2; return c.createPeriodicWave(re, im); });
    const nb = c.createBuffer(1, c.sampleRate, c.sampleRate), d = nb.getChannelData(0); let v = 0; for (let i = 0; i < d.length; i++) { if (i % 3 === 0) v = Math.random() * 2 - 1; d[i] = v; } this.noise = nb;
    setInterval(() => this.tick(), 30); if (this.want) { const w = this.want; this.want = null; this.play(w); }
  },
  setOn(v) { this.on = v; if (this.master) this.master.gain.setTargetAtTime(v ? 1 : 0, this.cx.currentTime, .02); const b = document.getElementById('mute'); if (b) { b.classList.toggle('off', !v); b.setAttribute('aria-pressed', String(!v)); b.setAttribute('aria-label', v ? 'Silenciar audio' : 'Activar audio'); } },
  toggle() { this.unlock(); this.setOn(!this.on); saveOpts(); },
  setVol(m, s, a = this.vol.a) { this.vol = { m, s, a }; if (this.cx) { this.mg.gain.value = m; this.sg.gain.value = s; this.ag.gain.value = a; } },
  tone(f, t, d, { w = 2, v = .2, to, tri, slide, a = .004 } = {}) {
    const c = this.cx, o = c.createOscillator(), g = c.createGain(); if (tri) o.type = 'triangle'; else o.setPeriodicWave(this.waves[w]);
    o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setValueAtTime(v * .8, t + d * .5); g.gain.linearRampToValueAtTime(0, t + d); o.connect(g); g.connect(to || this.sg); o.start(t); o.stop(t + d + .02);
  },
  hiss(t, d, { v = .2, f = 4000, q = .6, type = 'highpass', to, slide } = {}) {
    const c = this.cx, s = c.createBufferSource(), g = c.createGain(), b = c.createBiquadFilter(); s.buffer = this.noise; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); if (slide) b.frequency.exponentialRampToValueAtTime(slide, t + d); b.Q.value = q;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(b); b.connect(g); g.connect(to || this.sg); s.start(t, Math.random() * .5); s.stop(t + d + .02);
  },
  parse(id) {
    const s = SONGS[id]; if (s.p) return s; const ch = s.ch.split(' '), n = ch.length * 16, mel = Array(n).fill(null); let p = 0;
    for (const k of s.mel.split(' ')) { const [a, d] = k.split('.'); if (p < n && a !== 'r') mel[p] = [freq(a), +d]; p += +d; } s.p = { chords: ch.map(CHORD), n, mel }; return s;
  },
  play(id) {
    if (this.song === id) return; this.want = id; if (!this.cx) { return; } this.song = id; this.step = 0; this.next = this.cx.currentTime + .08; this.loopId = (this.loopId || 0) + 1;
    if (this.bus) { const b = this.bus; b.gain.setTargetAtTime(0, this.cx.currentTime, .05); setTimeout(() => b.disconnect(), 600); }
    this.bus = this.cx.createGain(); this.bus.gain.value = 1; this.bus.connect(this.mg); if (id) this.parse(id);
  },
  stop() { this.song = null; this.want = null; if (this.bus) { const b = this.bus; b.gain.setTargetAtTime(0, this.cx.currentTime, .05); setTimeout(() => b.disconnect(), 600); this.bus = null; } },
  tick() {
    if (!this.song || !this.cx || this.cx.state !== 'running') return; const s = this.parse(this.song), sp = 60 / s.bpm / 4, now = this.cx.currentTime; if (this.next < now - .3) this.next = now + .03;
    while (this.next < now + .14) { this.sched(s, this.step, this.next, sp); this.step = (this.step + 1) % s.p.n; this.next += sp; }
  },
  sched(s, i, t, sp) {
    const to = this.bus, b = i % 16, c = s.p.chords[i >> 4], m = s.p.mel[i], lo = 36 + c[0], B = (n, d, v = .3) => this.tone(midi(n), t, sp * d, { tri: 1, v, to });
    if (m) this.tone(m[0], t, sp * m[1] * .92, { w: s.duty, v: .13, to });
    if (m && s.coro) this.tone(m[0] / 2, t, sp * m[1] * .9, { w: 2, v: .07, to });
    if (m && m[1] >= 6) this.tone(m[0] * 1.004, t + sp * 1.5, sp * (m[1] - 1.5) * .8, { w: s.duty, v: .04, to });
    if (s.bass === 'largo') { if (b === 0) B(lo, 10); if (b === 10) B(lo + 7, 5); }
    if (s.bass === 'paso' && b % 4 === 0) B([lo, lo + c[2] - c[0], lo + 12, lo + c[2] - c[0]][b / 4], 3);
    if (s.bass === 'marcha' && b % 2 === 0) B(b % 8 === 4 ? lo + 7 : b % 4 === 2 ? lo + 12 : lo, 1.6);
    if (s.bass === 'pulso' && (b % 4 === 0 || b % 8 === 3 || b % 8 === 6)) B(lo, 1.7);
    if (s.bass === 'galope' && b % 4 !== 1) B(b === 14 || b === 15 ? lo + 7 : b % 8 === 4 ? lo + 12 : lo, .95, .34);
    if (s.bass === 'pesado' && ([0, 2, 3, 6, 8, 10, 11, 14].includes(b))) { const n = b === 14 ? lo + 1 : b === 6 ? lo + 7 : lo; B(n, 1.5, .34); this.tone(midi(n - 12), t, sp * 1.4, { w: 1, v: .1, to }); this.tone(midi(n), t, sp * 1.3, { w: 0, v: .05, to }); }
    const A = (n, d, v, w = 1) => this.tone(midi(n), t, sp * d, { w, v, to });
    if (s.arp === 'olas' && b % 2 === 0) A(60 + [c[0], c[1], c[2], c[0] + 12, c[2], c[1], c[0], c[1]][b / 2], 1.8, .045);
    if (s.arp === 'suave' && b % 4 === 2) { A(60 + c[1], 1.4, .045); A(60 + c[2], 1.4, .045); }
    if (s.arp === 'campana' && b % 4 === 0) A(72 + c[(b / 4) % 3], 5, .05, 2);
    if (s.arp === 'fuego') A(60 + [c[0], c[1], c[2], c[1]][b % 4] + (b % 8 > 3 ? 12 : 0), .8, .035, 0);
    const K = () => this.tone(150, t, .09, { tri: 1, v: .5, slide: 40, to }), S = (v = .16) => this.hiss(t, .11, { v, f: 1800, to }), H = (v = .05) => this.hiss(t, .035, { v, f: 8000, to });
    const D = s.drums; if (D === 'leve') { if (b % 8 === 4) H(.06); if (b === 0) K(); }
    if (D === 'marcha') { if (b % 8 === 0) K(); if (b % 8 === 4) S(.1); if (b % 4 === 2) H(); }
    if (D === 'marcial') { if (b === 0 || b === 10) K(); if ([4, 6, 7, 12].includes(b)) S(.1); }
    if (D === 'tribal') { if ([0, 3, 6, 8, 11].includes(b)) K(); if (b === 4 || b === 12) S(.12); if (b % 2) H(.03); }
    if (D === 'rapida') { if (b % 8 === 0 || b === 6 || b === 11) K(); if (b % 8 === 4) S(); if (b % 2 === 0) H(); }
    if (D === 'guerra') { if ([0, 2, 3, 6, 8, 10, 11, 14].includes(b)) K(); if (b === 4 || b === 12) { S(.24); this.tone(96, t, .16, { tri: 1, v: .42, slide: 52, to }); } if (i % 64 > 59) this.tone(150 - (b - 12) * 18, t, .12, { tri: 1, v: .4, slide: 50, to }); H(b % 4 ? .025 : .06); }
    if (D === 'yunque') { if (b === 0 || b === 6 || b === 8) K(); if (b === 4 || b === 12) { this.tone(1480, t, .22, { w: 0, v: .05, to }); this.tone(2217, t, .16, { w: 0, v: .035, to }); S(.1); } if (b % 2 === 0) H(.03); }
    if (D === 'furia') { if (b % 4 === 0 || b === 7 || b === 14) K(); if (b % 8 === 4) S(.2); H(b % 2 ? .03 : .06); }
  }
};
/* Efectos de sonido */
const SFX = {
  step: (A, t) => A.hiss(t, .05, { v: .08, f: 700, type: 'bandpass' }), grass: (A, t) => A.hiss(t, .09, { v: .07, f: 5200 }),
  move: (A, t) => A.tone(880, t, .04, { w: 1, v: .1 }), ok: (A, t) => { A.tone(740, t, .05, { v: .12 }); A.tone(1110, t + .05, .08, { v: .12 }); }, back: (A, t) => { A.tone(600, t, .05, { v: .1 }); A.tone(400, t + .05, .07, { v: .1 }); },
  deny: (A, t) => { A.tone(160, t, .1, { v: .16 }); A.tone(130, t + .1, .14, { v: .16 }); }, bump: (A, t) => A.tone(110, t, .08, { tri: 1, v: .3, slide: 60 }), text: (A, t) => A.tone(520, t, .02, { w: 0, v: .035 }),
  hit: (A, t) => { A.hiss(t, .16, { v: .4, f: 2600, type: 'bandpass', slide: 500 }); A.tone(200, t, .12, { v: .2, slide: 70 }); },
  super: (A, t) => { A.hiss(t, .3, { v: .55, f: 3600, type: 'bandpass', slide: 300 }); A.tone(420, t, .1, { v: .24, slide: 90 }); A.tone(300, t + .09, .22, { v: .26, slide: 50 }); A.tone(1200, t, .06, { w: 0, v: .12 }); },
  weak: (A, t) => { A.hiss(t, .09, { v: .2, f: 1400, type: 'bandpass' }); A.tone(170, t, .07, { v: .1, slide: 110 }); }, crit: (A, t) => { A.tone(1500, t, .05, { w: 0, v: .16 }); A.tone(2200, t + .04, .1, { w: 0, v: .14 }); },
  miss: (A, t) => A.hiss(t, .16, { v: .16, f: 900, type: 'bandpass', slide: 3200 }), block: (A, t) => { A.tone(1400, t, .05, { w: 0, v: .2 }); A.tone(1050, t + .03, .22, { w: 0, v: .14 }); },
  fuego: (A, t) => { A.hiss(t, .4, { v: .34, f: 500, type: 'bandpass', slide: 1800 }); A.hiss(t + .1, .3, { v: .2, f: 200, type: 'lowpass' }); }, agua: (A, t) => { for (let i = 0; i < 5; i++) A.tone(500 + i * 90, t + i * .05, .07, { tri: 1, v: .26, slide: 260 + i * 80 }); },
  natura: (A, t) => { for (let i = 0; i < 4; i++) A.tone([523, 659, 784, 988][i], t + i * .05, .1, { w: 1, v: .11 }); A.hiss(t, .2, { v: .08, f: 5000 }); }, rayo: (A, t) => { for (let i = 0; i < 5; i++) { A.tone(1800 - i * 260, t + i * .035, .035, { w: 0, v: .2, slide: 300 }); } A.hiss(t + .1, .22, { v: .3, f: 2600 }); },
  hielo: (A, t) => { for (let i = 0; i < 5; i++) A.tone(1500 + i * 260, t + i * .045, .12, { w: 0, v: .09 }); }, tierra: (A, t) => { A.hiss(t, .45, { v: .5, f: 260, type: 'lowpass' }); A.tone(80, t, .4, { tri: 1, v: .5, slide: 36 }); },
  viento: (A, t) => A.hiss(t, .45, { v: .3, f: 500, type: 'bandpass', slide: 4200, q: 2 }), luz: (A, t) => { for (let i = 0; i < 6; i++) A.tone([784, 988, 1175, 1568, 1976, 2349][i], t + i * .04, .16, { w: 2, v: .08 }); }, sombra: (A, t) => { A.tone(220, t, .42, { v: .2, slide: 52 }); A.tone(233, t, .42, { v: .16, slide: 49 }); },
  forja: (A, t) => { A.tone(1250, t, .04, { w: 0, v: .16 }); A.hiss(t, .12, { v: .22, f: 3000 }); }, buff: (A, t) => { for (let i = 0; i < 5; i++) A.tone(400 * Math.pow(1.19, i), t + i * .045, .06, { v: .1 }); }, debuff: (A, t) => { for (let i = 0; i < 5; i++) A.tone(800 / Math.pow(1.19, i), t + i * .045, .06, { v: .1 }); },
  sta: (A, t) => { A.tone(300, t, .1, { w: 0, v: .16, slide: 500 }); A.tone(500, t + .1, .16, { w: 0, v: .16, slide: 220 }); }, heal: (A, t) => { for (let i = 0; i < 6; i++) A.tone([523, 659, 784, 1047, 1319, 1568][i], t + i * .055, .12, { v: .09 }); },
  anvil: (A, t) => { for (let i = 0; i < 3; i++) { A.tone(1900, t + i * .32, .05, { w: 0, v: .2 }); A.tone(1270, t + i * .32 + .01, .28, { w: 0, v: .12 }); A.hiss(t + i * .32, .05, { v: .3, f: 3000 }); } }, faint: (A, t) => { A.tone(420, t, .4, { v: .2, slide: 60 }); A.hiss(t + .2, .3, { v: .22, f: 900, type: 'lowpass' }); },
  throw: (A, t) => A.tone(300, t, .3, { v: .13, slide: 1100 }), shake: (A, t) => { A.tone(700, t, .06, { v: .16 }); A.tone(520, t + .09, .06, { v: .14 }); }, burst: (A, t) => { A.hiss(t, .24, { v: .4, f: 1600 }); A.tone(700, t, .2, { v: .14, slide: 160 }); },
  catch: (A, t) => { [[784, 0], [784, .1], [784, .2], [1047, .3], [988, .48], [1047, .58], [1319, .7]].forEach(([f, d], i) => { A.tone(f, t + d, i > 5 ? .5 : .12, { v: .16 }); A.tone(f / 2, t + d, .12, { tri: 1, v: .26 }); }); },
  lvl: (A, t) => { [[523, 0], [659, .08], [784, .16], [1047, .24], [784, .34], [1047, .42]].forEach(([f, d], i) => A.tone(f, t + d, i === 5 ? .4 : .08, { v: .16 })); }, learn: (A, t) => { [[659, 0], [784, .1], [988, .2], [1319, .3]].forEach(([f, d]) => A.tone(f, t + d, .16, { w: 1, v: .13 })); },
  evo: (A, t) => { [[523, 0], [659, .12], [784, .24], [1047, .36], [1319, .48], [1568, .6], [2093, .72]].forEach(([f, d], i) => { A.tone(f, t + d, i === 6 ? .9 : .14, { v: .15 }); A.tone(f * 1.5, t + d, i === 6 ? .9 : .14, { w: 0, v: .06 }); }); },
  item: (A, t) => { [[659, 0], [784, .1], [1047, .2], [1047, .34], [1319, .44]].forEach(([f, d], i) => { A.tone(f, t + d, i === 4 ? .4 : .1, { v: .15 }); }); }, door: (A, t) => { A.hiss(t, .1, { v: .2, f: 700, type: 'lowpass' }); A.tone(180, t + .05, .12, { tri: 1, v: .26, slide: 90 }); }, save: (A, t) => { A.tone(880, t, .08, { v: .12 }); A.tone(1175, t + .09, .08, { v: .12 }); A.tone(1760, t + .18, .24, { v: .12 }); },
  alert: (A, t) => { A.tone(1047, t, .07, { v: .2 }); A.tone(1568, t + .08, .2, { v: .2 }); }, run: (A, t) => { for (let i = 0; i < 4; i++) A.hiss(t + i * .07, .05, { v: .22, f: 1200, type: 'bandpass' }); }, rock: (A, t) => { A.hiss(t, .4, { v: .5, f: 500, type: 'lowpass' }); A.tone(120, t, .2, { v: .24, slide: 40 }); A.hiss(t + .12, .2, { v: .3, f: 1800 }); },
  xp: (A, t) => A.tone(700, t, .5, { w: 1, v: .06, slide: 1500 }), coin: (A, t) => { A.tone(1319, t, .06, { v: .13 }); A.tone(1760, t + .06, .18, { v: .13 }); }, encounter: (A, t) => { for (let i = 0; i < 6; i++) A.tone(i & 1 ? 660 : 440, t + i * .06, .06, { v: .16 }); A.hiss(t + .3, .4, { v: .24, f: 600, type: 'bandpass', slide: 5000 }); }
};
function sfx(id) { const A = AudioSys; if (!A.cx || !A.on || A.cx.state !== 'running' || !SFX[id]) return; try { SFX[id](A, A.cx.currentTime + .002); } catch (e) { /* un sonido nunca detiene el juego */ } }
const music = id => AudioSys.play(id);
