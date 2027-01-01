// La banda que toca en vivo: lee la partitura unos instantes antes de que suene, con el reloj del audio, y por eso nunca se atrasa
// aunque el juego se trabe. Cada pista entra o sale según la tensión de la sala, sin cortar la canción.
import { CANCIONES, type Tema } from './canciones';
import { banda, prepara, TONOS, type Golpe, type Tono } from './cinta';
import { consola, db, lista, tapada } from './mezcla';
import { columpio, compone, type Cancion, type Obra } from './partitura';

/** Cuánto tarda en apagarse cada instrumento cuando acaba su nota, en segundos. Los que no están se cortan casi en seco. */
const SUELTA: Partial<Record<Tono, number>> = { vibra: .3, celesta: .45, rhodes: .16, piano: .1, guitarra: .12, contrabajo: .07, cuerdas: .16, coro: .22, timbal: .5, marimba: .2, pizz: .15, metales: .07, acordeon: .06 };
const ENTRA: Partial<Record<Tono, number>> = { cuerdas: .05, coro: .09, organo: .008, acordeon: .018 };
/** Estos se dejan sonar: su nota no se corta al acabar el tiempo escrito. */
const LIBRES = new Set<Tono>(['vibra', 'celesta', 'pizz', 'marimba', 'timbal', 'apagada']);
/** Lo grave se baja parejo en todas las canciones: así se oye la tonada también en la bocina de un celular. */
const AJUSTE: Partial<Record<Tono | Golpe, number>> = { contrabajo: -5.5, bajo: -5, tuba: -3, timbal: -3, bombo: -3.5, bombojazz: -4, tom3: -2, organo: -1, rhodes: 1.5, piano: 1.5, guitarra: 1, cuerdas: 2, coro: 1.5 };
const MAX = 72;

/** Una nota suelta de un instrumento. Sirve para la canción y para los remates. */
export function pulsa(ctx: BaseAudioContext, a: AudioNode, que: Tono | Golpe, t: number, o: { nota?: number; dura?: number; fuerza?: number; db?: number } = {}) {
  if (!banda.audio) return null;
  const f = ctx.createBufferSource(), g = ctx.createGain(), fuerza = o.fuerza ?? .9, v = db((o.db ?? 0) + (AJUSTE[que] ?? 0)) * fuerza ** 1.5, tono = TONOS[que as Tono];
  f.buffer = banda.audio; f.connect(g).connect(a);
  if (!tono || o.nota === undefined) { const c = banda.clips[que], [desde, dura] = c[Math.floor(Math.random() * c.length)]; f.playbackRate.value = 1 + (Math.random() - .5) * .03; g.gain.value = v; f.start(t, desde + banda.corrido, dura); return { f, g, fin: t + dura }; }
  let i = 0; tono.n.forEach((n, k) => { if (Math.abs(n - o.nota!) < Math.abs(tono.n[i] - o.nota!)) i = k; });
  const [desde, hay] = banda.clips[que][i], r = 2 ** ((o.nota - tono.n[i] + (tono.afina?.[i] ?? 0) / 100) / 12), inicio = desde + banda.corrido, sale = SUELTA[que as Tono] ?? .045, entra = ENTRA[que as Tono] ?? .002;
  f.playbackRate.value = r;
  let dura = o.dura ?? hay; if (LIBRES.has(que as Tono)) dura = Math.max(dura, .5);
  if (tono.lazo) { f.loop = true; f.loopStart = inicio + tono.lazo[0]; f.loopEnd = inicio + tono.lazo[1]; } else dura = Math.min(dura, hay / r - sale);
  dura = Math.max(.04, dura); const fin = t + dura + sale;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + entra); g.gain.setValueAtTime(v, t + dura); g.gain.linearRampToValueAtTime(0, fin);
  if (tono.lazo) { f.start(t, inicio); f.stop(fin + .01); } else f.start(t, inicio, (dura + sale) * r + .01);
  return { f, g, fin };
}

