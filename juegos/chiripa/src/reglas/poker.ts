// Póker (Texas Hold'em) contra la IA, con fichas de mentiras: 100 para cada quien y las ciegas suben.
import { revuelve } from '../tipos.ts';
import { numIngles, paloIngles } from '../baraja.ts';

export interface Asiento { fichas: number; puesto: number; total: number; cartas: number[]; fuera: boolean; hablo: boolean; dijo: string; }
/** `ronda`: 0 antes de abrir, 1 con tres en la mesa, 2 con cuatro y 3 con cinco. `total` es todo lo que ha puesto alguien en la mano. */
export interface Poker { a: Asiento[]; mesa: number[]; mazo: number[]; ronda: number; turno: number; boton: number; ciega: number; alto: number; sube: number; mano: number; cierre: { lleva: number[]; jugada: (number[] | null)[]; ensena: boolean } | null; }
/** La mejor mano de cinco entre hasta siete cartas, como lista para comparar: [qué es, números…]. 8 es escalera de color y 0 carta alta. */
export function mejorMano(l: number[]): number[] {
  const n = Array<number>(15).fill(0), palos: number[][] = [[], [], [], []];
  for (const c of l) { const v = numIngles(c) + 2; n[v]++; palos[paloIngles(c)].push(v); }
  const escalera = (hay: (v: number) => boolean) => { for (let a = 14; a >= 5; a--) { let k = 0; while (k < 5 && hay(a - k === 1 ? 14 : a - k)) k++; if (k === 5) return a; } return 0; };
  const color = palos.find(p => p.length > 4)?.sort((a, b) => b - a);
  if (color) { const e = escalera(v => color.includes(v)); if (e) return [8, e]; }
  const de = (k: number) => { const r: number[] = []; for (let v = 14; v > 1; v--) if (n[v] === k) r.push(v); return r; }, c4 = de(4), c3 = de(3), c2 = de(2), todas: number[] = []; for (let v = 14; v > 1; v--) if (n[v]) todas.push(v);
  const altas = (sin: number[], k: number) => todas.filter(v => !sin.includes(v)).slice(0, k);
  if (c4.length) return [7, c4[0], ...altas([c4[0]], 1)];
  if (c3.length && (c3.length > 1 || c2.length)) return [6, c3[0], Math.max(c3[1] ?? 0, c2[0] ?? 0)];
  if (color) return [5, ...color.slice(0, 5)];
  const e = escalera(v => n[v] > 0);
  if (e) return [4, e];
  if (c3.length) return [3, c3[0], ...altas([c3[0]], 2)];
  if (c2.length > 1) return [2, c2[0], c2[1], ...altas([c2[0], c2[1]], 1)];
  if (c2.length) return [1, c2[0], ...altas([c2[0]], 3)];
  return [0, ...altas([], 5)];
}
export const compara = (a: number[], b: number[]) => { for (let i = 0; i < Math.max(a.length, b.length); i++) { const d = (a[i] ?? 0) - (b[i] ?? 0); if (d) return d; } return 0; };
const vivos = (e: Poker) => e.a.flatMap((x, j) => (x.fuera ? [] : [j]));
const sigue = (e: Poker, j: number) => { for (let k = 1; k <= e.a.length; k++) { const i = (j + k) % e.a.length; if (!e.a[i].fuera && e.a[i].fichas > 0) return i; } return j; };
const pone = (x: Asiento, n: number): Asiento => { const k = Math.min(n, x.fichas); return { ...x, fichas: x.fichas - k, puesto: x.puesto + k, total: x.total + k }; };
export const bote = (e: Poker) => e.a.reduce((s, x) => s + x.total, 0);
export function repartePoker(fichas: number[], boton: number, mano: number, rnd = Math.random): Poker {
  const l = revuelve(Array.from({ length: 52 }, (_, i) => i), rnd), ciega = 2 * 2 ** Math.min(5, Math.floor((mano - 1) / 4));
  const a: Asiento[] = fichas.map((f, j) => ({ fichas: f, puesto: 0, total: 0, cartas: f > 0 ? [l[j * 2], l[j * 2 + 1]] : [], fuera: f <= 0, hablo: false, dijo: '' }));
  let e: Poker = { a, mesa: [], mazo: l.slice(fichas.length * 2), ronda: 0, turno: 0, boton, ciega, alto: ciega, sube: ciega, mano, cierre: null };
  const hay = vivos(e).length, chica = hay === 2 ? boton : sigue(e, boton), grande = sigue(e, chica);
  e.a = a.map((x, j) => (j === chica ? { ...pone(x, ciega / 2), dijo: 'chica' } : j === grande ? { ...pone(x, ciega), dijo: 'grande' } : x));
  e = { ...e, turno: sigue(e, grande) };
  return acaba(e) ? corre(e) : e;
}
export const nuevoPoker = (gente: number, rnd = Math.random) => repartePoker(Array<number>(gente).fill(100), Math.floor(rnd() * gente), 1, rnd);
/** ¿Ya nadie más puede apostar en esta ronda? */
const acaba = (e: Poker) => { const v = vivos(e); return v.length === 1 || v.every(j => e.a[j].fichas === 0 || (e.a[j].hablo && e.a[j].puesto === e.alto)) || (v.filter(j => e.a[j].fichas > 0).length <= 1 && v.every(j => e.a[j].fichas === 0 || e.a[j].puesto >= e.alto)); };
/** Pasa a la siguiente ronda o cierra la mano. Si ya nadie puede apostar, salen todas las cartas de un jalón. */
function corre(e: Poker): Poker {
  let s = e;
  for (;;) {
    const v = vivos(s);
    if (v.length === 1 || s.ronda === 3) return cierra(s);
    const k = s.ronda ? 1 : 3;
    s = { ...s, a: s.a.map(x => ({ ...x, puesto: 0, hablo: false, dijo: x.fuera || !x.fichas ? x.dijo : '' })), mesa: [...s.mesa, ...s.mazo.slice(0, k)], mazo: s.mazo.slice(k), ronda: s.ronda + 1, alto: 0, sube: s.ciega };
    s = { ...s, turno: sigue(s, s.boton) };
    if (v.filter(j => s.a[j].fichas > 0).length > 1) return s;
  }
}
function cierra(e: Poker): Poker {
  const v = vivos(e), lleva = e.a.map(() => 0), ensena = v.length > 1, jugada = e.a.map(x => (ensena && !x.fuera ? mejorMano([...x.cartas, ...e.mesa]) : null));
  // Cada nivel de apuesta es un bote aparte: nadie gana más de lo que puso contra cada quien.
  let antes = 0;
  for (const nivel of [...new Set(e.a.filter(x => x.total > 0).map(x => x.total))].sort((a, b) => a - b)) {
    const hay = e.a.reduce((s, x) => s + Math.max(0, Math.min(x.total, nivel) - antes), 0), l = v.filter(j => e.a[j].total >= nivel);
    const entre = l.length ? l : v, top = ensena ? entre.reduce((m, j) => (compara(jugada[j]!, m) > 0 ? jugada[j]! : m), jugada[entre[0]]!) : null, ganan = top ? entre.filter(j => !compara(jugada[j]!, top)) : entre;
    ganan.forEach((j, i) => { lleva[j] += Math.floor(hay / ganan.length) + (i < hay % ganan.length ? 1 : 0); });
    antes = nivel;
  }
  return { ...e, a: e.a.map((x, j) => ({ ...x, fichas: x.fichas + lleva[j] })), cierre: { lleva, jugada, ensena } };
}
export const paraIgualar = (e: Poker, j = e.turno) => Math.min(e.alto - e.a[j].puesto, e.a[j].fichas);
/** Hasta cuánto es lo mínimo que puede quedar puesto al subir, y lo más (todo). */
export const paraSubir = (e: Poker, j = e.turno) => { const todo = e.a[j].puesto + e.a[j].fichas; return { min: Math.min(todo, e.alto + e.sube), max: todo }; };
export type Apuesta = { que: 'irse' } | { que: 'igualar' } | { que: 'subir'; a: number };
export function juegaPoker(e: Poker, m: Apuesta): Poker {
  const j = e.turno, falta = paraIgualar(e);
  let { alto, sube } = e, x = e.a[j], a = e.a;
  if (m.que === 'irse') x = { ...x, fuera: true, hablo: true, dijo: 'fuera' };
  else if (m.que === 'igualar') { x = { ...pone(x, falta), hablo: true }; x.dijo = !x.fichas ? 'todo' : falta ? 'iguala' : 'pasa'; }
  else {
    const { min, max } = paraSubir(e), hasta = Math.max(min, Math.min(max, m.a));
    x = { ...pone(x, hasta - x.puesto), hablo: true }; x.dijo = x.fichas ? (alto ? 'sube' : 'apuesta') : 'todo';
    if (x.puesto > alto) { sube = Math.max(sube, x.puesto - alto); alto = x.puesto; a = a.map(y => ({ ...y, hablo: false })); }
  }
  const s = { ...e, alto, sube, a: a.map((y, i) => (i === j ? x : y)) };
  return acaba(s) ? corre(s) : { ...s, turno: sigue(s, j) };
}
export const quedanPoker = (e: Poker) => e.a.flatMap((x, j) => (x.fichas > 0 ? [j] : []));
export const otraManoPoker = (e: Poker, rnd = Math.random) => { const f = e.a.map(x => x.fichas); let b = e.boton; do b = (b + 1) % f.length; while (!f[b]); return repartePoker(f, b, e.mano + 1, rnd); };
/** Qué tan seguido ganaría con estas cartas, probando manos al azar para los demás. */
export function chance(mias: number[], mesa: number[], rivales: number, veces: number, rnd = Math.random): number {
  const resto = Array.from({ length: 52 }, (_, i) => i).filter(c => !mias.includes(c) && !mesa.includes(c)), pide = 5 - mesa.length + rivales * 2;
  let g = 0;
  for (let n = 0; n < veces; n++) {
    for (let i = 0; i < pide; i++) { const k = i + Math.floor(rnd() * (resto.length - i)); [resto[i], resto[k]] = [resto[k], resto[i]]; }
    const m = [...mesa, ...resto.slice(rivales * 2, pide)], yo = mejorMano([...mias, ...m]);
    let v = 1;
    for (let r = 0; r < rivales && v; r++) { const c = compara(yo, mejorMano([resto[r * 2], resto[r * 2 + 1], ...m])); if (c < 0) v = 0; else if (!c) v = 0.5; }
    g += v;
  }
  return g / veces;
}
/** Lo mismo, pero suponiendo que quien apuesta trae algo: para el rival solo se prueba la mejor `parte` de las manos que podría tener. */
export function chanceContra(mias: number[], mesa: number[], parte: number, veces: number, rnd = Math.random): number {
  const resto = Array.from({ length: 52 }, (_, i) => i).filter(c => !mias.includes(c) && !mesa.includes(c)), saca = () => { const a = Math.floor(rnd() * resto.length); let b = Math.floor(rnd() * (resto.length - 1)); if (b >= a) b++; return [resto[a], resto[b]]; };
  const alta = ([a, b]: number[]) => { const x = a % 13, y = b % 13; return [(x === y ? 20 + x * 2 : Math.max(x, y) + Math.min(x, y) * 0.5 + (Math.floor(a / 13) === Math.floor(b / 13) ? 2 : 0) - Math.min(4, Math.abs(x - y)) * 0.4)]; };
  const fuerza = (m: number[]) => (mesa.length ? mejorMano([...m, ...mesa]) : alta(m)), manos = Array.from({ length: 90 }, saca).map(m => ({ m, f: fuerza(m) })).sort((a, b) => compara(b.f, a.f)).slice(0, Math.max(6, Math.round(90 * parte)));
  let g = 0;
  for (let n = 0; n < veces; n++) {
    const { m } = manos[n % manos.length], baja: number[] = []; while (baja.length < 5 - mesa.length) { const c = resto[Math.floor(rnd() * resto.length)]; if (!m.includes(c) && !baja.includes(c)) baja.push(c); }
    const d = compara(mejorMano([...mias, ...mesa, ...baja]), mejorMano([...m, ...mesa, ...baja])); g += d > 0 ? 1 : d ? 0 : 0.5;
  }
  return g / veces;
}
/** La IA no ve las cartas de nadie más: calcula su chance, mira cuánto le cuesta y a veces blofea. */
export function piensaPoker(e: Poker, nivel: string, rnd = Math.random): Apuesta {
  const j = e.turno, x = e.a[j], rivales = vivos(e).length - 1, falta = paraIgualar(e), hay = bote(e), error = nivel === 'facil' ? 0.22 : nivel === 'normal' ? 0.11 : 0;
  const c = Math.max(0, Math.min(1, chance(x.cartas, e.mesa, rivales, nivel === 'facil' ? 60 : nivel === 'normal' ? 150 : 400, rnd) + (rnd() - 0.5) * 2 * error)), justo = 1 / (rivales + 1), precio = falta / (hay + falta || 1), { min, max } = paraSubir(e);
  const sube = (parte: number): Apuesta => { const n = Math.max(min, Math.round(e.alto + (hay + falta) * parte)); return { que: 'subir', a: n > max * 0.75 ? max : n }; }, puede = max > e.alto;
  if (nivel === 'facil') return falta && c < precio * 0.9 ? { que: 'irse' } : puede && c > 0.72 && rnd() < 0.5 ? sube(0.5) : { que: 'igualar' };
  if (nivel === 'dificil') {
    // Contra uno solo piensa qué podría traer según cuánto apostó. Contra varios, pide más para entrar.
    const fuerte = Math.min(1, falta / (x.fichas || 1)), q = rivales === 1 ? chanceContra(x.cartas, e.mesa, falta ? Math.max(0.25, 0.45 - fuerte * 0.3) : 0.8, 360, rnd) : c;
    if (rivales === 1) {
      if (puede && (q > 0.58 || (!falta && (rnd() < 0.25 || (q > 0.45 && rnd() < 0.6))))) return sube(q > 0.8 ? 1.3 : q > 0.58 ? 0.8 : 0.6);
      return !falta || q >= precio ? { que: 'igualar' } : { que: 'irse' };
    }
    if (puede && c > justo + (1 - justo) * (0.42 + fuerte * 0.3)) return sube(c > 0.8 ? 1.3 : 0.8);
    if (puede && !falta && rnd() < 0.15) return sube(0.6);
    return !falta || c >= precio + 0.06 + fuerte * 0.2 ? { que: 'igualar' } : { que: 'irse' };
  }
  // Una apuesta grande casi siempre trae algo atrás: hay que pedir más para pagarla.
  const pide = precio + (falta > x.fichas * 0.35 ? 0.1 : 0.02), blofeo = 0.05;
  if (puede && c > justo + (1 - justo) * 0.42 && rnd() < 0.8) return sube(c > 0.82 ? 0.9 : 0.55);
  if (puede && !falta && c > justo * 1.15 && rnd() < 0.4) return sube(0.45);
  if (puede && falta <= e.ciega * 2 && rnd() < blofeo && rivales < 3) return sube(0.6);
  return !falta || c >= pide ? { que: 'igualar' } : { que: 'irse' };
}
