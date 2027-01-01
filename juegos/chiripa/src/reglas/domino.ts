// Dominó doble seis. Contra uno se roba del montón; en parejas se reparten todas y tu compañero se sienta enfrente.
import { azar, revuelve } from '../tipos.ts';

export const FICHAS: [number, number][] = []; for (let a = 0; a < 7; a++) for (let b = a; b < 7; b++) FICHAS.push([a, b]);
export const suma = (f: number) => FICHAS[f][0] + FICHAS[f][1];
/** Una ficha puesta: `f` cuál es y cómo quedó, de izquierda a derecha. */
export interface Puesta { f: number; a: number; b: number; }
/** lado 0 es la punta izquierda y 1 la derecha. */
export interface JugadaDomino { f: number; lado: number; }
export interface Domino {
  manos: number[][]; mesa: Puesta[]; /** La que abrió: desde ahí crece la fila para los dos lados. */ primera?: number; pozo: number[]; turno: number; pasos: number; puntos: number[]; parejas: boolean; meta: number;
  /** Con qué se tiene que abrir la primera mano; después se abre con cualquiera. */
  abre: number | null; /** Los números que ya se sabe que no trae cada quien, porque pasó. */ no: number[][];
  ult: { j: number; que: 'pone' | 'roba' | 'pasa'; f?: number; lado?: number } | null;
  cierre: { gana: number | null; tranca: boolean; lleva: number } | null; mano: number;
}
const equipo = (e: Domino, j: number) => (e.parejas ? j % 2 : j);
export function repartoDomino(parejas: boolean, puntos: number[], inicia: number | null, mano: number, rnd = Math.random): Domino {
  const n = parejas ? 4 : 2;
  let l: number[], manos: number[][];
  do { l = revuelve(FICHAS.map((_, i) => i), rnd); manos = Array.from({ length: n }, (_, j) => l.slice(j * 7, j * 7 + 7).sort((a, b) => a - b)); } while (inicia === null && !manos.flat().some(f => FICHAS[f][0] === FICHAS[f][1]));
  let abre: number | null = null, turno = inicia ?? 0;
  if (inicia === null) { for (let d = 6; d >= 0; d--) { const f = FICHAS.findIndex(x => x[0] === d && x[1] === d), j = manos.findIndex(m => m.includes(f)); if (j >= 0) { abre = f; turno = j; break; } } }
  return { manos, mesa: [], pozo: l.slice(n * 7), turno, pasos: 0, puntos, parejas, meta: parejas ? 100 : 50, abre, no: manos.map(() => []), ult: null, cierre: null, mano };
}
export const nuevoDomino = (parejas: boolean, rnd = Math.random) => repartoDomino(parejas, [0, 0], null, 1, rnd);
export const puntas = (e: Domino): [number, number] | null => (e.mesa.length ? [e.mesa[0].a, e.mesa[e.mesa.length - 1].b] : null);
export function jugadasDomino(e: Domino, j = e.turno): JugadaDomino[] {
  if (e.cierre) return [];
  const p = puntas(e);
  if (!p) return e.manos[j].filter(f => e.abre === null || f === e.abre).map(f => ({ f, lado: 1 }));
  return e.manos[j].flatMap(f => { const [a, b] = FICHAS[f]; return [0, 1].filter(l => (a === p[l] || b === p[l]) && !(l === 1 && p[0] === p[1])).map(lado => ({ f, lado })); });
}
const cierra = (e: Domino): Domino => {
  const limpio = e.manos.findIndex(m => !m.length), n = e.manos.map(m => m.reduce((a, f) => a + suma(f), 0));
  let gana: number | null = limpio, tranca = false;
  if (limpio < 0) { tranca = true; const menos = Math.min(...n), l = n.flatMap((x, j) => (x === menos ? [j] : [])); gana = new Set(l.map(j => equipo(e, j))).size === 1 ? l[0] : null; }
  const lleva = gana === null ? 0 : n.reduce((a, x, j) => a + (equipo(e, j) === equipo(e, gana!) ? 0 : x), 0), puntos = [...e.puntos];
  if (gana !== null) puntos[equipo(e, gana)] += lleva;
  return { ...e, puntos, cierre: { gana, tranca, lleva } };
};
export function ponDomino(e: Domino, { f, lado }: JugadaDomino): Domino {
  const j = e.turno, [x, y] = FICHAS[f], p = puntas(e), manos = e.manos.map((m, i) => (i === j ? m.filter(k => k !== f) : m));
  const pone: Puesta = !p ? { f, a: x, b: y } : lado ? { f, a: p[1], b: x === p[1] ? y : x } : { f, a: x === p[0] ? y : x, b: p[0] };
  const s: Domino = { ...e, manos, primera: p ? e.primera : f, mesa: lado ? [...e.mesa, pone] : [pone, ...e.mesa], turno: (j + 1) % e.manos.length, pasos: 0, abre: null, ult: { j, que: 'pone', f, lado } };
  if (!manos[j].length) return cierra(s);
  // Trancado: si ya nadie trae de las puntas y no hay de dónde robar, aquí se acaba la mano.
  return !s.pozo.length && s.manos.every((_, i) => !jugadasDomino(s, i).length) ? cierra(s) : s;
}
/** Sin ficha que sirva: roba una si hay montón; si no, pasa. */
export function robaOPasa(e: Domino): Domino {
  const j = e.turno, p = puntas(e) ?? [], no = e.no.map((l, i) => (i === j ? [...new Set([...l, ...p])] : l));
  if (e.pozo.length) return { ...e, manos: e.manos.map((m, i) => (i === j ? [...m, e.pozo[0]] : m)), pozo: e.pozo.slice(1), no: e.no.map((l, i) => (i === j ? [] : l)), ult: { j, que: 'roba' } };
  const s: Domino = { ...e, no, pasos: e.pasos + 1, turno: (j + 1) % e.manos.length, ult: { j, que: 'pasa' } };
  return s.pasos >= s.manos.length ? cierra(s) : s;
}
export const otraMano = (e: Domino, rnd = Math.random) => repartoDomino(e.parejas, e.puntos, e.cierre!.gana ?? (e.turno % e.manos.length), e.mano + 1, rnd);
/** Qué lado (0 el mío y el de mi compañero) ya llegó a la meta. */
export const ganoDomino = (e: Domino) => { const i = e.puntos.findIndex(p => p >= e.meta); return i < 0 ? null : i; };

