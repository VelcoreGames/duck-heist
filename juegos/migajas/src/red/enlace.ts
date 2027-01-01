// Lo que se mandan los dos aparatos: paquetes chicos y seguidos. Cada uno lleva cómo va todo en ese momento (una
// foto) y las cosas que pasaron una vez (sucesos), que se repiten hasta que el otro lado diga que ya las tiene.
import type { Via } from './cable.ts';

/** Qué pasó, a qué hora del que lo manda, y sus datos. */
export type Suceso = [string, number, ...unknown[]];
export interface Paquete {
  /** Sesión, número de paquete, hora de quien manda, último suceso recibido, si oye directo y si su ventana está escondida. */
  s: number; n: number; t: number; a: number; d: boolean; o: boolean;
  /** Para medir la ida y vuelta: la hora que venía en tu último paquete y cuánto tardó en contestarse. */
  e: [number, number] | null;
  v?: [number, Suceso][];
  /** Cada cuántos milisegundos conviene mandar por el servidor. Lo dice quien abrió, que sabe cuántos van por ahí. */
  c?: number;
  f: unknown;
}
/** Un suceso más largo que esto va en trozos, y en un paquete no viaja más que lo que cabe: así se pierde menos y se repite menos. */
const LARGO = 2400, TROZO = 1500, CABE = { directa: 4200, servidor: 90000 };
const redondo = (n: number) => Math.round(n * 10) / 10;
const entre = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));

interface Apunte { id: number; v: Suceso; veces: number; hora: number; mide: number }

/** Un lado de la conversación. Reparte los sucesos en orden y dice a qué hora del otro hay que dibujar. */
export class Enlace<F> {
  rtt = 0; ultimo = -1e9; oculto = false;
  /** Hasta qué suceso del otro ya se tiene. */
  recibido = 0;
  private n = 0; private id = 0; private cola: Apunte[] = []; private trozos: string[] = [];
  private sueltos = new Map<number, Suceso>(); private visto = 0; private suHora = 0; private miHora = 0; private confirmado = 0;
  private fotos: { t: number; a: number; f: F }[] = [];
  private llegadas: number[] = []; private piso = Infinity; private pisoAntes = Infinity; private cambioPiso = 0; private cada = 40; private atraso = 90; private reloj = -Infinity;

  readonly sesion: number;
  constructor(sesion: number) { this.sesion = sesion; }

  /** Apunta algo que pasó. Regresa su número: cuando el otro lado confirme uno igual o mayor, ya lo tiene. */
  pasa(que: string, ...datos: unknown[]): number { return this.repite([que, redondo(performance.now()), ...datos]); }
  /** Lo mismo, con la hora que ya traía. */
  repite(v: Suceso): number {
    const j = JSON.stringify(v), mete = (q: Suceso, mide: number) => { this.cola.push({ id: ++this.id, v: q, veces: 0, hora: 0, mide }); };
    if (j.length <= LARGO) mete(v, j.length); else for (let i = 0, n = Math.ceil(j.length / TROZO); i < n; i++) mete(['~', v[1], i, n, j.slice(i * TROZO, (i + 1) * TROZO)], TROZO * 1.2);
    return this.id;
  }

  arma(f: unknown, via: Via): Paquete {
    const t = performance.now(), v: [number, Suceso][] = []; let cabe = CABE[via];
    // Directo se pueden perder paquetes: lo que pasó va repetido. Por el servidor llegan todos; solo se repite si algo salió mal.
    for (const s of this.cola) {
      const toca = !s.veces || (via === 'directa' ? s.mide < 400 && s.veces < 3 || t - s.hora > this.rtt + 40 : t - s.hora > this.rtt + 600); if (!toca) continue;
      if (v.length && s.mide > cabe || v.length >= 60) break; cabe -= s.mide; s.veces++; s.hora = t; v.push([s.id, s.v]);
    }
    return { s: this.sesion, n: ++this.n, t: redondo(t), a: this.recibido, d: false, o: globalThis.document?.hidden ?? false, e: this.suHora ? [this.suHora, redondo(t - this.miHora)] : null, ...(v.length ? { v } : null), f };
  }

