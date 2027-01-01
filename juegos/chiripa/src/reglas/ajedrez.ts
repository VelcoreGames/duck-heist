// Ajedrez completo: enroque, peón al paso, coronación, jaque mate, ahogado, tablas por repetición, por 50 jugadas y por falta de piezas.
// Casilla 0 es la de arriba a la izquierda (a8) y 63 la de abajo a la derecha (h1).
// Piezas: 1 peón, 2 caballo, 3 alfil, 4 torre, 5 dama, 6 rey. Las blancas (lugar 0) son positivas y las negras, negativas.
import type { Final, Jugada, Reglas } from '../tipos.ts';

export interface Ajedrez { t: number[]; turno: number; enr: number; ep: number; medio: number; vistas: string[]; }

const INICIO = [-4, -2, -3, -5, -6, -3, -2, -4, -1, -1, -1, -1, -1, -1, -1, -1, ...Array<number>(32).fill(0), 1, 1, 1, 1, 1, 1, 1, 1, 4, 2, 3, 5, 6, 3, 2, 4];
const RECTAS = [[0, 1], [0, -1], [1, 0], [-1, 0]], DIAGONALES = [[1, 1], [1, -1], [-1, 1], [-1, -1]], CABALLO = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
const dentro = (f: number, c: number) => f >= 0 && f < 8 && c >= 0 && c < 8;
const casillas = Array.from({ length: 64 }, (_, i) => i);
const pasos = (l: number[][]) => casillas.map(i => l.map(([a, b]) => [(i >> 3) + a, (i & 7) + b]).filter(([f, c]) => dentro(f, c)).map(([f, c]) => f * 8 + c));
const rayos = (l: number[][]) => casillas.map(i => l.map(([a, b]) => { const r: number[] = []; for (let f = (i >> 3) + a, c = (i & 7) + b; dentro(f, c); f += a, c += b) r.push(f * 8 + c); return r; }).filter(r => r.length));
const CAB = pasos(CABALLO), REY = pasos([...RECTAS, ...DIAGONALES]), REC = rayos(RECTAS), DIA = rayos(DIAGONALES);
// Qué enroques se pierden cuando algo sale de esta casilla o llega a ella: 1 y 2 son el corto y el largo de las blancas; 4 y 8, los de las negras.
const PIERDE = casillas.map(i => (i === 60 ? 3 : i === 63 ? 1 : i === 56 ? 2 : i === 4 ? 12 : i === 7 ? 4 : i === 0 ? 8 : 0));

