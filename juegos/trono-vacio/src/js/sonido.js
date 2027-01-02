// Sonidos hechos al vuelo, sin archivos.
let C, M, amb, activo = true;
export function prende() {
  if (!C) { try { C = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; } M = C.createGain(); M.gain.value = activo ? 0.5 : 0; const k = C.createDynamicsCompressor(); M.connect(k); k.connect(C.destination); }
  if (C.state !== 'running') C.resume().catch(() => {});
}
export function silencio(si) { activo = !si; if (M) M.gain.setTargetAtTime(activo ? 0.5 : 0, C.currentTime, 0.05); }
export function duerme(si) { if (C) (si ? C.suspend() : C.resume()).catch(() => {}); }

const tono = (f, d, { tipo = 'sine', v = 0.3, a = f, en = 0, ataque = 0.004 } = {}) => {
  const t = C.currentTime + en, o = C.createOscillator(), g = C.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, a), t + d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + ataque); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(M); o.start(t); o.stop(t + d + 0.02);
};
let R; const ruido = (d, { v = 0.3, f = 1200, a = f, q = 1, tipo = 'bandpass', en = 0, ataque = 0.003 } = {}) => {
  if (!R) { R = C.createBuffer(1, C.sampleRate, C.sampleRate); const x = R.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; }
  const t = C.currentTime + en, s = C.createBufferSource(), b = C.createBiquadFilter(), g = C.createGain(); s.buffer = R; s.loop = true; b.type = tipo; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(Math.max(30, a), t + d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + ataque); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(b); b.connect(g); g.connect(M); s.start(t, Math.random() * 0.5); s.stop(t + d + 0.02);
};
const X = {
  blande: () => ruido(0.16, { v: 0.16, f: 700, a: 2600, q: 1.4, ataque: 0.03 }),
  pega: () => { ruido(0.11, { v: 0.34, f: 900, a: 240, q: 0.8 }); tono(150, 0.12, { v: 0.34, a: 60 }); },
  critico: () => { ruido(0.2, { v: 0.45, f: 2200, a: 260, q: 0.7 }); tono(210, 0.2, { v: 0.45, a: 48 }); tono(1250, 0.18, { tipo: 'triangle', v: 0.1, a: 800 }); },
  aviso: () => tono(330, 0.16, { tipo: 'triangle', v: 0.1, a: 520 }),
  perfecto: () => { for (const [f, v] of [[1480, 0.2], [2217, 0.14], [3322, 0.1], [4400, 0.05]]) tono(f, 0.6, { tipo: 'triangle', v, a: f * 0.985 }); ruido(0.1, { v: 0.35, f: 5200, a: 2400, q: 0.8 }); },
  bloqueo: () => { tono(420, 0.16, { tipo: 'square', v: 0.07, a: 190 }); ruido(0.13, { v: 0.35, f: 1500, a: 380, q: 1 }); },
  recibe: () => { tono(120, 0.26, { v: 0.55, a: 38 }); ruido(0.2, { v: 0.35, f: 480, a: 110, q: 0.7 }); },
  tajo: () => { ruido(0.36, { v: 0.5, f: 420, a: 3800, q: 0.9, ataque: 0.05 }); tono(95, 0.45, { v: 0.5, a: 32, en: 0.06 }); },
  hielo: () => { for (let i = 0; i < 7; i++) tono(1700 + i * 310 + Math.random() * 240, 0.3, { tipo: 'triangle', v: 0.07, en: i * 0.035 }); ruido(0.5, { v: 0.18, f: 6200, a: 2600, q: 2 }); },
  sangre: () => [392, 494, 587, 784].forEach((f, i) => tono(f, 0.42, { v: 0.15, en: i * 0.07, ataque: 0.02 })),
  muere: () => { ruido(0.6, { v: 0.3, f: 900, a: 90, q: 0.7 }); tono(190, 0.55, { tipo: 'sawtooth', v: 0.09, a: 42 }); },
  carta: () => { ruido(0.14, { v: 0.16, f: 2600, a: 5200, q: 1.5, ataque: 0.02 }); },
  rara: (n = 2) => [523, 659, 784, 1047, 1319].slice(0, n + 1).forEach((f, i) => tono(f, 0.5, { tipo: 'triangle', v: 0.13, en: i * 0.075 })),
  oro: () => { tono(1660, 0.1, { tipo: 'square', v: 0.05 }); tono(2217, 0.24, { tipo: 'square', v: 0.05, en: 0.07 }); },
  equipa: () => { ruido(0.1, { v: 0.3, f: 2400, a: 900, q: 1.2 }); tono(620, 0.2, { tipo: 'triangle', v: 0.16, a: 930, en: 0.04 }); },
  altar: () => [294, 370, 440, 587].forEach((f, i) => tono(f, 1.2, { v: 0.12, en: i * 0.11, ataque: 0.05 })),
  boton: () => tono(540, 0.07, { tipo: 'triangle', v: 0.14, a: 680 }), mejora: () => { tono(440, 0.14, { tipo: 'triangle', v: 0.17, a: 660 }); tono(880, 0.3, { tipo: 'triangle', v: 0.13, en: 0.09 }); },
  no: () => tono(170, 0.16, { tipo: 'square', v: 0.05, a: 120 }), paso: () => ruido(0.07, { v: 0.07, f: 320, a: 160, q: 0.8 }),
  cae: () => [330, 294, 247, 165].forEach((f, i) => tono(f, 0.9, { tipo: 'triangle', v: 0.17, en: i * 0.22, ataque: 0.03 })),
  gana: () => [392, 523, 659, 784, 1047].forEach((f, i) => { tono(f, 0.9, { tipo: 'triangle', v: 0.17, en: i * 0.12 }); tono(f / 2, 0.9, { v: 0.12, en: i * 0.12 }); }),
  jefe: () => { tono(58, 1.8, { tipo: 'sawtooth', v: 0.2, a: 42, ataque: 0.25 }); tono(87, 1.8, { tipo: 'sawtooth', v: 0.12, a: 61, ataque: 0.25 }); },
};
export function suena(k, x) { if (!C || !activo || C.state !== 'running') return; try { X[k]?.(x); } catch { /* sin sonido se juega igual */ } }

// Un acorde grave que cambia con cada mundo
const ACORDES = [[110, 164.8, 220, 261.6], [98, 146.8, 196, 233.1], [87.3, 130.8, 174.6, 207.7], [123.5, 185, 246.9, 293.7], [73.4, 110, 146.8, 174.6]];
export function ambiente(i) {
  if (!C || amb?.i === i) return; const t = C.currentTime; if (amb) { amb.g.gain.setTargetAtTime(0, t, 0.8); const v = amb; setTimeout(() => v.o.forEach((o) => o.stop()), 4000); }
  const g = C.createGain(), f = C.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 520; g.gain.value = 0; g.gain.setTargetAtTime(0.085, t, 2); f.connect(g); g.connect(M); const o = [];
  ACORDES[i].forEach((h, k) => { for (const d of [-3, 4]) { const x = C.createOscillator(), y = C.createGain(), l = C.createOscillator(), lg = C.createGain(); x.type = k ? 'triangle' : 'sawtooth'; x.frequency.value = h; x.detune.value = d; y.gain.value = k ? 0.3 : 0.16; l.frequency.value = 0.05 + k * 0.023; lg.gain.value = 0.16; l.connect(lg); lg.connect(y.gain); x.connect(y); y.connect(f); x.start(); l.start(); o.push(x, l); } });
  amb = { i, g, o };
}
