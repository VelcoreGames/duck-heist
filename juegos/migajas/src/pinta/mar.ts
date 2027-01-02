// El mar abierto: el agua, las islas de lejos, los arrecifes, lo que flota, los barcos con su estela y la bruma que lo encierra todo.
import { aIsla, BRUMA, cardumenes, CENTRO, enBruma, viento, type Sitio } from '../motor/carta.ts';
import { C, N, PISTAS, type Isla } from '../motor/datos.ts';
import { fijo } from '../motor/azar.ts';
import type { Motor } from '../motor/motor.ts';
import { lejos, molde } from '../motor/mundo.ts';
import { clave } from '../motor/aspecto.ts';
import type { Jugador } from '../motor/tipos.ts';
import { nieblas, LADO_NIEBLA as M } from './aire.ts';
import { T } from './cosas.ts';
import { traje, type Traje } from './gente.ts';
import { LADO_ISLITA as L, MARGEN, pintaIslita, PUNTO, type Planta } from './islita.ts';
import { aLamina, lamina, type Lamina } from './laminas.ts';
import { css, hex, Lienzo, R } from './lienzo.ts';
import type { Encargo, Entrega } from './obrero.ts';
import { planos } from './tintes.ts';
import { arrecife, gaviota, pezSombra, resto, RUMBOS_BARCO, velero, type Tripulante } from './velero.ts';

interface Lejana { s: Sitio; planta: Planta; boceto: HTMLCanvasElement; base: HTMLCanvasElement | null; espuma: HTMLCanvasElement | null; pide: boolean; gen: ReturnType<typeof pintaIslita> | null; /** Hasta dónde sube la tierra, en casillas de mar: ahí va su nombre. */ alto: number; luces: [number, number, number][] }
interface Gota { x: number; y: number; d: number; t: number; f: number }
export interface Cuadro { g: CanvasRenderingContext2D; bx: number; by: number; w: number; h: number; t: number; dt: number; quieto: boolean; noche: number }
const lienzo = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const aLienzo = (f: Uint32Array, w: number, h: number) => { const c = lienzo(w, h); c.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(f.buffer as ArrayBuffer, f.byteOffset, f.byteLength), w, h), 0, 0); return c; };
/** Un hilo aparte que hace un encargo a la vez. */
class Taller {
  private w: Worker | null | undefined; private n = 0; private al: ((e: Entrega) => void) | null = null;
  private abre() { if (this.w !== undefined) return; try { this.w = new Worker(new URL('./obrero.ts', import.meta.url), { type: 'module' }); this.w.onmessage = (e: MessageEvent<Entrega>) => { if (e.data.n !== this.n) return; const f = this.al; this.al = null; f?.(e.data); }; this.w.onerror = () => { this.w = null; this.al = null; }; } catch { this.w = null; } }
  get libre() { this.abre(); return !!this.w && !this.al; } get falta() { this.abre(); return !this.w; }
  manda(e: { que: 'islita'; planta: Planta } | { que: 'velero'; k: number; q: Tripulante; changos: number; vela: number }, al: (e: Entrega) => void) { this.al = al; this.w!.postMessage({ ...e, n: ++this.n } as Encargo); }
  cierra() { this.w?.terminate(); this.w = undefined; this.al = null; }
}
const PROFUNDO = [10, 32, 46], CLARO = [70, 146, 148], NIEBLA1 = [214, 223, 226], NIEBLA2 = [158, 176, 188];

export class Mar {
  private islas = new Map<Isla, Lejana>(); private barcos = new Map<string, Lamina>(); private tIslas = new Taller(); private tBarcos = new Taller(); private estelas = new Map<string, { l: Gota[]; junta: number }>(); private chico = lienzo(2, 2); private cg = this.chico.getContext('2d')!; private datos: ImageData | null = null; private espera = 0;
  cierra() { this.tIslas.cierra(); this.tBarcos.cierra(); this.suelta(); }
  /** Al bajar a tierra se olvida todo: así, al volver, las islas salen con lo que se haya construido. */
  suelta() { this.islas.clear(); this.estelas.clear(); this.espera = 0; if (this.barcos.size > 150) this.barcos.clear(); }