/** Un tablero que se mueve y se regresa sin copiarse, para pensar rápido. Una jugada es: de + a·64 + corona·4096. */
export class Tabla {
  t: Int8Array; s: number; enr: number; ep: number; rey: number[] = [0, 0];
  constructor(e: Pick<Ajedrez, 't' | 'turno' | 'enr' | 'ep'>) { this.t = Int8Array.from(e.t); this.s = e.turno ? -1 : 1; this.enr = e.enr; this.ep = e.ep; for (let i = 0; i < 64; i++) { if (this.t[i] === 6) this.rey[0] = i; if (this.t[i] === -6) this.rey[1] = i; } }
  /** ¿Las piezas de `por` (1 blancas, -1 negras) atacan esta casilla? */
  atacan(c: number, por: number): boolean {
    const t = this.t, f = (c >> 3) + por, k = c & 7;
    if (f >= 0 && f < 8 && ((k > 0 && t[f * 8 + k - 1] === por) || (k < 7 && t[f * 8 + k + 1] === por))) return true;
    for (const x of CAB[c]) if (t[x] === 2 * por) return true;
    for (const x of REY[c]) if (t[x] === 6 * por) return true;
    for (const r of REC[c]) for (const x of r) { const p = t[x]; if (p) { if (p === 4 * por || p === 5 * por) return true; break; } }
    for (const r of DIA[c]) for (const x of r) { const p = t[x]; if (p) { if (p === 3 * por || p === 5 * por) return true; break; } }
    return false;
  }
  jaque(s = this.s) { return this.atacan(this.rey[s > 0 ? 0 : 1], -s); }
  /** Todas las jugadas, aunque dejen al rey en jaque (eso se revisa al hacerlas). Con `comen`, solo capturas y coronaciones a dama. */
  genera(comen = false): number[] {
    const { t, s } = this, l: number[] = [];
    for (let i = 0; i < 64; i++) {
      const p = t[i] * s;
      if (p <= 0) continue;
      if (p === 1) {
        const a = i - 8 * s, k = i & 7, corona = s > 0 ? a < 8 : a > 55;
        const pon = (x: number) => { if (corona) { l.push(i + x * 64 + 5 * 4096); if (!comen) l.push(i + x * 64 + 4 * 4096, i + x * 64 + 3 * 4096, i + x * 64 + 2 * 4096); } else l.push(i + x * 64); };
        if (!t[a] && (!comen || corona)) { pon(a); if (!comen && (s > 0 ? i >> 3 === 6 : i >> 3 === 1) && !t[a - 8 * s]) l.push(i + (a - 8 * s) * 64); }
        if (k > 0 && (t[a - 1] * s < 0 || a - 1 === this.ep)) pon(a - 1);
        if (k < 7 && (t[a + 1] * s < 0 || a + 1 === this.ep)) pon(a + 1);
      } else if (p === 2 || p === 6) {
        for (const x of (p === 2 ? CAB : REY)[i]) { const q = t[x] * s; if (q < 0 || (!q && !comen)) l.push(i + x * 64); }
        if (p === 6 && !comen && this.enr & (s > 0 ? 3 : 12) && !this.atacan(i, -s)) {
          const [corto, largo] = s > 0 ? [1, 2] : [4, 8];
          if (this.enr & corto && !t[i + 1] && !t[i + 2] && !this.atacan(i + 1, -s)) l.push(i + (i + 2) * 64);
          if (this.enr & largo && !t[i - 1] && !t[i - 2] && !t[i - 3] && !this.atacan(i - 1, -s)) l.push(i + (i - 2) * 64);
        }
      } else {
        for (const R of p === 3 ? [DIA] : p === 4 ? [REC] : [REC, DIA]) for (const r of R[i]) for (const x of r) { const q = t[x] * s; if (q > 0) break; if (q < 0) { l.push(i + x * 64); break; } if (!comen) l.push(i + x * 64); }
      }
    }
    return l;
  }
  /** Hace la jugada. Devuelve lo que hace falta para regresarla, o null si dejaba al rey en jaque (y ya la regresó). */
  haz(m: number): number[] | null {
    const { t, s } = this, de = m & 63, a = (m >> 6) & 63, cor = m >> 12, p = t[de], come = t[a], antes = [come, this.enr, this.ep];
    t[a] = cor ? cor * s : p; t[de] = 0;
    if (p === s && a === this.ep) t[a + 8 * s] = 0;
    if (p === 6 * s) { this.rey[s > 0 ? 0 : 1] = a; if (a - de === 2) { t[a - 1] = t[a + 1]; t[a + 1] = 0; } else if (de - a === 2) { t[a + 1] = t[a - 2]; t[a - 2] = 0; } }
    this.ep = p === s && Math.abs(a - de) === 16 ? (a + de) / 2 : -1;
    this.enr &= ~(PIERDE[de] | PIERDE[a]); this.s = -s;
    if (this.atacan(this.rey[s > 0 ? 0 : 1], -s)) { this.deshaz(m, antes); return null; }
    return antes;
  }
  deshaz(m: number, [come, enr, ep]: number[]) {
    this.s = -this.s; this.enr = enr; this.ep = ep;
    const { t, s } = this, de = m & 63, a = (m >> 6) & 63, p = m >> 12 ? s : t[a];
    t[de] = p; t[a] = come;
    if (p === s && a === ep) t[a + 8 * s] = -s;
    if (p === 6 * s) { this.rey[s > 0 ? 0 : 1] = de; if (a - de === 2) { t[a + 1] = t[a - 1]; t[a - 1] = 0; } else if (de - a === 2) { t[a - 2] = t[a + 1]; t[a + 1] = 0; } }
  }
  legales() { return this.genera().filter(m => { const u = this.haz(m); if (u) this.deshaz(m, u); return !!u; }); }
}

const huella = (e: Pick<Ajedrez, 't' | 'turno' | 'enr' | 'ep'>) => `${e.t.map(p => ' PNBRQKpnbrqk'[p < 0 ? 6 - p : p]).join('')}${e.turno}${e.enr}${e.ep}`;
const aCodigo = (m: Jugada) => m.de! + m.a * 64 + (m.cor ?? 0) * 4096;
const deCodigo = (m: number): Jugada => ({ de: m & 63, a: (m >> 6) & 63, ...(m >> 12 ? { cor: m >> 12 } : {}) });
export const enJaque = (e: Ajedrez) => new Tabla(e).jaque();

