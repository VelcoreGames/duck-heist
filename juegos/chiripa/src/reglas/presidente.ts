// Presidente: gana quien se queda primero sin cartas. Se tira la misma cantidad, cada vez más alta; el 2 limpia la mesa. Son tres manos.
import { numIngles, paloIngles } from '../baraja.ts';
import { azar, revuelve } from '../tipos.ts';

/** `pasaron`: quiénes esperan a que se limpie. `salen`: en qué orden van acabando. `cambio`: lo que se dieron el último y el Presidente. */
export interface Presidente { manos: number[][]; mesa: number[][]; de: number | null; turno: number; pasaron: boolean[]; salen: number[]; puntos: number[]; mano: number; cierre: boolean; cambio: { sube: number[]; baja: number[]; jefe: number; cola: number } | null; ult: { j: number; que: 'tira' | 'pasa' | 'limpia'; l?: number[] } | null; n: number; /** Con tres, lo que no se repartió. Nadie sabe cuáles son. */ fuera: number[]; }
export const MANOS = 3;
/** Del 3, el más bajo, al as; y el 2 arriba de todos. */
export const alto = (c: number) => (numIngles(c) + 12) % 13;
export const ordena = (l: number[]) => [...l].sort((a, b) => alto(a) - alto(b) || paloIngles(a) - paloIngles(b));
const reparte = (gente: number, rnd: () => number) => { const l = revuelve(Array.from({ length: 52 }, (_, i) => i), rnd); return { manos: Array.from({ length: gente }, (_, j) => ordena(l.slice(j * 13, j * 13 + 13))), fuera: l.slice(gente * 13) }; };
const limpia = { mesa: [] as number[][], de: null, salen: [] as number[], cierre: false, ult: null, n: 0 };
export function nuevoPresidente(gente: number, rnd = Math.random): Presidente {
  const { manos, fuera } = reparte(gente, rnd), baja = Math.min(...manos.flat().map(c => alto(c) * 4 + paloIngles(c)));
  return { ...limpia, manos, fuera, turno: manos.findIndex(m => m.some(c => alto(c) * 4 + paloIngles(c) === baja)), pasaron: manos.map(() => false), puntos: manos.map(() => 0), mano: 1, cambio: null };
}
export const arribaP = (e: Presidente) => e.mesa.at(-1) ?? null;
/** Todo lo que puede tirar: para no repetir, de cada número toma los primeros. */
export function opcionesP(e: Presidente, j = e.turno): number[][] {
  const a = arribaP(e), por = new Map<number, number[]>(); for (const c of e.manos[j]) por.set(alto(c), [...(por.get(alto(c)) ?? []), c]);
  return [...por].flatMap(([v, l]) => (a ? (v > alto(a[0]) && l.length >= a.length ? [l.slice(0, a.length)] : []) : l.map((_, i) => l.slice(0, i + 1))));
}
/** Quién sigue: se brinca a quien ya pasó y a quien ya acabó. Si nadie puede, se limpia y abre quien tiró al último. */
function sigueP(e: Presidente, j: number): Presidente {
  const n = e.manos.length, l = Array.from({ length: n }, (_, k) => (j + 1 + k) % n).filter(q => e.manos[q].length && !e.pasaron[q] && q !== e.de);
  if (e.de !== null && l.length) return { ...e, turno: l[0] };
  const abre = e.de ?? j, q = Array.from({ length: n }, (_, k) => (abre + k) % n).find(x => e.manos[x].length)!;
  return { ...e, mesa: [], de: null, pasaron: e.pasaron.map(() => false), turno: q };
}
export function tiraP(e: Presidente, l: number[]): Presidente {
  const j = e.turno, manos = e.manos.map((m, i) => (i === j ? m.filter(c => !l.includes(c)) : m)), salen = manos[j].length ? e.salen : [...e.salen, j];
  const s: Presidente = { ...e, manos, salen, mesa: [...e.mesa, l], de: j, ult: { j, que: 'tira', l }, n: e.n + 1 }, quedan = manos.flatMap((m, i) => (m.length ? [i] : []));
  if (quedan.length === 1) { const orden = [...salen, quedan[0]]; return { ...s, salen: orden, cierre: true, puntos: e.puntos.map((p, i) => p + (orden[0] === i ? 3 : orden[1] === i ? 1 : 0)) }; }
  // El 2 limpia de una vez, y vuelve a abrir quien lo tiró.
  return alto(l[0]) === 12 ? { ...sigueP({ ...s, pasaron: s.pasaron.map(() => true) }, j), ult: { j, que: 'limpia', l } } : sigueP(s, j);
}
export const pasaP = (e: Presidente): Presidente => sigueP({ ...e, pasaron: e.pasaron.map((x, i) => x || i === e.turno), ult: { j: e.turno, que: 'pasa' } }, e.turno);
/** En la mano que sigue, el último le da sus dos mejores al Presidente y recibe las dos peores. Abre el último. */
export function otraP(e: Presidente, rnd = Math.random): Presidente {
  const { manos, fuera } = reparte(e.manos.length, rnd), jefe = e.salen[0], cola = e.salen.at(-1)!, sube = manos[cola].slice(-2), baja = manos[jefe].slice(0, 2);
  manos[jefe] = ordena([...manos[jefe].slice(2), ...sube]); manos[cola] = ordena([...manos[cola].slice(0, -2), ...baja]);
  return { ...limpia, manos, fuera, turno: cola, pasaron: manos.map(() => false), puntos: e.puntos, mano: e.mano + 1, cambio: { sube, baja, jefe, cola } };
}
/** Con más puntos al acabar las tres manos. Si empatan, quien quedó mejor en la última. */
export const ganoP = (e: Presidente) => (e.cierre && e.mano >= MANOS ? [...e.salen].sort((a, b) => e.puntos[b] - e.puntos[a])[0] : null);
/** Qué tira la IA; null si pasa. */
export function piensaP(e: Presidente, nivel: string, rnd = Math.random, ms = 450): number[] | null {
  const l = opcionesP(e), abre = !e.mesa.length; if (!l.length) return null;
  if (nivel === 'dificil') return imagina(e, l, rnd, ms);
  if (nivel === 'facil' && rnd() < 0.5) return !abre && rnd() < 0.3 ? null : l[azar(l.length, rnd)];
  const mano = e.manos[e.turno], hay = (c: number) => mano.filter(x => alto(x) === alto(c)).length, apura = Math.min(...e.manos.filter((m, i) => i !== e.turno && m.length).map(m => m.length)) < 4;
  // Suelta lo más bajo y completo. Las muy altas las guarda, salvo que a alguien ya le falte poco.
  const v = l.map(x => ({ x, v: alto(x[0]) + (hay(x[0]) - x.length) * 4 - (abre ? x.length * 1.5 : 0) })).sort((a, b) => a.v - b.v)[0];
  return !abre && v.v > 10 && !apura && mano.length > 4 && v.x.length < mano.length ? null : v.x;
}
function imagina(e: Presidente, l: number[][], rnd: () => number, ms: number): number[] | null {
  const j = e.turno, ops: (number[] | null)[] = e.mesa.length ? [...l, null] : l, v = ops.map(() => 0), hasta = performance.now() + ms;
  // Las que no ha visto: lo que traen los demás y, entre tres, lo que no se repartió.
  const otras = [...e.manos.flatMap((m, i) => (i === j ? [] : m)), ...e.fuera];
  for (let n = 0; n < 160 && performance.now() < hasta; n++) {
    const r = revuelve(otras, rnd); let k = 0;
    const x = { ...e, manos: e.manos.map((m, i) => (i === j ? m : ordena(r.slice(k, k += m.length)))) };
    ops.forEach((o, i) => { let s = o ? tiraP(x, o) : pasaP(x); for (let t = 0; t < 300 && !s.cierre && !s.salen.includes(j); t++) { const q = piensaP(s, 'sensata', rnd); s = q ? tiraP(s, q) : pasaP(s); } const p = s.salen.indexOf(j); v[i] += p === 0 ? 3 : p === 1 ? 1 : 0; });
  }
  return ops[v.indexOf(Math.max(...v))];
}