  // ---- lo que tarda en pintarse
  private lejana(m: Motor, s: Sitio): Lejana {
    let q = this.islas.get(s.isla); if (q) return q; const t = m.mapa.islas[s.isla] ?? molde(s, m.mapa.semilla), planta: Planta = { bioma: s.bioma, suelo: t.suelo, cosa: t.cosa, zona: t.zona, techo: t.techo }, col = planos(s.bioma), e = new Uint32Array(N * N); let alto = N; const luces: [number, number, number][] = [];
    for (let i = 0; i < N * N; i++) { const v = t.suelo[i]; if (v > 1) { e[i] = col[v]; alto = Math.min(alto, Math.floor(i / N)); } const c = t.cosa[i], x = i % N + .5, y = Math.floor(i / N) + .5; if (c === C.faro) luces.push([x, y - 5, 5]); else if (c === C.fogata || c === C.fragua || c === C.horno) luces.push([x, y, 2]); else if (c === C.farol || (c === C.puerta_p || c === C.puerta) || v === 10 && x % 3 < 1 && y % 3 < 1) luces.push([x, y, 1.5]); }
    if (luces.length > 26) luces.splice(26); this.islas.set(s.isla, q = { s, planta, boceto: aLienzo(e, N, N), base: null, espuma: null, pide: false, gen: null, alto: (alto - N / 2) * PUNTO / T, luces }); return q;
  }
  private trabaja(m: Motor, yo: Jugador, ms: number) {
    const l = m.carta.l.map(s => [lejos(s.x, s.y, yo.x + (yo.vx ?? 0) * 1.5, yo.y + (yo.vy ?? 0) * 1.5), s] as const).sort((a, b) => a[0] - b[0]); for (const [d, s] of l) { if (d > 34) break; const q = this.lejana(m, s); if (q.base) continue; if (!this.tIslas.falta) { if (!q.pide && this.tIslas.libre) { q.pide = true; this.tIslas.manda({ que: 'islita', planta: q.planta }, e => { q.base = aLienzo(e.f!, L, L); q.espuma = aLienzo(e.e!, L, L); }); } break; } q.gen ??= pintaIslita(q.planta); const t0 = performance.now(); while (performance.now() - t0 < ms) { const r = q.gen.next(); if (r.done) { q.base = aLienzo(r.value.f, L, L); q.espuma = aLienzo(r.value.espuma, L, L); q.gen = null; break; } } break; }
    for (const [d, s] of l.slice(4)) if (d > 44) this.islas.delete(s.isla);
  }
  private ropa = new Map<string, { q: Tripulante; c: string }>();
  private tripula(j: Jugador) { const k = clave(j.aspecto); let r = this.ropa.get(k); if (!r) { const t: Traje = traje(j.aspecto); this.ropa.set(k, r = { c: k, q: { piel: t.piel, pelo: t.pelo, ropa: t.ropa, gorro: typeof t.gorro === 'number' && t.gorro > 0 } }); } return r; }
  /** El barco en un rumbo. Si todavía no está listo, el rumbo más parecido que sí. */
  private barco(j: Jugador, changos: number, va: boolean): Lamina | null {
    const { q, c } = this.tripula(j), n = RUMBOS_BARCO, k0 = ((Math.round(j.dir / (Math.PI * 2) * n) % n) + n) % n, v = va ? 1 : 0, cl = (k: number, v_ = v) => `${c}|${changos}|${k}|${v_}`, hazla = (k: number, v_: number) => { this.barcos.set(cl(k, v_), aLamina(velero(k, q, changos, v_ ? 1 : .3))); };
    if (this.tBarcos.falta) { if (!this.barcos.has(cl(k0))) hazla(k0, v); return this.barcos.get(cl(k0))!; }
    let listo: Lamina | null = null; for (let d = 0; d <= n / 2 && !listo; d++) for (const s of d ? [d, -d] : [0]) for (const w of [v, 1 - v]) listo ??= this.barcos.get(cl((k0 + s + n) % n, w)) ?? null;
    if (this.tBarcos.libre) busca: for (const w of [v, 1 - v]) for (let d = 0; d <= n / 2; d++) for (const s of d ? [d, -d] : [0]) { const k = (k0 + s + n) % n; if (this.barcos.has(cl(k, w))) continue; this.tBarcos.manda({ que: 'velero', k, q, changos, vela: w ? 1 : .3 }, e => { const f = new Lienzo(e.w!, e.h!, e.ax!, e.ay!); f.d.set(e.f!); this.barcos.set(cl(k, w), aLamina(f)); }); break busca; }
    return listo;
  }
  /** Al zarpar: dice si ya se puede enseñar. */
  prepara(m: Motor, yo: Jugador, agua: boolean) { this.espera++; this.trabaja(m, yo, 24); const s = m.carta.l.find(q => lejos(q.x, q.y, yo.x, yo.y) < 15), b = this.barco(yo, 0, false); return agua && !!b && (!s || !!this.islas.get(s.isla)?.base) || this.espera > 260; }

