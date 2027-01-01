// Los cinco solitarios: Solitario (klondike), Spider, Carta Blanca, Suma 13 (pirámide) y Tres picos.
// Una carta es un número del 0 al 51 por baraja: palo (n % 52) / 13 —picas, corazones, tréboles, diamantes— y número n % 13, donde el 12 es el as, igual que en ../../baraja.ts.
import { revuelve, semilla } from '../tipos.ts';
import { numIngles, paloIngles } from '../baraja.ts';

/** 1 el as, 11 la jota, 12 la reina y 13 el rey. */
export const num = (c: number) => (numIngles(c) === 12 ? 1 : numIngles(c) + 2);
export const roja = (c: number) => paloIngles(c) % 2 === 1;
/** Una pila. `t` es cuántas de abajo siguen tapadas. */
export interface Pila { c: number[]; t: number; }
/** Mover `n` cartas de una pila a otra. Las pilas se nombran: m0… la mesa, c0… las casas, l0… las celdas, d el descarte y z el mazo. */
export interface Mov { de: string; a: string; n: number; }
export interface Soli { juego: string; op: string; m: Pila[]; c: number[][]; l: (number | null)[]; d: number[]; z: number[]; movs: number; puntos: number; vueltas: number; racha: number; /** De qué reparto salió. */ sem?: number; }
const pila = (c: number[], t = 0): Pila => ({ c, t });
const reparte = (s: number, barajas = 1) => revuelve(Array.from({ length: 52 * barajas }, (_, i) => i), semilla(s));
const arriba = (p: number[]) => p[p.length - 1];
const destapa = (p: Pila): Pila => (p.t && p.t >= p.c.length ? { ...p, t: p.c.length - 1 } : p);
const i1 = (k: string) => Number(k.slice(1));

/** Lo que cambia con el nivel. `tres`: del mazo salen de tres en tres. `vueltas`: cuántas veces se le puede dar la vuelta al montón. */
const AJUSTE: Record<string, Record<string, { tres?: boolean; vueltas?: number; palos?: number; celdas?: number; monton?: number; aLaVista?: boolean }>> = {
  solitario: { facil: {}, normal: { tres: true }, dificil: { tres: true, vueltas: 2 } },
  spider: { facil: { palos: 1 }, normal: { palos: 2 }, dificil: { palos: 4 } },
  blanca: { facil: { celdas: 5 }, normal: { celdas: 4 }, dificil: { celdas: 3 } },
  trece: { facil: {}, normal: { vueltas: 2 }, dificil: { vueltas: 0 } },
  picos: { facil: { monton: 23, aLaVista: true }, normal: { monton: 23 }, dificil: { monton: 15 } },
};
export const ajuste = (e: { juego: string; op: string }) => { const a = AJUSTE[e.juego]; return a[e.op] ?? a.normal; };
/** Cuántas vueltas al montón quedan después de esta. */
export const vueltasQuedan = (e: Soli) => (ajuste(e).vueltas ?? Infinity) - e.vueltas;
export function nuevoSoli(juego: string, op: string, s: number): Soli {
  const base: Soli = { juego, op, m: [], c: [], l: [], d: [], z: [], movs: 0, puntos: 0, vueltas: 0, racha: 0 };
  if (juego === 'solitario') { const l = reparte(s), m: Pila[] = []; let k = 0; for (let i = 0; i < 7; i++) { m.push(pila(l.slice(k, k + i + 1), i)); k += i + 1; } return { ...base, m, c: [[], [], [], []], z: l.slice(k) }; }
  if (juego === 'spider') {
    // Con un palo son ocho veces las picas; con dos, picas y corazones.
    const palos = ajuste(base).palos!, l = reparte(s, 2).map(c => (palos === 4 ? c : Math.floor(c / 52) * 52 + (palos === 1 ? 0 : (paloIngles(c) % 2) * 13) + numIngles(c) + (palos === 1 ? paloIngles(c) * 1000 : Math.floor(paloIngles(c) / 2) * 1000)));
    const m: Pila[] = []; let k = 0; for (let i = 0; i < 10; i++) { const n = i < 4 ? 6 : 5; m.push(pila(l.slice(k, k + n), n - 1)); k += n; }
    return { ...base, m, z: l.slice(k), puntos: 500 };
  }
  if (juego === 'blanca') { const l = reparte(s), m = Array.from({ length: 8 }, () => pila([])); l.forEach((c, i) => m[i % 8].c.push(c)); return { ...base, m, c: [[], [], [], []], l: Array<null>(ajuste(base).celdas!).fill(null) }; }
  const l = reparte(s);
  // En los dos últimos cada lugar de la mesa es una pila de una carta.
  return juego === 'trece' ? { ...base, m: l.slice(0, 28).map(c => pila([c])), z: l.slice(28) } : { ...base, m: l.slice(0, 28).map(c => pila([c])), z: l.slice(29, 29 + ajuste(base).monton!), d: [l[28]] };
}
/** En el Spider hay cartas repetidas: por dentro se distinguen sumando miles. */
export const cara = (c: number) => c % 1000;
const N = (c: number) => num(cara(c)), P = (c: number) => paloIngles(cara(c)), R = (c: number) => roja(cara(c));

