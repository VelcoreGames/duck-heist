// Las islas: cómo se forman a partir de la semilla, y las preguntas que se le hacen al terreno.
import { aldea } from './aldeas.ts';
import { Azar, coseno, fijo, largo, ruido, seno } from './azar.ts';
import { BIOMA, type Bioma, type Terreno } from './biomas.ts';
import type { Molde, Sitio } from './carta.ts';
import { C, cierra, esAgua, esPuerta, esSolida, ISLAS, N, pisable, S, type Bolsa, type Ide, type Isla } from './datos.ts';
import { funda, ubica, zona, type Pueblo } from './pueblo.ts';
import type { Plano } from './trazos.ts';

/** Una isla ya formada. Los mapas chicos van por casilla; lo que casi no hay, en listas. */
export interface Tierra {
  /** Dónde está el faro; -1 si no hay. Lo apunta quien dibuja. */ sitioFaro?: number; isla: Isla; /** El clima del lugar: manda en lo que crece y en cómo se ve. */ bioma: Bioma; suelo: Uint8Array; cosa: Uint8Array; piso: Uint8Array;
  /** 1 donde hay techo. Se saca de lo construido. */ techo: Uint8Array; /** Sube cada vez que se vuelve a sacar el techo. */ techoV: number;
  /** Golpes que le quedan a lo que ya se empezó a picar. */ dano: Map<number, { vida: number; hasta: number }>;
  /** Lo que está creciendo: segundos que faltan y en qué se vuelve. */ crece: Map<number, [number, number]>;
  cofres: Map<number, Bolsa>;
  /** Donde se llega caminando, el agua donde queda el barco y dónde anda el isleño o Don Rancio. */
  llegada: number; orilla: number; gente: number;
  /** Casillas donde viven changos. */ monte: number[];
  /** El pueblo de la isla, y 1 en cada casilla que es suya. */ pueblo: Pueblo | null; zona: Uint8Array;
  /** Sube con cada cambio: así el dibujo sabe que hay algo nuevo. */ ver: number; /** Casillas que cambiaron desde la última vez que alguien preguntó. */ cambios: Set<number>;
}
export const ij = (x: number, y: number) => Math.floor(y) * N + Math.floor(x);
export const px = (i: number) => i % N + .5, py = (i: number) => Math.floor(i / N) + .5;
export const dentro = (x: number, y: number) => x >= 0 && y >= 0 && x < N && y < N;
export const VECINOS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const, OCHO = [...VECINOS, [1, 1], [-1, 1], [1, -1], [-1, -1]] as const;
export const lejos = (ax: number, ay: number, bx: number, by: number) => largo(ax - bx, ay - by);

export const vacia = (isla: Isla, bioma: Bioma): Tierra => ({ isla, bioma, suelo: new Uint8Array(N * N), cosa: new Uint8Array(N * N), piso: new Uint8Array(N * N), techo: new Uint8Array(N * N), techoV: 0, dano: new Map(), crece: new Map(), cofres: new Map(), llegada: 0, orilla: 0, gente: 0, monte: [], pueblo: null, zona: new Uint8Array(N * N), ver: 0, cambios: new Set() });

/** Todo lo que se alcanza caminando desde una casilla, con su distancia. `pasa` decide por dónde. */
export function camina(_t: Tierra, desde: number, pasa: (i: number) => boolean, tope = 1e9): Int16Array {
  const d = new Int16Array(N * N).fill(-1), cola = [desde]; d[desde] = 0;
  for (let k = 0; k < cola.length; k++) { const i = cola[k], x = i % N, y = (i - x) / N; if (d[i] >= tope) continue; for (const [a, b] of VECINOS) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= N || Y >= N) continue; const j = Y * N + X; if (d[j] < 0 && pasa(j)) { d[j] = d[i] + 1; cola.push(j); } } }
  return d;
}
/** Se puede estar parado ahí. `abre`: quien pasa por las puertas. */
export const libre = (t: Tierra, i: number, abre = true) => pisable(t.suelo[i]) && !esSolida(t.cosa[i]) && (abre || !esPuerta(t.cosa[i]));

