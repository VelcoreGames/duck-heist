// Los pedazos de suelo ya pintados. Se piden a otros hilos, primero los de más cerca; si el aparato no los tiene, se pintan aquí por ratitos.
import type { Bioma } from '../motor/biomas.ts';
import { N, type Isla } from '../motor/datos.ts';
import type { Tierra } from '../motor/mundo.ts';
import type { Encargo, Entrega } from './obrero.ts';
import { LADO, pintaSuelo, tonoSuelo, TROZO } from './suelo.ts';

export interface Trozo { cuadros: HTMLCanvasElement[]; listo: boolean; uso: number; cx: number; cy: number; isla: Isla; bioma: Bioma; suelo: Uint8Array; /** Color parejo mientras tanto. */ boceto: HTMLCanvasElement | null; gen: Generator<Uint32Array | null> | null }
const lienzo = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const aCuadro = (f: Uint32Array) => { const c = lienzo(LADO, LADO), x = c.getContext('2d')!; x.putImageData(new ImageData(new Uint8ClampedArray(f.buffer as ArrayBuffer, f.byteOffset, f.byteLength), LADO, LADO), 0, 0); return c; };

interface Obrero { w: Worker; n: number; z: Trozo | null }
let cuadrilla: Obrero[] | null | undefined, cuenta = 0; const dueno = new Set<Suelos>();
function junta(): Obrero[] | null {
  if (cuadrilla !== undefined) return cuadrilla; cuadrilla = []; try {
    const n = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 2) - 1)); for (let k = 0; k < n; k++) {
      const o: Obrero = { w: new Worker(new URL('./obrero.ts', import.meta.url), { type: 'module' }), n: 0, z: null };
      o.w.onmessage = (e: MessageEvent<Entrega>) => { if (e.data.n !== o.n || !o.z) return; if (e.data.f) { o.z.cuadros.push(aCuadro(e.data.f)); o.z.boceto = null; return; } o.z.listo = true; o.z = null; for (const d of dueno) d.reparte(); };
      o.w.onerror = () => { cuadrilla = null; }; cuadrilla.push(o);
    }
  } catch { cuadrilla = null; } return cuadrilla;
}
export class Suelos {
  private m = new Map<string, Trozo>(); private cola: Trozo[] = []; t = 0; /** Lo que se está viendo, en pedazos: de ahí sale qué urge más. */ x = 0; y = 0;
  constructor() { dueno.add(this); }
  cierra() { dueno.delete(this); this.m.clear(); this.cola = []; }
  da(isla: Isla, t: Tierra, cx: number, cy: number): Trozo {
    const fuera = cx < 0 || cy < 0 || cx >= N / TROZO || cy >= N / TROZO, k = fuera ? `${isla}|mar` : `${isla}|${cx}|${cy}`; let z = this.m.get(k);
    if (!z) { const X = fuera ? -5 : cx, Y = fuera ? -5 : cy; z = { cuadros: [], listo: false, uso: 0, cx: X, cy: Y, isla, bioma: t.bioma, suelo: t.suelo, boceto: this.esboza(t.bioma, t.suelo, X, Y), gen: null }; this.m.set(k, z); this.cola.push(z); this.reparte(); } z.uso = this.t; return z;
  }
  private esboza(isla: Bioma, s: Uint8Array, cx: number, cy: number) { const c = lienzo(TROZO, TROZO), g = c.getContext('2d')!, d = g.createImageData(TROZO, TROZO), e = new Uint32Array(d.data.buffer); for (let y = 0; y < TROZO; y++) for (let x = 0; x < TROZO; x++) { const X = cx * TROZO + x, Y = cy * TROZO + y; e[y * TROZO + x] = tonoSuelo(isla, X < 0 || Y < 0 || X >= N || Y >= N ? 0 : s[Y * N + X]); } g.putImageData(d, 0, 0); return c; }
  private urge() { let m = -1, d = 1e9; this.cola.forEach((z, k) => { const q = z.cx < 0 ? 3 : Math.hypot(z.cx + .5 - this.x, z.cy + .5 - this.y); if (q < d) { d = q; m = k; } }); return m < 0 ? null : this.cola.splice(m, 1)[0]; }
  reparte() { const l = junta(); if (!l) return; for (const o of l) { if (o.z) continue; const z = this.urge(); if (!z) return; o.z = z; o.n = ++cuenta; const e: Encargo = { n: o.n, bioma: z.bioma, suelo: z.suelo, cx: z.cx, cy: z.cy }; o.w.postMessage(e); } }
  private aqui: Trozo | null = null;
  /** Sin otros hilos: avanza lo pendiente durante unos milisegundos. */
  avanza(ms: number) {
    if (junta()) return; for (const z of this.m.values()) if (!z.listo && !z.gen && z !== this.aqui && !this.cola.includes(z)) this.cola.push(z);
    const t0 = performance.now(); while (performance.now() - t0 < ms) { const z = this.aqui ??= this.urge(); if (!z) return; if (!z.gen) { z.cuadros = []; z.gen = pintaSuelo(z.bioma, z.suelo, z.cx, z.cy); } const r = z.gen.next(); if (r.done) { z.listo = true; z.gen = this.aqui = null; } else if (r.value) { z.cuadros.push(aCuadro(r.value.slice())); z.boceto = null; } }
  }
  /** Suelta lo que ya no se ve. */
  limpia(isla: Isla, tope: number) { if (this.m.size > tope) for (const [k, z] of this.m) if (z.isla !== isla || this.t - z.uso > 5) { this.m.delete(k); this.cola = this.cola.filter(q => q !== z); } }
}