// ---- qué tapa a qué en Suma 13 y Tres picos
export const FILA_T = Array.from({ length: 28 }, (_, i) => { let f = 0, k = i; while (k > f) k -= ++f; return [f, k]; });
/** Posición de cada carta de Tres picos: renglón y columna en medios anchos. */
export const FILA_P: [number, number][] = [[0, 3], [0, 9], [0, 15], ...[2, 4, 8, 10, 14, 16].map(x => [1, x] as [number, number]), ...[1, 3, 5, 7, 9, 11, 13, 15, 17].map(x => [2, x] as [number, number]), ...Array.from({ length: 10 }, (_, i) => [3, i * 2] as [number, number])];
const TAPAN_T = FILA_T.map(([f, k]) => (f === 6 ? [] : [((f + 1) * (f + 2)) / 2 + k, ((f + 1) * (f + 2)) / 2 + k + 1]));
const TAPAN_P = FILA_P.map(([f, x]) => FILA_P.flatMap(([g, y], j) => (g === f + 1 && Math.abs(y - x) === 1 ? [j] : [])));
export const libre = (e: Soli, i: number) => e.m[i].c.length > 0 && (e.juego === 'trece' ? TAPAN_T : TAPAN_P)[i].every(j => !e.m[j].c.length);

/** Cuántas cartas se pueden levantar juntas de una pila de la mesa, desde arriba. */
export function juntas(e: Soli, k: number): number {
  const { c, t } = e.m[k];
  let n = c.length - t > 0 ? 1 : 0;
  while (n && n < c.length - t) { const a = c[c.length - n - 1], b = c[c.length - n]; if (N(a) !== N(b) + 1 || (e.juego === 'spider' ? P(a) !== P(b) : R(a) === R(b))) break; n++; }
  return n;
}
/** En Carta Blanca se mueven tantas como quepan usando las celdas y columnas vacías. */
export const caben = (e: Soli, aVacia: boolean) => (e.l.filter(x => x === null).length + 1) * 2 ** Math.max(0, e.m.filter(p => !p.c.length).length - (aVacia ? 1 : 0));

/** ¿Se vale? */
export function seVale(e: Soli, { de, a, n }: Mov): boolean {
  const l = cartas(e, de, n);
  if (!l.length || de === a) return false;
  const c = l[0];
  if (e.juego === 'trece') {
    // `a` es la otra de la pareja, o `c` si es un rey, que se va solo.
    const ok = (k: string) => (k[0] === 'm' ? libre(e, i1(k)) : k === 'd' ? e.d.length > 0 : k === 'z' && e.z.length > 0);
    if (!ok(de)) return false;
    if (a === 'c') return N(c) === 13;
    return ok(a) && N(c) + N(cartas(e, a, 1)[0]) === 13;
  }
  if (e.juego === 'picos') { if (a !== 'd' || de[0] !== 'm' || !libre(e, i1(de))) return false; const x = Math.abs(N(c) - N(arriba(e.d))); return x === 1 || x === 12; }
  if (de[0] === 'm' && n > juntas(e, i1(de))) return false;
  if (a[0] === 'c') { const p = e.c[i1(a)]; return !!p && n === 1 && (p.length ? P(arriba(p)) === P(c) && N(c) === N(arriba(p)) + 1 : N(c) === 1); }
  if (a[0] === 'l') return n === 1 && e.l[i1(a)] === null;
  if (a[0] !== 'm') return false;
  const p = e.m[i1(a)].c;
  if (e.juego === 'blanca' && n > caben(e, !p.length)) return false;
  if (!p.length) return e.juego === 'solitario' ? N(c) === 13 : true;
  return N(arriba(p)) === N(c) + 1 && (e.juego === 'spider' || R(arriba(p)) !== R(c));
}
export function cartas(e: Soli, k: string, n: number): number[] {
  const p = k[0] === 'm' ? e.m[i1(k)]?.c : k[0] === 'c' ? e.c[i1(k)] : k === 'd' ? e.d : k === 'z' ? e.z.slice(0, 1) : k[0] === 'l' ? (e.l[i1(k)] === null ? [] : [e.l[i1(k)]!]) : [];
  return p && n > 0 && p.length >= n ? p.slice(p.length - n) : [];
}
const quita = (e: Soli, k: string, n: number): Soli => (k[0] === 'm' ? { ...e, m: e.m.map((p, i) => (i === i1(k) ? destapa({ ...p, c: p.c.slice(0, p.c.length - n) }) : p)) } : k[0] === 'c' ? { ...e, c: e.c.map((p, i) => (i === i1(k) ? p.slice(0, -n) : p)) } : k === 'd' ? { ...e, d: e.d.slice(0, -n) } : k === 'z' ? { ...e, z: e.z.slice(1) } : { ...e, l: e.l.map((x, i) => (i === i1(k) ? null : x)) });
const agrega = (e: Soli, k: string, l: number[]): Soli => (k[0] === 'm' ? { ...e, m: e.m.map((p, i) => (i === i1(k) ? { ...p, c: [...p.c, ...l] } : p)) } : k[0] === 'c' ? { ...e, c: e.c.map((p, i) => (i === i1(k) ? [...p, ...l] : p)) } : k === 'd' ? { ...e, d: [...e.d, ...l] } : { ...e, l: e.l.map((x, i) => (i === i1(k) ? l[0] : x)) });

