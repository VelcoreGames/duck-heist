// La consola: por aquí pasa todo lo que suena antes de llegar a la bocina.
//   música ─ tapa de la pausa ─ se agacha con lo importante ─ volumen ─┐
//                                                                      ├─ freno (para que nada truene) ─ bocina
//   efectos ───────────────────────────────────────────────── volumen ─┤
//   un poco de los dos ─ eco de la sala ───────────────────────────────┘
export const db = (v: number) => 10 ** (v / 20);
type Ramal = 'sfx' | 'music';

interface Consola {
  ctx: AudioContext; musica: GainNode; tapa: BiquadFilterNode; agacha: GainNode; efectos: GainNode;
  vol: Record<Ramal, GainNode>; oido: Record<Ramal, AnalyserNode>; manda: Record<Ramal, GainNode>; eco: GainNode;
}
let c: Consola | null = null, prueba = false;
const nivel = { master: .8, music: .35, sfx: .85 };
/** Cuánto pesa cada ramal con su volumen al tope. La música queda abajo de los efectos: se juega oyendo los disparos. */
const PESO = { music: 1.75, sfx: 1 };

/** Las revisiones automáticas corren sin sonido. */
export function modoPrueba(si: boolean) { prueba = si; }
export const seOyeAlgo = (r?: Ramal) => !prueba && nivel.master > .001 && (r ? nivel[r] > .001 : nivel.sfx > .001 || nivel.music > .001);

const suave = (p: AudioParam, v: number, t: number, en = c!.ctx.currentTime) => { p.cancelScheduledValues(en); p.setTargetAtTime(v, en, t); };

/** El eco de una sala: un rebote corto que se apaga, distinto en cada oído. */
function sala(ctx: BaseAudioContext, dura = .9) {
  const n = Math.floor(ctx.sampleRate * dura), b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let canal = 0; canal < 2; canal++) {
    const d = b.getChannelData(canal); let s = 12345 + canal * 777, bajo = 0;
    for (let i = Math.floor(ctx.sampleRate * .012); i < n; i++) {
      s = (s * 1103515245 + 12345) & 0x7fffffff;
      // Lo agudo se apaga antes que lo grave, como en un cuarto de verdad.
      const u = i / n, brillo = .62 - .5 * u; bajo += ((s / 0x3fffffff - 1) - bajo) * brillo;
      d[i] = bajo * Math.exp(-5.6 * u);
    }
  }
  return b;
}

export function consola(): Consola | null {
  if (prueba) return null;
  if (!c) {
    try {
      const ctx = new AudioContext(), g = (v: number) => { const q = ctx.createGain(); q.gain.value = v; return q; };
      // El freno: si se juntan varios golpes, se aprietan en vez de tronar. Por su cuenta sube 3.4 dB, y la salida se los quita.
      const freno = ctx.createDynamicsCompressor(); freno.threshold.value = -6; freno.knee.value = 0; freno.ratio.value = 20; freno.attack.value = .002; freno.release.value = .14;
      const salida = g(db(-3.4)); freno.connect(salida).connect(ctx.destination);
      const oye = () => { const o = ctx.createAnalyser(); o.fftSize = 1024; return o; };
      const tapa = ctx.createBiquadFilter(); tapa.type = 'lowpass'; tapa.frequency.value = 20000; tapa.Q.value = .4;
      const eco = g(.5), cuarto = ctx.createConvolver(); cuarto.normalize = true; cuarto.buffer = sala(ctx);
      c = { ctx, musica: g(1), tapa, agacha: g(1), efectos: g(1), vol: { music: g(0), sfx: g(0) }, oido: { music: oye(), sfx: oye() }, manda: { music: g(.2), sfx: g(.1) }, eco };
      c.musica.connect(c.tapa).connect(c.agacha).connect(c.vol.music); c.efectos.connect(c.vol.sfx);
      for (const r of ['music', 'sfx'] as const) { c.vol[r].connect(freno); c.vol[r].connect(c.oido[r]); c.vol[r].connect(c.manda[r]).connect(cuarto); }
      cuarto.connect(eco).connect(freno);
      pon(0);
      // En otra pestaña, o con la app guardada, el juego se calla. Al volver sigue donde iba.
      document.addEventListener('visibilitychange', () => { if (!c) return; if (document.hidden) void c.ctx.suspend().catch(() => {}); else if (seOyeAlgo()) void c.ctx.resume().catch(() => {}); });
    } catch { return null; }
  }
  return c;
}
/** La consola despierta y lista para sonar, o nada si todo está callado. */
export function lista(r: Ramal): Consola | null {
  if (!seOyeAlgo(r)) return null;
  const q = consola(); if (!q) return null;
  if (q.ctx.state !== 'running' && !document.hidden) void q.ctx.resume().catch(() => {});
  return q;
}
/** Con el primer toque: los celulares no dejan sonar nada antes. */
export function despierta() { const q = consola(); if (q && q.ctx.state !== 'running' && !document.hidden) void q.ctx.resume().catch(() => {}); }

function pon(t = .03) {
  if (!c) return;
  for (const r of ['music', 'sfx'] as const) { const v = nivel.master * nivel[r] * PESO[r]; if (t) suave(c.vol[r].gain, v, t); else c.vol[r].gain.value = v; }
}
export function volumenes(master: number, music: number, sfx: number) {
  const a = (v: number) => Math.max(0, Math.min(1, v)); nivel.master = a(master); nivel.music = a(music); nivel.sfx = a(sfx); pon();
}

let hasta = 0;
/** Algo importante: la música se agacha ese rato para dejarlo oír. */
export function importante(ms: number, cuanto = -7) {
  hasta = performance.now() + ms; if (!c) return;
  const t = c.ctx.currentTime, g = c.agacha.gain; suave(g, db(cuanto), .025); g.setTargetAtTime(1, t + ms / 1000, .22);
}
export const hayImportante = () => performance.now() < hasta;

/** En pausa la música sigue, pero se oye como desde el otro cuarto. */
export function tapada(si: boolean) { if (c) { suave(c.tapa.frequency, si ? 620 : 20000, si ? .09 : .05); suave(c.musica.gain, si ? .62 : 1, .1); } }

/** Cuánto rebota el lugar donde estás: 0 es la azotea, 1 es una sala, 2 es la bóveda. */
export function rebota(cuanto: number) { if (c) suave(c.eco.gain, .5 * cuanto, .3); }

const muestra = new Uint8Array(1024);
/** Qué tan fuerte suena ahora mismo: 0 es silencio, 1 es el tope del medidor de Ajustes. Se lee en escala de oído. */
export function medidor(r: Ramal) {
  if (!c || c.ctx.state !== 'running') return 0;
  c.oido[r].getByteTimeDomainData(muestra); let pico = 0; for (const v of muestra) pico = Math.max(pico, Math.abs(v - 128));
  return pico < 2 ? 0 : Math.min(1, (pico / 56) ** .6);
}