export const AJEDREZ: Reglas<Ajedrez> = {
  nueva: () => { const e = { t: [...INICIO], turno: 0, enr: 15, ep: -1, medio: 0, vistas: [] as string[] }; e.vistas = [huella(e)]; return e; },
  jugadas: e => new Tabla(e).legales().map(deCodigo),
  aplica(e, m) {
    const T = new Tabla(e), limpia = Math.abs(e.t[m.de!]) === 1 || e.t[m.a] !== 0;
    T.haz(aCodigo(m));
    const s = { t: [...T.t], turno: 1 - e.turno, enr: T.enr, ep: T.ep, medio: limpia ? 0 : e.medio + 1, vistas: [] as string[] };
    s.vistas = [...(limpia ? [] : e.vistas), huella(s)];
    return s;
  },
  fin(e): Final | null {
    const T = new Tabla(e);
    if (!T.legales().length) return T.jaque() ? { gana: 1 - e.turno, porque: 'mate' } : { gana: null, porque: 'ahogado' };
    if (e.vistas.filter(v => v === e.vistas.at(-1)).length > 2) return { gana: null, porque: 'repeticion' };
    if (e.medio >= 100) return { gana: null, porque: 'cincuenta' };
    const quedan = e.t.flatMap((p, i) => (p && Math.abs(p) !== 6 ? [[Math.abs(p), ((i >> 3) + i) & 1]] : []));
    if (!quedan.length || (quedan.length === 1 && (quedan[0][0] === 2 || quedan[0][0] === 3)) || (quedan.every(q => q[0] === 3) && new Set(quedan.map(q => q[1])).size === 1)) return { gana: null, porque: 'material' };
    return null;
  },
  valor: e => valora(new Tabla(e)),
};

// ---- la IA
const VALE = [0, 100, 320, 330, 500, 900, 0];
// Cuánto suma cada pieza según dónde está, visto desde las blancas.
const LUGAR = [[], [
  0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30, 20, 10, 10, 5, 5, 10, 25, 25, 10, 5, 5, 0, 0, 0, 22, 22, 0, 0, 0, 5, -5, -10, 0, 0, -10, -5, 5, 5, 10, 10, -22, -22, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0], [
  -50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30, -40, -20, 0, 5, 5, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50], [
  -20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10, -10, 0, 10, 10, 10, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 5, 0, 0, 0, 0, 5, -10, -20, -10, -10, -10, -10, -10, -10, -20], [
  0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, 10, 10, 10, 10, 5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 0, 5, 5, 0, 0, 0], [
  -20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5, 0, 0, 5, 5, 5, 5, 0, -5, -10, 5, 5, 5, 5, 5, 0, -10, -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20], [
  -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20, -20, -20, -10, 20, 20, 0, 0, 0, 0, 20, 20, 20, 30, 10, 0, 0, 10, 30, 20]];
const centro = (c: number) => Math.max(Math.abs((c >> 3) - 3.5), Math.abs((c & 7) - 3.5));
function valora(T: Tabla): number {
  const { t } = T;
  let v = 0, pb = 0, pn = 0, ab = 0, an = 0;
  const peones = [new Int8Array(8), new Int8Array(8)], van: number[] = [];
  for (let i = 0; i < 64; i++) {
    const p = t[i];
    if (!p) continue;
    if (p > 0) { v += VALE[p] + (p === 6 ? 0 : LUGAR[p][i]); if (p > 1) pb += VALE[p]; else { peones[0][i & 7]++; van.push(i); } if (p === 3) ab++; }
    else { const q = -p; v -= VALE[q] + (q === 6 ? 0 : LUGAR[q][i ^ 56]); if (q > 1) pn += VALE[q]; else { peones[1][i & 7]++; van.push(-i - 1); } if (q === 3) an++; }
  }
  if (ab > 1) v += 30; if (an > 1) v -= 30;
  for (let k = 0; k < 8; k++) { if (peones[0][k] > 1) v -= 12; if (peones[1][k] > 1) v += 12; }
  // Peones sin nadie enfrente: valen más mientras más cerca estén de coronar.
  for (const x of van) {
    const blanco = x >= 0, i = blanco ? x : -x - 1, k = i & 7, f = i >> 3;
    let libre = true;
    for (let g = f + (blanco ? -1 : 1); g > 0 && g < 7 && libre; g += blanco ? -1 : 1) for (let h = Math.max(0, k - 1); h <= Math.min(7, k + 1); h++) if (t[g * 8 + h] === (blanco ? -1 : 1)) { libre = false; break; }
    if (libre) { const lleva = blanco ? 6 - f : f - 1; v += (blanco ? 1 : -1) * (8 + lleva * lleva * 5); }
  }
  // El rey se cuida mientras hay piezas grandes; al final sale a ayudar, y se arrincona al que ya no tiene nada.
  const [rb, rn] = T.rey, finalB = Math.max(0, 1 - pn / 2600), finalN = Math.max(0, 1 - pb / 2600);
  v += LUGAR[6][rb] * (1 - finalB) - centro(rb) * 14 * finalB; v -= LUGAR[6][rn ^ 56] * (1 - finalN) - centro(rn) * 14 * finalN;
  if (!pn && pb >= 500 && !van.some(x => x < 0)) v += centro(rn) * 30 - distancia(rb, rn) * 12; if (!pb && pn >= 500 && !van.some(x => x >= 0)) v -= centro(rb) * 30 - distancia(rb, rn) * 12;
  return v;
}
const distancia = (a: number, b: number) => Math.max(Math.abs((a >> 3) - (b >> 3)), Math.abs((a & 7) - (b & 7)));