export function mueve(e: Soli, v: Mov): Soli {
  const l = cartas(e, v.de, v.n);
  let s: Soli = { ...e, movs: e.movs + 1 };
  if (e.juego === 'trece') { const par = v.a === 'c' ? [] : cartas(e, v.a, 1); s = quita(s, v.de, 1); if (par.length) s = quita(s, v.a, 1); return { ...s, c: [[...(e.c[0] ?? []), ...l, ...par]], puntos: e.puntos + 1 + par.length }; }
  if (e.juego === 'picos') return { ...agrega(quita(s, v.de, 1), 'd', l), racha: e.racha + 1, puntos: e.puntos + 10 * (e.racha + 1) };
  s = agrega(quita(s, v.de, v.n), v.a, l);
  if (e.juego === 'spider') {
    s.puntos--;
    const k = i1(v.a), p = s.m[k];
    if (v.a[0] === 'm' && p.c.length - p.t >= 13 && juntas(s, k) >= 13) s = { ...s, c: [...s.c, p.c.slice(-13)], m: s.m.map((x, i) => (i === k ? destapa({ ...x, c: x.c.slice(0, -13) }) : x)), puntos: s.puntos + 101 };
  } else if (e.juego === 'solitario') s.puntos = Math.max(0, e.puntos + (v.a[0] === 'c' ? 10 : 0) - (v.de[0] === 'c' ? 15 : 0) + (v.de === 'd' && v.a[0] === 'm' ? 5 : 0) + (v.de[0] === 'm' && s.m[i1(v.de)].t < e.m[i1(v.de)].t ? 5 : 0));
  return s;
}
/** Tocar el mazo: sacar, repartir o darle la vuelta. null si no se puede. */
export function mazo(e: Soli): Soli | null {
  const s = { ...e, movs: e.movs + 1 };
  if (e.juego === 'solitario') { const n = ajuste(e).tres ? 3 : 1; if (e.z.length) return { ...s, d: [...e.d, ...e.z.slice(0, n)], z: e.z.slice(n) }; return e.d.length && vueltasQuedan(e) > 0 ? { ...s, z: e.d, d: [], vueltas: e.vueltas + 1 } : null; }
  if (e.juego === 'spider') return !e.z.length || e.m.some(p => !p.c.length) ? null : e.m.reduce<Soli>((x, _, i) => { const y = agrega(x, `m${i}`, [e.z[i]]), p = y.m[i]; return p.c.length - p.t >= 13 && juntas(y, i) >= 13 ? { ...y, c: [...y.c, p.c.slice(-13)], m: y.m.map((q, k) => (k === i ? destapa({ ...q, c: q.c.slice(0, -13) }) : q)), puntos: y.puntos + 101 } : y; }, { ...s, z: e.z.slice(10) });
  if (e.juego === 'trece') return e.z.length ? { ...s, d: [...e.d, e.z[0]], z: e.z.slice(1) } : e.d.length && vueltasQuedan(e) > 0 ? { ...s, z: e.d, d: [], vueltas: e.vueltas + 1 } : null;
  if (e.juego === 'picos') return e.z.length ? { ...s, d: [...e.d, e.z[0]], z: e.z.slice(1), racha: 0 } : null;
  return null;
}
export const ganoSoli = (e: Soli) => (e.juego === 'spider' ? e.c.length === 8 : e.juego === 'trece' || e.juego === 'picos' ? e.m.every(p => !p.c.length) : e.c.every(p => p.length === 13));
/** Todo lo que se puede mover ahorita, sin contar el mazo. */
export function movidas(e: Soli): Mov[] {
  const l: Mov[] = [], va = (v: Mov) => { if (seVale(e, v)) l.push(v); };
  if (e.juego === 'picos') { e.m.forEach((_, i) => va({ de: `m${i}`, a: 'd', n: 1 })); return l; }
  if (e.juego === 'trece') {
    const k = [...e.m.flatMap((_, i) => (libre(e, i) ? [`m${i}`] : [])), ...(e.d.length ? ['d'] : []), ...(e.z.length ? ['z'] : [])];
    k.forEach((a, i) => { va({ de: a, a: 'c', n: 1 }); for (const b of k.slice(i + 1)) va({ de: a, a: b, n: 1 }); });
    return l;
  }
  const casas = e.c.map((_, i) => `c${i}`), mesa = e.m.map((_, i) => `m${i}`), celda = e.l.indexOf(null);
  const desde = (de: string, n: number) => {
    if (n === 1 && e.juego !== 'spider' && de[0] !== 'c') for (const a of casas) { const antes = l.length; va({ de, a, n }); if (l.length > antes) break; }
    let vacia = false;
    for (const a of mesa) { const v = !e.m[i1(a)].c.length; if (v && vacia) continue; if (v) { vacia = true; if (de[0] === 'm' && n === e.m[i1(de)].c.length) continue; } va({ de, a, n }); }
    if (celda >= 0 && n === 1 && de[0] === 'm') va({ de, a: `l${celda}`, n });
  };
  e.m.forEach((_, i) => { for (let n = juntas(e, i); n > 0; n--) desde(`m${i}`, n); });
  if (e.d.length) desde('d', 1);
  e.l.forEach((c, i) => { if (c !== null) desde(`l${i}`, 1); });
  return l;
}
/** ¿Ya se puede acabar solo? Todo destapado y sin mazo: el resto es subir cartas. */
export const yaSale = (e: Soli) => (e.juego === 'solitario' || e.juego === 'blanca') && !ganoSoli(e) && e.m.every(p => !p.t) && (e.juego === 'blanca' ? e.m.every(p => p.c.every((c, i) => !i || N(p.c[i - 1]) >= N(c))) : !e.z.length && e.d.length < 2);
/** La que sigue al subir todo solo. */
export const sube = (e: Soli): Mov | null => { const k = [...e.m.map((_, i) => `m${i}`), ...(e.d.length ? ['d'] : []), ...e.l.map((_, i) => `l${i}`)]; for (const de of k) for (let i = 0; i < e.c.length; i++) { const v = { de, a: `c${i}`, n: 1 }; if (seVale(e, v)) return v; } return null; };