/** El mineral de las islas de la historia y del puerto de siempre. */
const VETA: Partial<Record<Isla, [que: Ide, cuanto: number, hasta: number]>> = { cobre: [C.veta_cobre, .13, .6], hierro: [C.veta_hierro, .12, .58] };
const SEN1 = .8414709848078965, COS1 = .5403023058681398;
/** Qué tan adentro de la isla está un punto según su molde: 0 en el centro, 1 en la orilla. `x` y `y` van de -1 a 1, ya volteados. */
function adentro(m: Molde, x: number, y: number): number {
  const r = largo(x, y); switch (m) {
    case 'larga': return largo(x * .92, y * 1.34);
    case 'luna': return Math.max(largo(x, y * .97), 1.42 - largo(x - .62, y) * 1.05);
    case 'doble': { const p = largo(x + .46, y * 1.06) * 1.62, q = largo(x - .48, y * 1.02) * 1.72, k = Math.max(Math.abs(x) * .9, Math.abs(y) * 3.1 + .25); return Math.min(p, q, k); }
    case 'atolon': return Math.max(r * .97, r < .62 ? 1.34 - r * 1.05 - (x > 0 && Math.abs(y) < .1 ? -.2 : 0) : 0, x > .1 && Math.abs(y) < .09 ? .95 : 0);
    case 'rota': { /* seno de 3 y de 5 veces el ángulo, sin sacar el ángulo */ const k = r || 1, e = y / k, o = x / k; return r * (1 + .17 * ((3 - 4 * e * e) * e * COS1 + (4 * o * o - 3) * o * SEN1) + .1 * (((16 * e * e - 20) * e * e + 5) * e)); }
    default: return r;
  }
}

/** Forma una isla de la carta. */
export function forma(q: Sitio, semilla: number): Tierra {
  // Con una semilla muy rara puede no caber algo: se prueba con la siguiente, siempre en el mismo orden; si su molde no se deja, sale redonda.
  const pueblo = aldea(semilla, q.gen ?? 2).plano[q.isla]; for (let k = 0; k < 60; k++) { const t = intenta(k > 24 ? { ...q, molde: 'redonda' } : q, (semilla + ISLAS.indexOf(q.isla) * 7919 + k * 104729) >>> 0, pueblo); if (t) return t; }
  throw new Error(`No se pudo formar ${q.isla} (${q.bioma}) con la semilla ${semilla}`);
}
/** Las formas recién sacadas: el mar las usa para saber dónde hay costa, y la isla al llegar. Se quedan tal cual salieron. */
const sacadas = new Map<string, Tierra>();
export function molde(q: Sitio, semilla: number): Tierra { const k = `${semilla}|${q.isla}|${q.nombre}|${q.gen ?? 2}`; let t = sacadas.get(k); if (!t) { if (sacadas.size > 24) sacadas.clear(); sacadas.set(k, t = forma(q, semilla)); } return t; }
export const copia = (t: Tierra): Tierra => ({ ...t, suelo: t.suelo.slice(), cosa: t.cosa.slice(), piso: t.piso.slice(), techo: t.techo.slice(), zona: t.zona.slice(), dano: new Map(), crece: new Map(t.crece), cofres: new Map(), monte: [...t.monte], cambios: new Set() });