export interface Estado { /** De 0 a 1: decide quién toca. */ tension: number; /** Más rápido: 1.04 es cuatro por ciento. */ prisa: number; /** Medios tonos arriba. */ sube: number }
const obras = new Map<Tema, Obra>();
export const obraDe = (t: Tema) => { let o = obras.get(t); if (!o) obras.set(t, o = compone(CANCIONES[t])); return o; };

/** Una canción sonando. No sabe del juego: se le dice cuánta tensión hay y hasta qué segundo debe dejar escrito. */
export class Tocada {
  readonly obra: Obra; readonly cancion: Cancion; readonly canal: GainNode; paso: number; compasEn: number; vivas = 0; tarde = 0;
  private buses: GainNode[]; private suenan: boolean[]; private unidad: number; private sube = 0; private vuelta = 0; private sigue: Estado; private notas = new Set<AudioBufferSourceNode>();
  constructor(private ctx: BaseAudioContext, a: AudioNode, readonly tema: Tema, cuando: number, desde = 0, e: Estado = { tension: .3, prisa: 1, sube: 0 }) {
    this.cancion = CANCIONES[tema]; this.obra = obraDe(tema); this.paso = desde % this.obra.pasos; this.compasEn = cuando; this.sigue = { ...e }; this.unidad = 15 / (this.cancion.bpm * e.prisa); this.sube = e.sube;
    this.canal = ctx.createGain(); this.canal.gain.value = db(this.cancion.vol ?? 0); this.canal.connect(a);
    this.suenan = this.obra.pistas.map(p => this.toca(p, e.tension, false));
    this.buses = this.obra.pistas.map((p, i) => { const g = ctx.createGain(); g.gain.value = this.suenan[i] ? db(p.vol) : 0; if (p.pan) { const s = ctx.createStereoPanner(); s.pan.value = p.pan; g.connect(s).connect(this.canal); } else g.connect(this.canal); return g; });
  }
  /** Con tantito margen al bajar, para que nadie entre y salga por un guardia de diferencia. */
  private toca(p: Obra['pistas'][number], t: number, ya: boolean) { return t >= p.desde - (ya && p.desde > 0 ? .05 : 0) && t <= p.hasta + (ya ? .02 : 0); }
  pon(e: Estado) { this.sigue = { ...e }; }
  private acomoda(t: number) {
    this.obra.pistas.forEach((p, i) => { const si = this.toca(p, this.sigue.tension, this.suenan[i]); if (si === this.suenan[i]) return; this.suenan[i] = si; const g = this.buses[i].gain; g.cancelScheduledValues(t); g.setTargetAtTime(si ? db(p.vol) : 0, t, si ? .03 : .25); });
  }
  /** Deja escritas las notas que caen antes de `hasta`. */
  agenda(hasta: number, ahora = this.ctx.currentTime) {
    const { porCompas: pc, pasos, eventos, pistas } = this.obra;
    for (;;) {
      const s = this.paso % pc; let t = this.compasEn + columpio(this.cancion, s) * this.unidad; if (t >= hasta) return;
      // El juego se trabó más de lo que había escrito: el compás se corre en vez de tocar todo junto.
      if (t < ahora) { this.tarde += ahora + .03 - t; this.compasEn += ahora + .03 - t; t = ahora + .03; }
      // Los que entran o salen lo hacen a tiempo. La prisa y el tono cambian solo al empezar un compás.
      if (s % 4 === 0) this.acomoda(t);
      for (const e of eventos[this.paso]) {
        if (!this.suenan[e.pista] || e.en && this.vuelta % e.en[1] !== e.en[0] || e.azar && Math.random() < .45 || this.vivas >= MAX) continue;
        const p = pistas[e.pista], cae = this.compasEn + columpio(this.cancion, s, e.corre ?? 0) * this.unidad + Math.random() * (p.golpe ? .004 : .009), fin = this.compasEn + columpio(this.cancion, s, (e.corre ?? 0) + e.largo) * this.unidad, fuerza = e.fuerza * (.92 + Math.random() * .12);
        if (p.golpe) this.anota(pulsa(this.ctx, this.buses[e.pista], p.toca, cae, { fuerza }));
        // Un acorde se toca con las notas apenas separadas, como una mano de verdad.
        else e.notas.forEach((n, k) => this.anota(pulsa(this.ctx, this.buses[e.pista], p.toca, cae + k * .004, { nota: n + this.sube, dura: Math.max(.05, fin - cae - .012), fuerza, db: e.notas.length > 1 ? -2 : 0 })));
      }
      this.paso++;
      if (this.paso % pc === 0) { this.compasEn += pc * this.unidad; this.unidad = 15 / (this.cancion.bpm * this.sigue.prisa); this.sube = this.sigue.sube; }
      if (this.paso >= pasos) { this.paso = 0; this.vuelta++; }
    }
  }
  private anota(v: ReturnType<typeof pulsa>) { if (!v) return; this.vivas++; this.notas.add(v.f); v.f.onended = () => { this.vivas--; this.notas.delete(v.f); v.g.disconnect(); }; }
  /** El acorde que está sonando, para que los remates caigan en el mismo tono. */
  tono() { const a = this.obra.acordes[Math.max(0, this.paso - 1)]; return { raiz: (a.raiz + this.sube + 12) % 12, menor: a.tonos.includes(3) && !a.tonos.includes(4) }; }
  /** En qué parte va, para retomarla al volver. */
  parte() { let q = 0; for (const i of this.obra.inicios) if (i <= this.paso) q = i; return q; }
  calla(t: number, dura = .35) { const g = this.canal.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + dura); for (const f of this.notas) try { f.stop(t + dura + .02); } catch { /* ya acabó */ } setTimeout(() => this.canal.disconnect(), dura * 1000 + 200); }
}