/** Qué tan buena idea es una movida, para la pista y para "toca la carta y se va sola". */
export function gusto(e: Soli, v: Mov): number {
  if (e.juego === 'picos') { const s = mueve(e, v); return 10 + movidas(s).length * 2; }
  if (e.juego === 'trece') return (v.de[0] === 'm' ? 4 : 0) + (v.a[0] === 'm' ? 4 : 0) + (v.a === 'c' ? 6 : 0);
  const p = v.de[0] === 'm' ? e.m[i1(v.de)] : null, queda = p ? p.c.length - v.n : 0, destapo = !!p && p.t > 0 && queda === p.t, vacio = !!p && queda === 0, c = cartas(e, v.de, v.n)[0], d = v.a[0] === 'm' ? e.m[i1(v.a)].c : [];
  if (v.a[0] === 'c') return 90 - N(c);
  if (v.a[0] === 'l') return -30;
  if (e.juego === 'spider') { const mismo = d.length > 0 && P(arriba(d)) === P(c), parte = !!p && p.c.length - p.t > v.n && N(p.c[queda - 1]) === N(c) + 1; return (mismo ? 30 + v.n : d.length ? 8 : -12) + (destapo ? 25 : 0) + (vacio ? 20 : 0) - (parte ? (P(p!.c[queda - 1]) === P(c) ? 60 : mismo ? 0 : 20) : 0); }
  const sigue = !!p && queda > p.t && N(p.c[queda - 1]) === N(c) + 1; // partir una escalera ya armada no ayuda
  return (destapo ? 50 + p!.t : 0) + (vacio ? (d.length ? 22 : -60) : 0) + (v.de === 'd' ? 18 : 0) + (v.de[0] === 'l' ? 26 : 0) + (d.length ? 8 : e.juego === 'solitario' ? 6 : -20) - (sigue && !destapo ? 45 : 0);
}
/** La movida que más conviene de esa carta hacia donde sea. */
export const mejorDe = (e: Soli, de: string, n: number): Mov | null => {
  const a = [...e.c.map((_, i) => `c${i}`), ...e.m.map((_, i) => `m${i}`), ...e.l.map((_, i) => `l${i}`), 'c', 'd', 'z'], l = a.map(x => ({ de, a: x, n })).filter(v => seVale(e, v));
  return l.length ? l.reduce((m, v) => (gusto(e, v) > gusto(e, m) ? v : m)) : null;
};
