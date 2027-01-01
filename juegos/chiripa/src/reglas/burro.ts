// Burro castigado: se sigue el palo; quien no tiene, toma hasta que le salga. La última persona con cartas es el burro.
import { numEspanol, paloEspanol } from '../baraja.ts';
import { azar, revuelve } from '../tipos.ts';

/** `salen`: quiénes ya se quedaron sin cartas, en orden. `cierre`: ya tiraron todos y falta recoger. `burro`: quién perdió. */
export interface Burro { manos: number[][]; mazo: number[]; mesa: { j: number; c: number }[]; faltan: number[]; turno: number; salen: number[]; gana: number | null; burro: number | null; cierre: boolean; n: number; ult: { j: number; que: 'tira' | 'toma' | 'pasa' | 'abre'; c?: number; n?: number } | null; }
const vivos = (e: Burro) => e.manos.flatMap((m, j) => (m.length ? [j] : [])), desde = (e: Burro, j: number) => { const n = e.manos.length, l = vivos(e); return Array.from({ length: n }, (_, k) => (j + k) % n).filter(q => l.includes(q)); };
export function nuevoBurro(gente: number, rnd = Math.random): Burro {
  const l = revuelve(Array.from({ length: 40 }, (_, i) => i), rnd), manos = Array.from({ length: gente }, (_, j) => l.slice(j * 5, j * 5 + 5));
  return { manos, mazo: l.slice(gente * 5), mesa: [], faltan: manos.map((_, j) => j), turno: 0, salen: [], gana: null, burro: null, cierre: false, n: 0, ult: null };
}
export const paloBurro = (e: Burro) => (e.mesa.length ? paloEspanol(e.mesa[0].c) : null);
export const sirvenBurro = (e: Burro, j = e.turno) => { const p = paloBurro(e); return p === null ? e.manos[j] : e.manos[j].filter(c => paloEspanol(c) === p); };
const pasaTurno = (e: Burro): Burro => { const faltan = e.faltan.slice(1); return faltan.length ? { ...e, faltan, turno: faltan[0] } : { ...e, faltan, cierre: true }; };
export function tiraBurro(e: Burro, c: number): Burro {
  const j = e.turno, manos = e.manos.map((m, i) => (i === j ? m.filter(x => x !== c) : m)), salen = manos[j].length ? e.salen : [...e.salen, j];
  return pasaTurno({ ...e, manos, salen, gana: salen[0] ?? null, mesa: [...e.mesa, { j, c }], n: e.n + 1, ult: { j, que: 'tira', c } });
}
/** Toma una. Sigue siendo su turno hasta que tenga de ese palo; si ya no hay montón, pasa. */
export function tomaBurro(e: Burro): Burro {
  const j = e.turno; if (!e.mazo.length) return pasaTurno({ ...e, ult: { j, que: 'pasa' } });
  return { ...e, manos: e.manos.map((m, i) => (i === j ? [...m, e.mazo[0]] : m)), mazo: e.mazo.slice(1), ult: { j, que: 'toma', c: e.mazo[0], n: (e.ult?.j === j && e.ult.que === 'toma' ? e.ult.n! : 0) + 1 } };
}
export const masAlta = (e: Burro) => { const p = paloBurro(e); return e.mesa.filter(x => paloEspanol(x.c) === p).reduce((a, b) => (numEspanol(b.c) > numEspanol(a.c) ? b : a)); };
/** Se lleva la vuelta la más alta, y esa persona abre la que sigue. */
export function recogeBurro(e: Burro): Burro {
  const g = masAlta(e).j, l = desde(e, g), s: Burro = { ...e, mesa: [], cierre: false, ult: { j: g, que: 'abre' } };
  return l.length < 2 ? { ...s, burro: l[0] ?? e.salen.at(-1)!, faltan: [] } : { ...s, faltan: l, turno: l[0] };
}
/** Qué tira la IA; null si tiene que tomar o pasar. */
export function piensaBurro(e: Burro, nivel: string, rnd = Math.random, ms = 450): number | null {
  const l = sirvenBurro(e); if (!l.length) return null;
  if (l.length === 1) return l[0];
  if (nivel === 'dificil') return imagina(e, l, rnd, ms);
  // En fácil casi siempre suelta la más baja, y así casi nunca le toca abrir.
  if (nivel === 'facil') return rnd() < 0.5 ? l[azar(l.length, rnd)] : l.reduce((a, b) => (numEspanol(b) < numEspanol(a) ? b : a));
  const alta = [...l].sort((a, b) => numEspanol(b) - numEspanol(a));
  if (!e.mesa.length) { const de = (c: number) => e.manos[e.turno].filter(x => paloEspanol(x) === paloEspanol(c)).length; return alta.sort((a, b) => numEspanol(b) + de(b) * 0.3 - numEspanol(a) - de(a) * 0.3)[0]; }
  // Si puede ganar, con la menor que alcance cuando ya nadie falta; si no, suelta la más baja.
  const va = numEspanol(masAlta(e).c), ganan = alta.filter(c => numEspanol(c) > va);
  return ganan.length ? (e.faltan.length === 1 ? ganan.at(-1)! : ganan[0]) : alta.at(-1)!;
}
function imagina(e: Burro, l: number[], rnd: () => number, ms: number): number {
  const j = e.turno, ocultas = [...e.manos.flatMap((m, i) => (i === j ? [] : m)), ...e.mazo], v = l.map(() => 0), hasta = performance.now() + ms;
  for (let n = 0; n < 160 && performance.now() < hasta; n++) {
    const r = revuelve(ocultas, rnd); let k = 0;
    const manos = e.manos.map((m, i) => (i === j ? m : r.slice(k, k += m.length))), x = { ...e, manos, mazo: r.slice(k) };
    l.forEach((c, i) => {
      let s = tiraBurro(x, c);
      for (let t = 0; t < 400 && s.burro === null && !s.salen.includes(j); t++) { if (s.cierre) { s = recogeBurro(s); continue; } const q = piensaBurro(s, 'sensata', rnd); s = q === null ? tomaBurro(s) : tiraBurro(s, q); }
      v[i] += s.gana === j ? 1 : s.burro === j ? 0 : 0.3; // Salir primero es lo mejor; en medio, por lo menos no es el burro.
    });
  }
  return l[v.indexOf(Math.max(...v))];
}