function intenta(q: Sitio, s: number, pueblo: Plano | undefined): Tierra | null {
  const isla = q.isla, f: Terreno = BIOMA[q.bioma].terreno, veta: [Ide, number, number] | undefined = VETA[isla] ?? (q.veta ? [q.veta === 'cobre' ? C.veta_cobre : C.veta_hierro, .045, .66] : undefined), pena = veta ? Math.min(f.pena, veta[2]) : f.pena, redonda = q.molde === 'redonda', gc = coseno(q.giro), gs = seno(q.giro);
  const t = vacia(isla, q.bioma), a = new Azar(s), c = N / 2, alto = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, u = (x - c + .5) / f.rx, w = (y - c + .5) / f.ry, r = redonda ? largo(u, w) : adentro(q.molde, (u * gc + w * gs) * .93, (w * gc - u * gs) * .93), h = 1.02 - r + (ruido(x / 15, y / 15, s) - .5) * f.muerde * (redonda ? 1.5 : 1) - (r > .9 ? (r - .9) * 1.4 : 0);
    alto[i] = h;
    t.suelo[i] = x < 2 || y < 2 || x > N - 3 || y > N - 3 || h < -.06 ? S.hondo : h < .06 ? S.agua : h < .17 ? S.arena : S.pasto;
  }
  // Solo queda la tierra más grande; lo suelto se vuelve agua, y los charcos de una casilla, arena.
  const visto = new Uint8Array(N * N); let mejor: number[] = [];
  for (let i = 0; i < N * N; i++) if (!visto[i] && !esAgua(t.suelo[i])) { const d = camina(t, i, j => !esAgua(t.suelo[j])), g: number[] = []; for (let j = 0; j < N * N; j++) if (d[j] >= 0) { visto[j] = 1; g.push(j); } if (g.length > mejor.length) mejor = g; }
  if (mejor.length < 2200) return null;
  const es = new Uint8Array(N * N); for (const i of mejor) es[i] = 1;
  for (let i = 0; i < N * N; i++) if (!es[i] && !esAgua(t.suelo[i])) t.suelo[i] = S.agua;
  const agua = (i: number) => esAgua(t.suelo[i]), cerca = (i: number, q: (j: number) => boolean, r = 1) => { const x = i % N, y = Math.floor(i / N); for (let b = -r; b <= r; b++) for (let d = -r; d <= r; d++) if ((b || d) && dentro(x + d, y + b) && q((y + b) * N + x + d)) return true; return false; };
  for (const i of mejor) if (t.suelo[i] === S.pasto && cerca(i, agua)) t.suelo[i] = S.arena;
  // Una casilla de agua metida entre arena por tres lados se ve mal: se llena.
  for (let v = 0; v < 2; v++) for (let y = 2; y < N - 2; y++) for (let x = 2; x < N - 2; x++) { const i = y * N + x; if (agua(i) && VECINOS.filter(([p, q]) => agua(i + p + q * N)).length < 2) { t.suelo[i] = S.arena; es[i] = 1; } }
  for (let i = 0; i < N * N; i++) if (t.suelo[i] === S.hondo && cerca(i, j => !agua(j))) t.suelo[i] = S.agua;

  // Monte, tierra y peñas
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x; if (t.suelo[i] !== S.pasto) continue;
    const m = ruido(x / 11, y / 11, s + 900), b = ruido(x / 13, y / 13, s + 400), d = ruido(x / 7, y / 7, s + 77, 3);
    if (m > pena && alto[i] > .27) t.suelo[i] = S.roca; else if (b > f.bosque) t.suelo[i] = S.bosque; else if (d > .68) t.suelo[i] = S.tierra;
    // Charcas, lagos helados y lava: tierra adentro, con su orilla
    if (f.charca && alto[i] > .3) { const p = ruido(x / 8, y / 8, s + 5200, 2), k = f.charca; if (p > k.umbral) t.suelo[i] = k.que; else if (k.orilla !== undefined && p > k.umbral - .075) t.suelo[i] = k.orilla; }
  }

  // Dónde se llega: una playa al sur con mar abierto enfrente.
  const playas = mejor.filter(i => t.suelo[i] === S.arena && VECINOS.some(([p, q]) => agua(i + p + q * N) && agua(i + p * 3 + q * 3 * N) && agua(i + p * 5 + q * 5 * N)) && Math.floor(i / N) > c + 8 && Math.abs(i % N - c) < 26);
  if (!playas.length) return null;
  t.llegada = playas.reduce((m, i) => { const v = (j: number) => Math.floor(j / N) - Math.abs(j % N - c) * .6 + fijo(j, 3, s) * 6; return v(i) > v(m) ? i : m; });
  { const [p, q] = VECINOS.find(([p, q]) => agua(t.llegada + p + q * N) && agua(t.llegada + (p + q * N) * 3))!; t.orilla = t.llegada + p + q * N; }
  const lx = px(t.llegada), ly = py(t.llegada), claro = (i: number, r: number) => lejos(px(i), py(i), lx, ly) < r;

  // Lo que crece. Cerca de donde se llega queda despejado para empezar la base.
  for (const i of mejor) {
    const x = i % N, y = Math.floor(i / N), u = t.suelo[i], z = a.n(), v = a.n(); if (!pisable(u) || u === S.hielo) { if (claro(i, 7)) t.suelo[i] = S.pasto; continue; } if (u === S.roca) { t.cosa[i] = claro(i, 9) ? 0 : C.pena; if (claro(i, 9)) t.suelo[i] = S.tierra; continue; } if (claro(i, 4)) continue;
    const denso = ruido(x / 6, y / 6, s + 1300, 2);
    if (u === S.arena) { if (z < f.palma * (denso > .45 ? 1.5 : .5) && !cerca(i, j => t.cosa[j] === C.palmera || agua(j))) t.cosa[i] = C.palmera; else if (v < .006) t.cosa[i] = C.tronco; else if (v < .02) t.cosa[i] = C.piedrita; continue; }
    const arbol = u === S.bosque ? f.arbol * (denso > .5 ? 1.9 : .9) : f.arbol * (denso > .62 ? .5 : .1);
    if (z < arbol) t.cosa[i] = C.arbol; else if (z < arbol + f.baya) t.cosa[i] = C.arbusto; else if (z < arbol + f.baya + f.hierba * (denso > .5 ? 1.3 : .6)) t.cosa[i] = C.hierba;
    else if (v < f.trigo * (ruido(x / 5, y / 5, s + 2100, 2) > .58 ? 9 : .2) && u !== S.bosque) t.cosa[i] = C.trigo; else if (v > 1 - f.roca) t.cosa[i] = C.roca; else if (v > 1 - f.roca - .035 && u === S.pasto) t.cosa[i] = C.flor; else if (v > .5 && v < .508) t.cosa[i] = C.piedrita;
    // Lo que solo se da en este clima
    if (!t.cosa[i]) { const k = fijo(x, y, s + 61); if (f.fruto && k < f.fruto * (denso > .5 ? 1.7 : .6)) t.cosa[i] = C.fruto; else if (f.flor && u === S.pasto && k > 1 - f.flor) t.cosa[i] = C.flor; else if (f.palmar && k > .5 && k < .5 + f.palmar && !cerca(i, j => t.cosa[j] === C.palmera)) t.cosa[i] = C.palmera; }
  }
  if (veta) {
    const [que, p] = veta; let hay = 0;
    for (const i of mejor) if (t.cosa[i] === C.pena && cerca(i, j => t.cosa[j] !== C.pena && !agua(j)) && a.si(p * 2)) { t.cosa[i] = que; hay++; } else if (t.cosa[i] === C.pena && a.si(p * .5)) { t.cosa[i] = que; hay++; } else if (t.cosa[i] === C.roca && a.si(.3)) { t.cosa[i] = que; hay++; }
    if (hay < (VETA[isla] ? 40 : 6)) return null;
  }

  const d = camina(t, t.llegada, i => libre(t, i)), anda = mejor.filter(i => d[i] >= 0); if (anda.length < 1400) return null;
  const pon = (i: number, que: number) => { t.cosa[i] = que; };
  if (isla === 'naufragio') {
    // Lo que el mar trajo contigo, para que los primeros minutos no falte nada.
    const cerquita = anda.filter(i => d[i] > 1 && d[i] < 9 && !t.cosa[i]); if (cerquita.length < 24) return null;
    for (let k = 0; k < 14; k++) { const i = cerquita.splice(a.entero(0, cerquita.length - 1), 1)[0]; pon(i, k < 5 ? C.tronco : k < 10 ? C.piedrita : t.suelo[i] === S.arena ? C.tronco : C.hierba); }
    const cuenta = (q: number, r: number) => anda.filter(i => d[i] < r && (t.cosa[i] === q || VECINOS.some(([p, w]) => t.cosa[i + p + w * N] === q))).length;
    if (cuenta(C.arbol, 24) < 8 || cuenta(C.palmera, 22) < 2 || cuenta(C.trigo, 40) < 6 || cuenta(C.hierba, 22) < 6) return null;
  }
  if (isla !== 'puerto') {
    const playa = anda.filter(i => t.suelo[i] === S.arena && !t.cosa[i] && d[i] > 22 && d[i] < 60 && VECINOS.some(([p, q]) => agua(i + p + q * N))); if (!playa.length) return null;
    if (ISLAS.indexOf(isla) < 3) pon(a.de(playa), C.botella);
    let monte = anda.filter(i => t.suelo[i] === S.bosque && !t.cosa[i] && d[i] > 9); if (monte.length < 30) { if (q.bioma === 'bosque' || q.bioma === 'sabana' || q.bioma === 'sierra') return null; monte = anda.filter(i => t.suelo[i] === S.pasto && !t.cosa[i] && d[i] > 9); if (monte.length < 30) return null; }
    for (let k = 0; k < 4; k++) { const lejanas = monte.filter(i => t.monte.every(j => lejos(px(i), py(i), px(j), py(j)) > 9)); t.monte.push(a.de(lejanas.length ? lejanas : monte)); }
    if (isla === 'cobre' || isla === 'hierro') {
      const sitio = anda.filter(i => d[i] > 6 && d[i] < 15 && Math.floor(i / N) < ly); if (!sitio.length) return null; t.gente = a.de(sitio);
      const gx = t.gente % N, gy = Math.floor(t.gente / N); for (let y = gy - 2; y <= gy + 2; y++) for (let x = gx - 3; x <= gx + 3; x++) { const i = y * N + x; if (!agua(i)) { pon(i, 0); if (t.suelo[i] === S.roca) t.suelo[i] = S.tierra; } }
      pon(t.gente - N * 1 - 1, C.puesto); pon(t.gente - N + 1, C.barril); pon(t.gente + 2, C.farol);
    }
  } else if (!puerto(t, a)) return null;
  if (pueblo && !funda(t, s, pueblo)) return null;
  // Con la gente y el puesto en su lugar, todo se sigue alcanzando a pie.
  const fin = camina(t, t.llegada, i => libre(t, i)); if (t.gente && fin[t.gente] < 0) return null; if (ISLAS.indexOf(isla) < 3 && fin[t.cosa.indexOf(C.botella)] < 0) return null;
  if (VETA[isla]) { let n = 0; for (let i = N; i < N * N - N; i++) if (t.cosa[i] === VETA[isla]![0] && VECINOS.some(([p, w]) => fin[i + p + w * N] >= 0)) n++; if (n < 20) return null; }
  if (isla === 'naufragio') { const cuenta = (q: number, r: number) => { let n = 0; for (let i = N; i < N * N - N; i++) if (fin[i] >= 0 && fin[i] < r && !t.zona[i] && (t.cosa[i] === q || VECINOS.some(([p, w]) => t.cosa[i + p + w * N] === q))) n++; return n; }; if (cuenta(C.arbol, 26) < 8 || cuenta(C.palmera, 24) < 2 || cuenta(C.trigo, 42) < 6 || cuenta(C.hierba, 24) < 6) return null; }
  // En las islas sin pueblo, el baúl de alguien que no llegó: lejos de la playa y al alcance.
  if (ISLAS.indexOf(isla) > 3) { const l = mejor.filter(i => fin[i] > 34 && !t.cosa[i] && t.suelo[i] !== S.hielo && VECINOS.every(([p, w]) => fin[i + p + w * N] >= 0)); if (l.length < 20) return null; l.sort((p, w) => fin[w] - fin[p]); pon(l[a.entero(0, Math.floor(l.length * .45))], C.baul); if (q.bioma !== 'volcan' && q.bioma !== 'ceniza' && f.fruto && t.cosa.filter(k => k === C.fruto).length < 12) return null; }
  return t;
}

