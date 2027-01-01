// Damas chinas: la estrella de 121 hoyos. Cada quien cruza sus 10 fichas a la punta de enfrente, a un paso o brincando en cadena. Nadie come.
import type { Final, Jugada, Reglas } from '../tipos.ts';

/** Cada hoyo, con sus coordenadas de panal (q, r): así las seis direcciones son sumar lo mismo siempre. */
export const HOYOS: { q: number; r: number }[] = [];
const DIR = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]];
for (let r = -8; r <= 8; r++) for (let q = -8; q <= 8; q++) {
  const s = -q - r;
  // Dos triángulos encimados hacen la estrella.
  if ((q >= -4 && r >= -4 && s >= -4) || (q <= 4 && r <= 4 && s <= 4)) HOYOS.push({ q, r });
}
const LUGAR = new Map(HOYOS.map((h, i) => [`${h.q},${h.r}`, i]));
const ve = (i: number, [a, b]: number[], n = 1) => LUGAR.get(`${HOYOS[i].q + a * n},${HOYOS[i].r + b * n}`);
const VECINO = HOYOS.map((_, i) => DIR.map(d => ve(i, d) ?? -1));
/** Las seis puntas, empezando por la de abajo y dando la vuelta. La punta contraria de la p es (p + 3) % 6. */
const ES: ((h: { q: number; r: number }) => boolean)[] = [h => h.r > 4, h => h.q < -4, h => -h.q - h.r > 4, h => h.r < -4, h => h.q > 4, h => -h.q - h.r < -4];
export const PUNTA = ES.map(f => HOYOS.flatMap((h, i) => (f(h) ? [i] : [])));
/** El hoyo de la mera punta. */
const PICO = [[-4, 8], [-8, 4], [-4, -4], [4, -8], [8, -4], [4, 4]].map(([q, r]) => LUGAR.get(`${q},${r}`)!);
const pasosEntre = (a: number, b: number) => { const x = HOYOS[a].q - HOYOS[b].q, y = HOYOS[a].r - HOYOS[b].r; return Math.max(Math.abs(x), Math.abs(y), Math.abs(x + y)); };
const LEJOS = PICO.map(p => HOYOS.map((_, i) => pasosEntre(i, p)));
/** Qué tan salida del camino derecho está una ficha: por el centro se brinca mejor. */
const LADO = [0, 1, 2].map(k => HOYOS.map(h => { const s = -h.q - h.r; return k === 0 ? Math.abs(h.q - s) : k === 1 ? Math.abs(h.r - s) : Math.abs(h.q - h.r); }));

/** `t` dice de quién es la ficha de cada hoyo (-1 vacío). `p` es la punta de donde sale cada quien. */
export interface Chinas { t: number[]; turno: number; p: number[]; n: number; }
const PUESTOS: Record<string, number[]> = { 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 6: [0, 1, 2, 3, 4, 5] };
const META = (e: Chinas, j: number) => (e.p[j] + 3) % 6;
/** En las puntas ajenas solo se puede ir de paso. */
const DE_QUIEN = HOYOS.map((_, i) => PUNTA.findIndex(l => l.includes(i)));
const permitido = (e: Chinas, j: number, i: number) => DE_QUIEN[i] < 0 || DE_QUIEN[i] === e.p[j] || DE_QUIEN[i] === META(e, j);

export function deFicha(e: Chinas, i: number): Jugada[] {
  const j = e.t[i], meta = META(e, j), dentro = DE_QUIEN[i] === meta, l: Jugada[] = [];
  const vale = (a: number) => permitido(e, j, a) && (!dentro || DE_QUIEN[a] === meta); // la que ya llegó no se vuelve a salir
  for (const a of VECINO[i]) if (a >= 0 && e.t[a] < 0 && vale(a)) l.push({ de: i, a });
  const visto = new Set([i]), cola: [number, number[]][] = [[i, []]];
  while (cola.length) {
    const [c, camino] = cola.shift()!;
    for (let d = 0; d < 6; d++) {
      const m = VECINO[c][d];
      if (m < 0 || m === i || e.t[m] < 0) continue;
      const a = VECINO[m][d];
      if (a < 0 || (e.t[a] >= 0 && a !== i) || visto.has(a)) continue;
      visto.add(a);
      const va = [...camino, a]; cola.push([a, va]);
      if (vale(a)) l.push({ de: i, a, camino: va });
    }
  }
  return l;
}
const cuantas = (e: Chinas, j: number) => PUNTA[META(e, j)].filter(i => e.t[i] === j).length;

