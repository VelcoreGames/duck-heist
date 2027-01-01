import { azar, revuelve, type Jugada, type Reglas } from './tipos.ts';

const GANA = 1e6, YA = Symbol('se acabó el tiempo');
/** `prof`: cuántas jugadas adelante. `ms`: cuánto puede tardar. `ruido`: cuánto se equivoca al comparar. `loca`: cada cuánto juega sin pensar. */
export interface Cabeza { prof: number; ms?: number; ruido?: number; loca?: number; }

/** Piensa una jugada: prueba todo lo que puede pasar unas jugadas adelante y se queda con lo menos malo (alfa-beta, cada vez más hondo hasta que se acaba el tiempo). */
export function busca<E extends { turno: number }, M extends Jugada>(r: Reglas<E, M>, e: E, { prof, ms = 900, ruido = 0, loca = 0 }: Cabeza, rnd = Math.random): M {
  const todas = r.jugadas(e);
  if (todas.length === 1) return todas[0];
  if (rnd() < loca) return todas[azar(todas.length, rnd)];
  const hasta = performance.now() + ms, signo = e.turno === 0 ? 1 : -1;
  let n = 0;
  const ve = (x: E, p: number, a: number, b: number, h: number): number => {
    if ((++n & 127) === 0 && performance.now() > hasta) throw YA;
    const f = r.fin(x);
    if (f) return f.gana === null ? 0 : f.gana === 0 ? GANA - h : h - GANA;
    if (p <= 0) return r.valor(x);
    const mas = x.turno === 0;
    let m = mas ? -Infinity : Infinity;
    for (const j of (r.utiles ?? r.jugadas)(x)) {
      const v = ve(r.aplica(x, j), p - 1, a, b, h + 1);
      if (mas) { if (v > m) m = v; if (m > a) a = m; } else { if (v < m) m = v; if (m < b) b = m; }
      if (a >= b) break;
    }
    return m;
  };
  let orden = revuelve((r.utiles ?? r.jugadas)(e), rnd).map(j => ({ j, v: 0 })), mejor = orden[0].j;
  for (let p = 1; p <= prof; p++) {
    try {
      let a = -Infinity;
      const van: typeof orden = [];
      for (const { j } of orden) {
        // Con ruido hay que saber cuánto vale cada una; sin ruido basta saber que no es mejor que la que ya se tiene.
        const s = r.aplica(e, j), v = signo * (signo > 0 ? ve(s, p - 1, ruido ? -Infinity : a, Infinity, 1) : ve(s, p - 1, -Infinity, ruido ? Infinity : -a, 1));
        van.push({ j, v }); if (v > a) a = v;
      }
      orden = van.sort((x, y) => y.v - x.v);
      mejor = orden[0].j;
      if (orden[0].v > GANA / 2) break;
    } catch (x) { if (x !== YA) throw x; break; }
  }
  if (!ruido) return mejor;
  return orden.map(o => ({ j: o.j, v: o.v + (rnd() - 0.5) * 2 * ruido })).sort((x, y) => y.v - x.v)[0].j;
}