/** El escondite: una plaza empedrada con la panadería robada al fondo y un muelle hasta el mar. */
function puerto(t: Tierra, a: Azar): boolean {
  const lx = t.llegada % N, ly = Math.floor(t.llegada / N), cx = Math.max(24, Math.min(N - 24, lx)), cy = Math.max(30, ly - 26), W = 9, H = 6; if (ly - cy < 14) return false;
  for (let y = cy - H - 5; y <= cy + H + 1; y++) for (let x = cx - W - 1; x <= cx + W + 1; x++) { const i = y * N + x; if (esAgua(t.suelo[i])) t.suelo[i] = S.tierra; const borde = Math.abs(x - cx) > W || y < cy - H || y > cy + H; t.suelo[i] = borde ? S.tierra : S.empedrado; t.cosa[i] = borde && Math.abs(x - cx) > W ? C.pena : 0; }
  for (let y = cy - H - 4; y <= cy - H; y++) for (let x = cx - 5; x <= cx + 5; x++) t.cosa[y * N + x] = C.muro;
  for (let y = cy + H; y <= ly; y++) for (let x = cx - 1; x <= cx + 1; x++) { const i = y * N + x; t.suelo[i] = S.tablas; t.cosa[i] = 0; }
  for (let x = Math.min(cx, lx) - 1; x <= Math.max(cx, lx) + 1; x++) for (let y = ly - 1; y <= ly; y++) { const i = y * N + x; if (!esAgua(t.suelo[i]) || x === lx) { t.suelo[i] = S.tablas; t.cosa[i] = 0; } }
  for (const [x, y] of [[-W, -H + 1], [W, -H + 1], [-W, H - 1], [W, H - 1], [-2, H + 1], [2, H + 1]]) t.cosa[(cy + y) * N + cx + x] = C.farol;
  for (let k = 0; k < 9; k++) { const x = a.si(.5) ? -W + a.entero(0, 1) : W - a.entero(0, 1), y = a.entero(-H + 2, H - 2); t.cosa[(cy + y) * N + cx + x] = C.barril; }
  // El muelle pudo tapar el agua donde iba el barco: se amarra en la primera que quede junto a donde se llega.
  const junto = VECINOS.map(([p, q]) => t.llegada + p + q * N).find(i => esAgua(t.suelo[i]) && !t.cosa[i]); if (junto === undefined) return false; t.orilla = junto; t.suelo[junto] = S.agua;
  t.cosa[(cy - H + 1) * N + cx - 7] = C.horno_viejo; t.cosa[(cy - H + 1) * N + cx + 7] = C.puesto; t.gente = (cy - 2) * N + cx;
  return true;
}