// ---- Lo que usa el juego
let actual: Tocada | null = null, pedida: Tema | null = null, reloj = 0, pausa = false, callada = 0, tono = { raiz: 2, menor: false }; const guardado = new Map<Tema, number>(), estado: Estado = { tension: .3, prisa: 1, sube: 0 };
/** Cuánto se deja escrito por adelantado. Si el aparato se traba más que eso, la próxima vez se escribe más. */
let adelante = .5;

const conPausa = (): Estado => pausa ? { ...estado, tension: Math.min(.26, estado.tension), prisa: 1 } : estado;
function late() {
  const c = lista('music'); if (!pedida) return;
  if (!c) return; if (!banda.audio) { void prepara(); return; } if (c.ctx.state !== 'running') return;
  const t = c.ctx.currentTime; if (!actual && t < callada) return; if (!actual) actual = new Tocada(c.ctx, c.musica, pedida, t + .07, guardado.get(pedida) ?? 0, conPausa());
  const tarde = actual.tarde; actual.agenda(t + adelante); if (actual.tarde > tarde) adelante = Math.min(1, adelante + .15);
}
/** Cambia de canción. Si es la misma, sigue donde va. */
export function ponCancion(t: Tema | null, desdeCero = false) {
  if (t === pedida) return; const c = actual && consola();
  if (actual && c) { tono = actual.tono(); guardado.set(actual.tema, actual.parte()); actual.calla(c.ctx.currentTime, t ? .32 : .8); }
  actual = null; pedida = t; if (!t) callada = 0; if (t && desdeCero) guardado.delete(t);
  if (t && !reloj) reloj = window.setInterval(late, 70); if (!t && reloj) { clearInterval(reloj); reloj = 0; } late();
}
/** Corta la música para una fanfarria. Lo que toque después empieza cuando pasen esos segundos. */
export function espera(seg: number) { const c = consola(); if (!c || !actual) return; tono = actual.tono(); guardado.delete(actual.tema); actual.calla(c.ctx.currentTime, .5); actual = null; callada = c.ctx.currentTime + seg; }
export function ponEstado(e: Partial<Estado>) { Object.assign(estado, e); actual?.pon(conPausa()); }
export function ponPausa(si: boolean) { pausa = si; tapada(si); actual?.pon(conPausa()); }
export const sonando = () => ({ tema: pedida, tocada: actual, estado: conPausa(), pausa });