/** Lo que vale una ficha para jugarla: soltar las pesadas y las mulas, y dejar puntas de las que traigo. */
function gusto(e: Domino, m: JugadaDomino): number {
  const s = ponDomino(e, m), mano = e.manos[e.turno].filter(f => f !== m.f), [a, b] = FICHAS[m.f], p = puntas(s)!, sirve = (n: number) => mano.filter(f => FICHAS[f].includes(n)).length;
  return (mano.length ? 0 : 1e3) + suma(m.f) * 0.5 + (a === b ? 4 : 0) + sirve(p[0]) * 2 + (p[1] === p[0] ? 0 : sirve(p[1]) * 2);
}
const avanza = (e: Domino, escoge: (x: Domino, l: JugadaDomino[]) => JugadaDomino) => { const l = jugadasDomino(e); return l.length ? ponDomino(e, escoge(e, l)) : robaOPasa(e); };
/** La IA solo ve su mano y la mesa. En difícil imagina muchas manos posibles de los demás (sin lo que ya pasaron) y juega cada una hasta el final. */
export function piensaDomino(e: Domino, nivel: string, rnd = Math.random, ms = 700): JugadaDomino {
  const l = jugadasDomino(e), j = e.turno;
  if (l.length === 1) return l[0];
  if (nivel === 'facil') return l[azar(l.length, rnd)];
  const por = l.map(m => ({ m, v: gusto(e, m) + rnd() })).sort((a, b) => b.v - a.v);
  if (nivel === 'normal') return por[0].m;
  const ocultas = [...e.manos.flatMap((m, i) => (i === j ? [] : m)), ...e.pozo], total = new Map(l.map(m => [m, 0])), hasta = performance.now() + ms, rapido = (_: Domino, k: JugadaDomino[]) => { let b = k[0], v = -1; for (const m of k) { const w = suma(m.f) + (FICHAS[m.f][0] === FICHAS[m.f][1] ? 4 : 0) + rnd() * 6; if (w > v) { v = w; b = m; } } return b; };
  for (let n = 0; n < 160 && performance.now() < hasta; n++) {
    let manos: number[][] | null = null, pozo: number[] = [];
    for (let intento = 0; intento < 12 && !manos; intento++) {
      const r = revuelve(ocultas, rnd); let ok = true;
      const m = e.manos.map((x, i) => { if (i === j) return x; const sale: number[] = []; for (let k = 0; k < r.length && sale.length < x.length;) { if (intento < 11 && FICHAS[r[k]].some(z => e.no[i].includes(z))) k++; else sale.push(...r.splice(k, 1)); } if (sale.length < x.length) ok = false; return sale; });
      if (ok) { manos = m; pozo = r; }
    }
    if (!manos) continue;
    for (const m of l) {
      let x = ponDomino({ ...e, manos, pozo }, m);
      for (let k = 0; k < 90 && !x.cierre; k++) x = avanza(x, rapido);
      if (x.cierre?.gana != null) total.set(m, total.get(m)! + (equipo(e, x.cierre.gana) === equipo(e, j) ? 12 : -12) + (x.puntos[equipo(e, j)] - e.puntos[equipo(e, j)] - (x.puntos[1 - equipo(e, j)] - e.puntos[1 - equipo(e, j)])) * 0.5);
    }
  }
  return [...total].sort((a, b) => b[1] - a[1])[0][0];
}