// ---- los cuartos
/** Vuelve a sacar dónde hay techo: piso cerrado por todos lados con pared, puerta o peña. */
export function techa(t: Tierra) {
  t.techo.fill(0); t.techoV++; const visto = new Uint8Array(N * N);
  for (let i = 0; i < N * N; i++) {
    if (!t.piso[i] || visto[i] || cierra(t.cosa[i])) continue;
    const g = [i]; visto[i] = 1; let bien = true;
    for (let k = 0; k < g.length; k++) for (const [p, q] of VECINOS) { const j = g[k] + p + q * N; if (visto[j] || cierra(t.cosa[j])) continue; if (!t.piso[j]) { bien = false; continue; } visto[j] = 1; g.push(j); }
    if (bien && g.length <= 150) for (const j of g) t.techo[j] = 1;
  }
}
export function cambia(t: Tierra, i: number) { t.ver++; t.cambios.add(i); }

// ---- guardar: los mapas chicos se escriben como tiras de "letra y cuántas veces"
const L = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_';
export function aTira(m: Uint8Array) { let r = ''; for (let i = 0; i < m.length;) { let n = 1; while (i + n < m.length && m[i + n] === m[i]) n++; r += n === 1 ? L[m[i]] : n === 2 ? L[m[i]] + L[m[i]] : `${L[m[i]]}.${n.toString(36)},`; i += n; } return r; }
export function deTira(s: string, largo = N * N) {
  const m = new Uint8Array(largo); let i = 0;
  for (let k = 0; k < s.length && i < largo;) { const v = L.indexOf(s[k]); if (v < 0) throw new Error('tira rara'); if (s[k + 1] === '.') { const f = s.indexOf(',', k); if (f < 0) throw new Error('tira rara'); const n = parseInt(s.slice(k + 2, f), 36); m.fill(v, i, i + n); i += n; k = f + 1; } else { m[i++] = v; k++; } }
  if (i !== largo) throw new Error('tira corta'); return m;
}
export interface TierraGuardada { s: string; c: string; p: string; cr: [number, number, number][]; co: [number, Bolsa][]; l: number; o: number; g: number; m: number[]; /** Dónde está el pueblo. */ pu?: [number, number] }
export const guardaTierra = (t: Tierra): TierraGuardada => ({ s: aTira(t.suelo), c: aTira(t.cosa), p: aTira(t.piso), cr: [...t.crece].map(([i, [f, q]]) => [i, Math.round(f), q]), co: [...t.cofres], l: t.llegada, o: t.orilla, g: t.gente, m: t.monte, ...(t.pueblo && { pu: [t.pueblo.x, t.pueblo.y] as [number, number] }) });
/** Abre una isla guardada. Su pueblo sale del plano de su mapa. */
export function abreTierra(q: Sitio, g: TierraGuardada, semilla: number): Tierra { const t = vacia(q.isla, q.bioma), plano = aldea(semilla, q.gen ?? 2).plano[q.isla]; t.suelo = deTira(g.s); t.cosa = deTira(g.c); t.piso = deTira(g.p); t.crece = new Map(g.cr.map(([i, f, q]) => [i, [f, q]])); t.cofres = new Map(g.co); t.llegada = g.l; t.orilla = g.o; t.gente = g.g; t.monte = g.m; if (g.pu && plano) { t.pueblo = ubica(plano, g.pu[0], g.pu[1]); t.zona = zona(plano, t.pueblo); } techa(t); return t; }