export const CHINAS: Reglas<Chinas> = {
  nueva(op) {
    const p = PUESTOS[op.gente ?? '2'] ?? PUESTOS[2], t = Array<number>(HOYOS.length).fill(-1);
    p.forEach((x, j) => PUNTA[x].forEach(i => { t[i] = j; }));
    return { t, turno: 0, p, n: 0 };
  },
  jugadas: e => e.t.flatMap((j, i) => (j === e.turno ? deFicha(e, i) : [])),
  aplica(e, m) { const t = [...e.t]; t[m.a] = t[m.de!]; t[m.de!] = -1; return { ...e, t, turno: (e.turno + 1) % e.p.length, n: e.n + 1 }; },
  fin(e): Final | null {
    // Se gana llenando la punta. Si alguien dejó unas pocas fichas sin salir, no estorba: cuentan como llenas.
    for (let j = 0; j < e.p.length; j++) { const l = PUNTA[META(e, j)]; if (e.t[l[0]] >= 0 && cuantas(e, j) >= 7 && l.every(i => e.t[i] >= 0)) return { gana: j, porque: 'llego' }; }
    return e.n > 900 || !CHINAS.jugadas(e).length ? { gana: null, porque: 'vueltas' } : null;
  },
  valor: e => avance(e, 0) - avance(e, 1),
};

/** Qué tan adelantado va alguien: lo que les falta a sus fichas, con castigo para las rezagadas. */
export function avance(e: Chinas, j: number): number {
  const meta = META(e, j), lejos = LEJOS[meta], lado = LADO[e.p[j] % 3], hoyos = PUNTA[meta].filter(i => e.t[i] !== j);
  let v = 0;
  for (let i = 0; i < e.t.length; i++) {
    if (e.t[i] !== j) continue;
    if (DE_QUIEN[i] === meta) { v -= lejos[i] * 0.6; continue; }
    // Afuera cuenta lo que falta para el hoyo libre más a la mano, y pesa más mientras más atrás va.
    let cerca = 99; for (const h of hoyos) if (e.t[h] < 0) { const d = pasosEntre(i, h); if (d < cerca) cerca = d; }
    const d = cerca === 99 ? lejos[i] : cerca + 1;
    v -= d * 2 + d * d * 0.16 + lado[i] * 0.12;
  }
  return v;
}

/** La IA mira su jugada y la siguiente suya (y, en difícil contra uno, lo que le deja al otro). */
export function piensaChinas(e: Chinas, nivel: string, rnd = Math.random): Jugada {
  const j = e.turno, todas = CHINAS.jugadas(e), pon = (x: Chinas, m: Jugada) => ({ ...CHINAS.aplica(x, m), turno: j });
  const base = avance(e, j), gana = (x: Chinas) => cuantas(x, j) === 10;
  const van = todas.map(m => { const s = pon(e, m); return { m, s, v: gana(s) ? 1e6 : avance(s, j) - base }; }).sort((a, b) => b.v - a.v);
  if (van[0].v >= 1e6) return van[0].m;
  if (nivel === 'facil') return (rnd() < 0.25 ? van[Math.floor(rnd() * Math.min(12, van.length))] : van[Math.floor(rnd() * Math.min(4, van.length))]).m;
  const k = nivel === 'normal' ? 6 : 22;
  return van.slice(0, k).map(x => {
    let mejor = -Infinity;
    for (const m of CHINAS.jugadas(x.s)) { const s = pon(x.s, m), v = gana(s) ? 1e5 : avance(s, j) - base; if (v > mejor) mejor = v; }
    let quita = 0;
    if (nivel === 'dificil' && e.p.length === 2) { const o = { ...x.s, turno: 1 - j }, antes = avance(o, 1 - j); let m2 = 0; for (const m of CHINAS.jugadas(o)) { const v = avance(CHINAS.aplica(o, m), 1 - j) - antes; if (v > m2) m2 = v; } quita = m2 * 0.35; }
    return { m: x.m, v: mejor + x.v * 0.35 - quita + (nivel === 'normal' ? (rnd() - 0.5) * 3 : rnd() * 0.01) };
  }).sort((a, b) => b.v - a.v)[0].m;
}
