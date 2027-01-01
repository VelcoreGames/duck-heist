// Timbiriche: por turnos se une un par de puntos. Quien cierra un cuadrito se lo queda y vuelve a tirar.
import { azar, type Final, type Jugada, type Reglas } from '../tipos.ts';

/** `l`: de quién es cada raya (-1 sin poner). Primero las acostadas, de arriba a abajo, y luego las paradas. `c`: de quién es cada cuadro. */
export interface Timbiriche { n: number; l: number[]; c: number[]; turno: number; ult: number; }
const H = (n: number) => n * (n + 1);
/** Las cuatro rayas de un cuadro: arriba, abajo, izquierda y derecha. */
export const rayasDe = (n: number, k: number) => { const f = Math.floor(k / n), c = k % n; return [f * n + c, (f + 1) * n + c, H(n) + f * (n + 1) + c, H(n) + f * (n + 1) + c + 1]; };
const memo = new Map<number, { cuadros: number[][]; de: number[][] }>();
export const forma = (n: number) => { let f = memo.get(n); if (!f) { const cuadros = Array.from({ length: n * n }, (_, k) => rayasDe(n, k)), de: number[][] = Array.from({ length: 2 * H(n) }, () => []); cuadros.forEach((r, k) => r.forEach(x => de[x].push(k))); memo.set(n, f = { cuadros, de }); } return f; };
const puestas = (e: Timbiriche, k: number) => forma(e.n).cuadros[k].reduce((a, x) => a + (e.l[x] >= 0 ? 1 : 0), 0);
export const TIMBIRICHE: Reglas<Timbiriche> = {
  nueva: op => { const n = Number(op.tam) || 4; return { n, l: Array<number>(2 * H(n)).fill(-1), c: Array<number>(n * n).fill(-1), turno: 0, ult: -1 }; },
  jugadas: e => e.l.flatMap((x, a) => (x < 0 ? [{ a }] : [])),
  aplica(e, m) {
    const l = [...e.l], c = [...e.c];
    l[m.a] = e.turno;
    const { cuadros, de } = forma(e.n), cierra = de[m.a].filter(k => cuadros[k].every(x => l[x] >= 0));
    for (const k of cierra) c[k] = e.turno;
    return { ...e, l, c, turno: cierra.length ? e.turno : 1 - e.turno, ult: m.a };
  },
  fin(e): Final | null { if (e.c.includes(-1)) return null; const a = e.c.filter(x => x === 0).length, b = e.c.length - a; return { gana: a === b ? null : a > b ? 0 : 1, porque: 'cuenta' }; },
  valor: e => e.c.reduce((a, x) => a + (x < 0 ? 0 : x ? -10 : 10), 0),
};
/** Cuántos cuadros se lleva el otro si pongo esta raya y los cierra todos en fila. */
function regala(e: Timbiriche, a: number): number {
  let x = TIMBIRICHE.aplica(e, { a }), n = 0;
  for (;;) { const k = x.c.findIndex((c, i) => c < 0 && puestas(x, i) === 3); if (k < 0) return n; x = TIMBIRICHE.aplica(x, { a: forma(e.n).cuadros[k].find(r => x.l[r] < 0)! }); n++; if (x.turno === e.turno && n > 99) return n; }
}
export function piensaTimbiriche(e: Timbiriche, nivel: string, busca: (prof: number) => Jugada, rnd = Math.random): Jugada {
  const todas = TIMBIRICHE.jugadas(e), { de } = forma(e.n), libres = todas.length;
  const cierra = todas.filter(m => de[m.a].some(k => puestas(e, k) === 3)), seguras = todas.filter(m => de[m.a].every(k => puestas(e, k) !== 2));
  const una = (l: Jugada[]) => l[azar(l.length, rnd)];
  if (nivel === 'facil') return cierra.length && rnd() < 0.85 ? una(cierra) : seguras.length && rnd() < 0.6 ? una(seguras) : una(todas);
  // Casi al final se calcula todo: ahí se gana o se pierde, dejando dos para quedarse con la fila larga.
  if (nivel === 'dificil' && libres <= 15) return busca(15);
  if (cierra.length) {
    // Antes de cerrar los últimos dos de una fila, ver si conviene dejarlos para que el otro tenga que abrir la que sigue.
    if (nivel === 'dificil' && !seguras.length && cierra.length <= 2) {
      const tras = cierra.reduce((x, m) => (x.l[m.a] < 0 ? TIMBIRICHE.aplica(x, m) : x), e), quedan = TIMBIRICHE.jugadas(tras);
      const dejar = todas.filter(m => !cierra.includes(m) && regala(e, m.a) === 2 && de[m.a].some(k => puestas(e, k) === 2));
      if (quedan.length && dejar.length && !quedan.some(m => de[m.a].every(k => puestas(tras, k) !== 2)) && Math.min(...quedan.map(m => regala(tras, m.a))) > 2) return una(dejar);
    }
    return una(cierra);
  }
  if (seguras.length) return una(seguras);
  const v = todas.map(m => ({ m, n: regala(e, m.a) })), menos = Math.min(...v.map(x => x.n));
  return una(v.filter(x => x.n === menos).map(x => x.m));
}