/** Un remate de la banda en el tono de la canción: se oye como efecto, así que sale aunque la música esté en cero. */
export type Remate = 'libre' | 'jefe' | 'premio0' | 'premio1' | 'premio2' | 'premio3' | 'premio4' | 'pierde';
export function remata(que: Remate) {
  const c = lista('sfx'); if (!c || !banda.audio) { if (c) void prepara(); return false; }
  const t = c.ctx.currentTime + .01, { raiz, menor } = actual?.tono() ?? tono, base = 60 + (raiz > 6 ? raiz - 12 : raiz), t3 = menor ? 3 : 4, g = c.ctx.createGain(); g.gain.value = db(-5); g.connect(c.efectos); let fin = t;
  const da = (q: Tono | Golpe, en: number, n?: number, dura = .2, vol = 0, fuerza = .95) => { const v = pulsa(c.ctx, g, q, t + en, { nota: n === undefined ? undefined : base + n, dura, db: vol, fuerza }); if (v) fin = Math.max(fin, v.fin); };
  if (que === 'libre') { [0, t3, 7, 12].forEach((n, i) => da('vibra', i * .07, n + 12, .5, -2)); [0, t3, 7].forEach(n => { da('metales', .28, n, .12, -7); da('metales', .44, n, .5, -5); }); da('aro', 0); da('tarola', .28, undefined, 0, -6); da('bombo', .44, undefined, 0, -3); da('platillo', .44, undefined, 0, -14); }
  else if (que === 'jefe') {
    // Fanfarria mayor aunque la canción venga en menor: ya ganaste.
    ([[0, 0], [0, .13], [0, .26], [4, .39], [7, .65], [4, .85], [12, 1.05]] as const).forEach(([n, en], i, l) => { const d = (l[i + 1]?.[1] ?? 2.1) - en - .03; da('sordina', en, n + 12, d, -1); da('metales', en, n, d, -5); da('trombon', en, n - 12, d, -6); });
    [0, 4, 7].forEach(n => { da('cuerdas', 1.05, n + 12, 1.1, -7); da('coro', 1.05, n, 1.1, -10); }); [0, .13, .26, .39, .65, .85].forEach(en => da('tarola', en, undefined, 0, -7)); [0, .39, 1.05].forEach(en => da('timbal', en, -20, .6, -4)); da('bombo', 1.05, undefined, 0, -2); da('platillo', 1.05, undefined, 0, -8); da('campanita', 1.3, undefined, 0, -14);
  } else if (que === 'pierde') { ([[7, 0, .27], [6, .34, .27], [5, .68, .27], [4, 1.02, 1.1]] as const).forEach(([n, en, d]) => { da('sordina', en, n + 7, d, 0); da('trombon', en, n - 5, d, -5); }); da('tuba', 1.02, -24, .5, -3); da('tarola', 1.02, undefined, 0, -9); da('bombo', 1.02, undefined, 0, -5); }
  else {
    const r = Number(que.slice(-1)), escala = [0, 4, 7, 11, 14, 16, 19]; for (let i = 0; i < 3 + r; i++) da(r > 2 ? 'celesta' : 'vibra', i * .062, escala[i] + 12 + (r > 2 ? 7 : 0), .5, -3 + r * .4);
    if (r >= 2) [0, 4, 7].forEach(n => da('cuerdas', .1, n + 12, .5, -9)); if (r >= 3) { [0, 4, 7].forEach(n => da('metales', .3, n, .55, -7)); da('platillo', .3, undefined, 0, -13); da('triangulo', .36, undefined, 0, -12); } if (r >= 4) { [0, 4, 7].forEach(n => da('coro', .3, n + 12, .9, -7)); da('timbal', .3, -20, .6, -5); }
  }
  setTimeout(() => g.disconnect(), (fin - t) * 1000 + 400); return true;
}