  /** Regresa los sucesos nuevos, en orden, o `null` si el paquete ya había llegado. */
  llega(p: Paquete): Suceso[] | null {
    const t = performance.now(), nuevos: Suceso[] = [];
    this.ultimo = t; this.oculto = p.o;
    if (p.a > this.confirmado) { this.confirmado = p.a; this.cola = this.cola.filter(s => s.id > p.a); }
    for (const [id, v] of p.v ?? []) if (id > this.recibido) this.sueltos.set(id, v);
    for (let v = this.sueltos.get(this.recibido + 1); v; v = this.sueltos.get(this.recibido + 1)) { this.sueltos.delete(++this.recibido); const q = this.junta(v); if (q) nuevos.push(q); }
    if (p.n <= this.visto) return nuevos.length ? nuevos : null;
    if (p.e) { const r = Math.max(0, t - p.e[0] - p.e[1]); this.rtt = this.rtt ? this.rtt + (r - this.rtt) * .12 : r; }
    const previa = this.fotos[this.fotos.length - 1];
    if (previa) this.cada += (entre(p.t - previa.t, 10, 250) - this.cada) * .1;
    this.visto = p.n; this.suHora = p.t; this.miHora = t; this.fotos.push({ t: p.t, a: p.a, f: p.f as F }); if (this.fotos.length > 90) this.fotos.shift();
    // Lo más rápido que ha llegado algo en los últimos segundos es la medida; lo demás es lo que varía la red.
    const tarda = t - p.t; if (t - this.cambioPiso > 5000) { this.pisoAntes = this.piso; this.piso = Infinity; this.cambioPiso = t; }
    this.piso = Math.min(this.piso, tarda); this.llegadas.push(tarda); if (this.llegadas.length > 60) this.llegadas.shift();
    return nuevos;
  }
  /** Pega los trozos de un suceso largo. Llegan en orden, así que basta con irlos sumando. */
  private junta(v: Suceso): Suceso | null {
    if (v[0] !== '~') return v; const [, , i, n, j] = v as [string, number, number, number, string];
    if (!i) this.trozos = []; this.trozos.push(j); return i === n - 1 ? JSON.parse(this.trozos.join('')) as Suceso : null;
  }
  private get minimo() { return Math.min(this.piso, this.pisoAntes); }

  /** La hora del otro que toca dibujar: un poquito atrás, lo justo para que nunca falte la foto siguiente. */
  hora(): number {
    if (!this.fotos.length) return -Infinity;
    const m = this.minimo, v = this.llegadas.map(l => l - m).sort((a, b) => a - b), meta = entre(this.cada * 1.15 + v[Math.floor(v.length * .93)] + 6, 35, 380);
    this.atraso += entre(meta - this.atraso, -.4, 2.5);
    return this.reloj = Math.max(this.reloj, performance.now() - m - this.atraso);
  }
  /** Las dos fotos entre las que cae esa hora y qué tan cerca va de la segunda. Pasada la última, sigue de largo tantito. */
  par(h: number): { a: { t: number; a: number; f: F }; b: { t: number; f: F }; k: number; pasado: number } | null {
    const q = this.fotos; if (!q.length || h < q[0].t) return null;
    while (q.length > 2 && q[1].t <= h) q.shift();
    const a = q.length > 1 && q[1].t <= h ? q[1] : q[0], b = a === q[0] ? q[1] : undefined;
    return b ? { a, b, k: entre((h - a.t) / Math.max(1, b.t - a.t), 0, 1), pasado: 0 } : { a, b: a, k: 0, pasado: entre(h - a.t, 0, 100) };
  }
  get reciente(): F | null { return this.fotos[this.fotos.length - 1]?.f ?? null; }
  /** Milisegundos atrás que se está viendo al otro, contando lo que tarda la red. */
  get detras() { return this.atraso + this.rtt / 2; }
}