  // ---- el cuadro
  /** Manchas de agua honda y clara, o la bruma encima: se pintan a un octavo y se agrandan suave. */
  private manto(q: Cuadro, k: number, punto: (x: number, y: number) => number) {
    const E = 8, x0 = Math.floor(q.bx / E) - 1, y0 = Math.floor(q.by / E) - 1, w = Math.ceil(q.w / E) + 3, h = Math.ceil(q.h / E) + 3; if (this.chico.width !== w || this.chico.height !== h || !this.datos) { this.chico.width = w; this.chico.height = h; this.datos = this.cg.createImageData(w, h); } const d = new Uint32Array(this.datos.data.buffer); let hay = false; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = punto(x0 + x, y0 + y); d[y * w + x] = v; if (v) hay = true; } if (!hay) return;
    this.cg.putImageData(this.datos, 0, 0); q.g.imageSmoothingEnabled = true; q.g.globalAlpha = k; q.g.drawImage(this.chico, x0 * E, y0 * E, w * E, h * E); q.g.globalAlpha = 1; q.g.imageSmoothingEnabled = false;
  }
  private cerrado(m: Motor) { return m.pistasLeidas() < PISTAS ? m.carta.de.puerto ?? null : null; }
  pinta(m: Motor, yo: Jugador, agua: (X: number, Y: number) => void, q: Cuadro) {
    const { g, bx, by, w, h, t } = q, n = nieblas(), at = (x: number, y: number) => n[(((y % M) + M) % M) * M + ((x % M) + M) % M], to = m.mapa.clima.que === 'tormenta', vi = viento(m.mapa.semilla, m.mapa.t, to), LA = 384; this.trabaja(m, yo, 6);
    for (let b = Math.floor(by / LA); b * LA < by + h; b++) for (let a = Math.floor(bx / LA); a * LA < bx + w; a++) agua(a * LA, b * LA);
    const ve = (x: number, y: number, r: number) => x * T > bx - r && x * T < bx + w + r && y * T > by - r && y * T < by + h + r, cerca = m.carta.l.filter(s => ve(s.x, s.y, L / 2));
    this.manto(q, 1, (x, y) => { const v = at(x >> 1, y >> 1) * .65 + at((x * 3 + y) >> 2, (y * 3 - x) >> 2) * .35 - .5 - (to ? .12 : 0), c = v < 0 ? PROFUNDO : CLARO, a = v < 0 ? Math.min(.62, -v * 3.4) : Math.min(.3, v * 1.6); return ((Math.round(a * 255) << 24) | c[2] << 16 | c[1] << 8 | c[0]) >>> 0; });
    // Las islas, con su espuma que va y viene
    for (const s of cerca) { const k = this.lejana(m, s), X = Math.round(s.x * T - L / 2), Y = Math.round(s.y * T - L / 2); if (!k.base) { g.imageSmoothingEnabled = true; g.drawImage(k.boceto, X + MARGEN, Y + MARGEN, N * PUNTO, N * PUNTO); g.imageSmoothingEnabled = false; continue; } g.drawImage(k.base, X, Y); const o = t * 1.1 + s.giro; g.globalAlpha = .62 + .38 * Math.sin(o); g.drawImage(k.espuma!, X, Y); g.globalAlpha = .4 - .4 * Math.sin(o); g.drawImage(k.espuma!, X - 1, Y + 2, L, L); g.globalAlpha = 1; }
    const tierra = (x: number, y: number) => cerca.some(s => { const [a, b] = aIsla(s, x, y); return a >= 0 && b >= 0 && a < N && b < N && this.islas.get(s.isla)!.planta.suelo[Math.floor(b) * N + Math.floor(a)] > 1; });
    for (const c of cardumenes(m.carta, m.dia)) if (ve(c.x, c.y, 160)) for (let k = 0; k < 11; k++) { const an = t * (.5 + fijo(k, 1, 7) * .4) + k * 1.9, r = 34 + fijo(k, 2, 7) * 70, X = c.x * T + Math.cos(an) * r, Y = c.y * T + Math.sin(an) * r * .6, iz = Math.sin(an) > 0, l = lamina(`pezs${Math.floor(t * 7 + k) % 4}${iz}`, () => { const f = pezSombra(Math.floor(t * 7 + k) % 4); return iz ? f.espejo() : f; }); g.drawImage(l, Math.round(X - 15), Math.round(Y - 7)); if (Math.floor(t * 1.3 + k * .7) % 9 === 0) { g.strokeStyle = 'rgb(220 240 236 / .5)'; g.beginPath(); g.ellipse(X, Y, 4 + (t * 1.3 + k * .7) % 1 * 9, 2 + (t * 1.3 + k * .7) % 1 * 4, 0, 0, 7); g.stroke(); } }
    // Crestas de ola: nacen, avanzan con el viento y se deshacen
    const G = to ? 62 : 84, dx = Math.cos(vi.a), dy = Math.sin(vi.a) * .7; for (let b = Math.floor(by / G) - 1; b * G < by + h + G; b++) for (let a = Math.floor(bx / G) - 1; a * G < bx + w + G; a++) { const p = 2.6 + fijo(a, b, 5) * 2.4, z = t / p + fijo(a, b, 6), ci = Math.floor(z), f = z - ci; if (fijo(a, b, 11 + ci % 97) > .28 + vi.f * .42) continue; const X = (a + fijo(a, ci, b + 3)) * G + dx * f * 40 * vi.f, Y = (b + fijo(ci, b, a + 4)) * G + dy * f * 40 * vi.f; if (cerca.length && tierra(X / T, Y / T)) continue; const v = Math.floor(fijo(a, b, 8) * 3) + (to && fijo(a, ci, 9) > .5 ? 3 : 0), e = f < .25 || f > .8 ? 0 : 1; g.globalAlpha = Math.sin(f * Math.PI) * .85; const l = lamina(`cresta${v}${e}`, () => cresta(v, e)); g.drawImage(l, Math.round(X - l.ax), Math.round(Y - l.ay)); } g.globalAlpha = 1;
    const gente = [...m.gente.values()].filter(j => j.isla === 'mar'); this.estela(gente, q); const d: [number, () => void][] = [];
    for (const r of m.carta.arrecifes) if (ve(r.x, r.y, 190)) d.push([r.y * T, () => { const k = Math.floor(t * 2.2 + r.x) % 3, l = lamina(`arr${r.v}|${r.r}|${k}`, () => arrecife(r.r, r.v, k)); g.drawImage(l, Math.round(r.x * T - l.ax), Math.round(r.y * T - l.ay)); }]);
    for (const r of m.flotan) if (ve(r.x, r.y, 50)) d.push([r.y * T, () => { const k = Math.floor(t * 2.4 + r.id) % 3, l = lamina(`flo${r.que}${k}`, () => resto(r.que, k)), X = Math.round(r.x * T - l.ax), Y = Math.round(r.y * T - l.ay + Math.sin(t * 1.9 + r.id) * 2); g.drawImage(l, X, Y); if (Math.floor(t * 2 + r.id) % 6 === 0) { g.fillStyle = '#fffbe6'; g.fillRect(X + 40, Y + 6, 1, 9); g.fillRect(X + 36, Y + 10, 9, 1); g.fillRect(X + 39, Y + 9, 3, 3); } }]);
    for (const j of gente) if (ve(j.x, j.y, 120)) d.push([j.y * T + 8, () => this.navio(m, j, q, to)]); d.sort((a, b) => a[0] - b[0]); for (const [, f] of d) f();
    // Gaviotas: dan vueltas sobre las islas y de vez en cuando pasan junto al barco
    if (!to && q.noche < .6) { const vuela = (x: number, y: number, k: number, iz: boolean) => { const X = Math.round(x), Y = Math.round(y), f = Math.sin(t * .9 + k * 2) > .35 ? 3 : Math.floor(t * 7 + k) % 4; g.fillStyle = 'rgb(10 24 32 / .2)'; g.fillRect(X - 6, Y + 62, 13, 2); const l = lamina(`gav${f}${iz}`, () => iz ? gaviota(f).espejo() : gaviota(f)); g.drawImage(l, X - 17, Y - 14); }; for (const s of cerca) for (let k = 0; k < 3; k++) { const an = (t * (.16 + k * .03) + k * 2.1 + s.giro) * (k % 2 ? 1 : -1), r = (3.4 + k * 1.3) * T; vuela(s.x * T + Math.cos(an) * r, s.y * T + Math.sin(an) * r * .6 - 60, k + 1, (Math.sin(an) > 0) === (k % 2 === 1)); } const z = t / 26, ci = Math.floor(z), f = z - ci; if (enBruma(yo.x, yo.y) < .1) for (let k = 0; k < 3; k++) { const iz = fijo(ci, 1, 3) > .5, p = f * (w + 400) - 200 - k * 34; vuela(bx + (iz ? w - p : p), by + h * (.15 + fijo(ci, 2, 3) * .6) + k * 17 + Math.sin(t + k) * 6, k, iz); } }
  }
  /** La bruma: cierra el mar y esconde el puerto hasta tener la bitácora completa. */
  bruma(m: Motor, q: Cuadro) {
    const p = this.cerrado(m), { bx, by, w, h, t } = q, lejano = [[bx, by], [bx + w, by], [bx, by + h], [bx + w, by + h]].some(([x, y]) => Math.hypot(x / T - CENTRO, y / T - CENTRO) > BRUMA - 9), junto = p && p.x * T > bx - 760 && p.x * T < bx + w + 760 && p.y * T > by - 760 && p.y * T < by + h + 760; if (!lejano && !junto) return; const n = nieblas(), at = (x: number, y: number) => n[(((y % M) + M) % M) * M + ((x % M) + M) % M], a1 = Math.floor(t * 1.7), a2 = Math.floor(t * 2.6);
    this.manto(q, 1, (x, y) => { const X = (x + .5) * 8 / T, Y = (y + .5) * 8 / T; let v = lejano ? (Math.hypot(X - CENTRO, Y - CENTRO) - BRUMA + 7) / 17 : 0; if (junto) v = Math.max(v, (14.5 - Math.hypot(X - p!.x, (Y - p!.y) * 1.08)) / 6); if (v <= 0) return 0; const a = at((x >> 1) + a1, y >> 1), b = at((x * 3 >> 2) - a2, (y * 3 >> 2) + 40), s = a * .6 + b * .4, al = Math.max(0, Math.min(1, v * 1.25 + (s - .5) * 2.1 * (1 - v * .45) - .12)); if (al <= 0) return 0; const k = Math.max(0, Math.min(1, (s - .32) * 2.6)), c = (i: number) => Math.round(NIEBLA2[i] + (NIEBLA1[i] - NIEBLA2[i]) * k); return ((Math.round(al * 250) << 24) | c(2) << 16 | c(1) << 8 | c(0)) >>> 0; });
  }
  private navio(m: Motor, j: Jugador, q: Cuadro, to: boolean) {
    const { g, t } = q, ch = Math.min(4, m.animales.filter(a => a.tipo === 'chango' && a.dueno === j.id && a.isla === 'mar').length), v = Math.hypot(j.vx ?? 0, j.vy ?? 0), l = this.barco(j, ch, j.anda || v > 1.6), me = Math.sin(t * (to ? 2.6 : 1.5) + j.x * .2) * (to ? 4 : 2), X = j.x * T, Y = j.y * T; if (!l) return;
    g.fillStyle = 'rgb(8 26 36 / .34)'; g.beginPath(); g.save(); g.translate(X + 5, Y + 7); g.scale(1, .8); g.rotate(j.dir); g.ellipse(2, 0, 56, 23, 0, 0, 7); g.restore(); g.fill(); g.strokeStyle = 'rgb(214 236 230 / .55)'; g.lineWidth = 2; g.beginPath(); g.save(); g.translate(X, Y + 2); g.scale(1, .8); g.rotate(j.dir); g.ellipse(0, 0, 51 + me, 21 + me * .5, 0, .3, 5.98); g.restore(); g.stroke();
    if (j.herido > 0 && Math.floor(t * 14) % 2) g.globalAlpha = .5; g.drawImage(l, Math.round(X - l.ax), Math.round(Y - l.ay + me)); g.globalAlpha = 1;
    if (j.pesca) { const a = j.dir + 1.35, px = X + Math.cos(a) * 74, py = Y + Math.sin(a) * 58 + Math.sin(t * 3) * 2, sx = X - Math.cos(j.dir) * 26 + Math.cos(a) * 16, sy = Y - Math.sin(j.dir) * 21 - 34 + Math.sin(a) * 10, pica = j.pesca.falta < .5; g.strokeStyle = css(R.madera[3]); g.lineWidth = 2; g.beginPath(); g.moveTo(sx - Math.cos(a) * 12, sy + 8); g.lineTo(sx + Math.cos(a) * 12, sy - 10); g.stroke(); g.strokeStyle = 'rgb(240 236 226 / .7)'; g.lineWidth = 1; g.beginPath(); g.moveTo(sx + Math.cos(a) * 12, sy - 10); g.quadraticCurveTo((sx + px) / 2, Math.max(sy, py) - 6, px, py - 3); g.stroke(); g.fillStyle = css(R.rojo[3]); g.fillRect(Math.round(px) - 2, Math.round(py) - (pica ? 1 : 5), 5, 5); g.fillStyle = css(R.hueso[4]); g.fillRect(Math.round(px) - 2, Math.round(py) + (pica ? 4 : 0), 5, 3); g.strokeStyle = 'rgb(226 240 236 / .5)'; g.beginPath(); g.ellipse(px + .5, py + 4, 7 + Math.sin(t * 3) * 2, 2.6, 0, 0, 7); g.stroke(); }
  }
  private estela(gente: Jugador[], q: Cuadro) {
    const { g } = q; for (const j of gente) { let e = this.estelas.get(j.id); if (!e) this.estelas.set(j.id, e = { l: [], junta: 0 }); const v = Math.hypot(j.vx ?? 0, j.vy ?? 0); e.junta += v * T * q.dt; if (e.junta > 6) { e.junta = 0; if (v > .7) e.l.push({ x: j.x * T - Math.cos(j.dir) * 40, y: j.y * T - Math.sin(j.dir) * 32, d: j.dir, t: 0, f: Math.min(1, v / 5) }); if (e.l.length > 170) e.l.shift(); } }
    for (const [id, e] of this.estelas) { for (const p of e.l) {
        p.t += q.dt; const k = p.t / 2.9; if (k >= 1) continue; const nx = -Math.sin(p.d), ny = Math.cos(p.d) * .8, tx = Math.cos(p.d), ty = Math.sin(p.d) * .8, u = Math.round(p.x * 3), w = Math.round(p.y * 3), ab = 8 + k * 38;
        // Espuma suelta: tupida junto a la popa, se abre, se adelgaza y se deshace.
        for (let n = 0; n < 7; n++) { const o = fijo(u, w, 11 + n), b = fijo(w, u, 31 + n), borde = n < 4, v = borde ? (n % 2 ? 1 : -1) * (ab + (o - .5) * (4 + k * 18)) : (o - .5) * ab * 1.5, z = (b - .5) * 11, vive = borde ? 1 - k : .55 - k * 1.2; if (b > vive * 1.15) continue; const r = o > .72 ? 4 : 2; g.fillStyle = `rgb(222 240 234 / ${(Math.min(1, vive) * p.f * (borde ? .62 : .42) * (.55 + b * .45)).toFixed(2)})`; g.fillRect(Math.round((p.x + nx * v + tx * z) / 2) * 2, Math.round((p.y + ny * v + ty * z) / 2) * 2, r, 2); }
      } e.l = e.l.filter(p => p.t < 2.9); if (!gente.some(j => j.id === id) && !e.l.length) this.estelas.delete(id); }
  }
  /** Las luces que se ven de noche: farol de cada barco, pueblos, faros y lava. En casillas: x, y, qué tan grande. */
  luces(m: Motor, bx: number, by: number, w: number, h: number): [number, number, number][] {
    const l: [number, number, number][] = [], p = this.cerrado(m); for (const j of m.gente.values()) if (j.isla === 'mar') l.push([j.x - Math.cos(j.dir) * .3, j.y - Math.sin(j.dir) * .25 - .5, 4.6]); for (const q of this.islas.values()) { if (q.s === p || q.s.x * T < bx - 500 || q.s.x * T > bx + w + 500 || q.s.y * T < by - 500 || q.s.y * T > by + h + 500) continue; for (const [x, y, r] of q.luces) l.push([q.s.x + (x - N / 2) * PUNTO / T, q.s.y + (y - N / 2) * PUNTO / T, r]); } return l;
  }
  /** Dónde va el nombre de cada isla que se ve. */
  nombres(m: Motor): [Sitio, number][] { const p = this.cerrado(m); return [...this.islas.values()].filter(q => q.s !== p && m.vista(q.s.isla)).map(q => [q.s, q.s.y + q.alto]); }
}
function cresta(v: number, e: number) { const a = [18, 26, 14, 34, 44, 28][v], f = new Lienzo(a + 8, 12, a / 2 + 4, 6), c = hex(v > 2 ? '#eef8f4' : '#b6dbd4'), c2 = hex('#6fb0ae', 200); for (let x = 0; x < a; x++) { const k = x / a * 2 - 1, y = 7 - (1 - k * k) * (v > 2 ? 4.5 : 3); if (e || Math.abs(k) < .6) { f.p(x + 4, y, c); if (v > 2 && Math.abs(k) < .7) f.p(x + 4, y + 1, c); if (Math.abs(k) < .75) f.p(x + 5, y + (v > 2 ? 3 : 2), c2); } } return f; }