const MATE = 1e5, YA = Symbol('se acabó el tiempo');
export interface CabezaAjedrez { prof: number; ms: number; ruido: number; loca: number; }
/** Busca la mejor jugada: cada vez más hondo, sin parar a la mitad de un cambio de piezas, y probando primero lo que promete. */
export function piensaAjedrez(e: Ajedrez, { prof, ms, ruido, loca }: CabezaAjedrez, rnd = Math.random): Jugada {
  const T = new Tabla(e), hasta = performance.now() + ms, raiz = T.legales();
  if (raiz.length === 1) return deCodigo(raiz[0]);
  if (rnd() < loca) return deCodigo(raiz[Math.floor(rnd() * raiz.length)]);
  const historia = new Int32Array(8192), buenas: number[][] = [];
  let n = 0;
  const ordena = (l: number[], h: number) => {
    const k = buenas[h] ?? [], v = l.map(m => { const come = Math.abs(T.t[(m >> 6) & 63]); return come ? 1e7 + come * 100 - Math.abs(T.t[m & 63]) : m >> 12 === 5 ? 9e6 : m === k[0] ? 8e6 : m === k[1] ? 7e6 : historia[(m & 4095) + (T.s > 0 ? 0 : 4096)]; });
    return l.map((m, i) => [m, v[i]]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
  };
  const calma = (a: number, b: number): number => {
    if ((++n & 1023) === 0 && performance.now() > hasta) throw YA;
    const v = valora(T) * T.s;
    if (v >= b) return b;
    if (v > a) a = v;
    for (const m of ordena(T.genera(true), 99)) {
      if (v + VALE[Math.abs(T.t[(m >> 6) & 63])] + 200 < a && !(m >> 12)) continue;
      const u = T.haz(m);
      if (!u) continue;
      const w = -calma(-b, -a); T.deshaz(m, u);
      if (w >= b) return b;
      if (w > a) a = w;
    }
    return a;
  };
  const ve = (p: number, a: number, b: number, h: number): number => {
    const jaque = T.jaque();
    if (jaque) p++;
    if (p <= 0) return calma(a, b);
    if ((++n & 1023) === 0 && performance.now() > hasta) throw YA;
    let hay = false;
    for (const m of ordena(T.genera(), h)) {
      const u = T.haz(m);
      if (!u) continue;
      const primera = !hay; hay = true;
      let w = primera ? -ve(p - 1, -b, -a, h + 1) : -ve(p - 1, -a - 1, -a, h + 1);
      if (!primera && w > a && w < b) w = -ve(p - 1, -b, -a, h + 1);
      T.deshaz(m, u);
      if (w >= b) { if (!u[0]) { historia[(m & 4095) + (T.s > 0 ? 0 : 4096)] += p * p; buenas[h] = [m, buenas[h]?.[0]]; } return b; }
      if (w > a) a = w;
    }
    return hay ? a : jaque ? h - MATE : 0;
  };
  const vistas = new Map<string, number>(); for (const v of e.vistas) vistas.set(v, (vistas.get(v) ?? 0) + 1);
  const repite = new Set(raiz.filter(m => vistas.has(huella({ ...AJEDREZ.aplica(e, deCodigo(m)) }))));
  let orden = ordena(raiz, 0).map(m => ({ m, v: 0 })), mejor = orden[0].m;
  for (let p = 1; p <= prof; p++) {
    try {
      let a = -Infinity;
      const van: typeof orden = [];
      for (const { m } of orden) {
        const u = T.haz(m)!, v = repite.has(m) ? 0 : -ve(p - 1, -Infinity, ruido ? Infinity : -a, 1); T.deshaz(m, u);
        van.push({ m, v }); if (v > a) a = v;
      }
      orden = van.sort((x, y) => y.v - x.v); mejor = orden[0].m;
      if (orden[0].v > MATE / 2) break;
    } catch (x) { if (x !== YA) throw x; break; }
  }
  if (ruido) mejor = orden.map(o => ({ m: o.m, v: o.v + (rnd() - 0.5) * 2 * ruido })).sort((x, y) => y.v - x.v)[0].m;
  return deCodigo(mejor);
}
