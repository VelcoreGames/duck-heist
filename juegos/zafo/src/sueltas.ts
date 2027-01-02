// De dónde sale lo que acabo de jugar: cuando la base contesta, la carta ya no está en mi mano. Aquí se apunta dónde estaba.

/** Una carta (su `data-k`) y dónde quedó. Con -1 es la tapada del mazo, que todavía no se sabe cuál es. `dedo`: la trajeron arrastrando. */
export interface Suelta { n: number; r: DOMRect; dedo?: boolean }
let sueltas: Suelta[] = [], baja: (() => void) | null = null;

/** Las que toqué para jugarlas. Las que traje con el dedo ya están apuntadas donde cayeron. */
export function soltar(...l: (Element | null | undefined)[]) {
  if (!baja) sueltas = [];
  for (const e of l) if (e instanceof HTMLElement && !sueltas.some(s => s.n === Number(e.dataset.k))) sueltas.push({ n: Number(e.dataset.k), r: e.getBoundingClientRect() });
}
/** Las que solté con el dedo. Se quedan ahí, en el aire, hasta que la mesa las recibe: `quita` las borra. */
export const soltarConDedo = (l: Suelta[], quita: () => void) => { sueltas = l; baja = quita; };
/** De dónde sale la carta `n`, si es de las que acabo de soltar. Las mías que caen tapadas no dicen cuál son: sale de cualquiera. */
export function deDonde(n: number, mia = false): Suelta | null {
  const i = sueltas.findIndex(s => s.n === n), cual = i >= 0 ? i : mia && n < 0 ? 0 : -1;
  return cual < 0 ? null : sueltas.splice(cual, 1)[0] ?? null;
}
/** No se pudo jugar: la carta regresa a la mano. */
export const noCayo = () => { baja = null; sueltas = []; };
/** La mesa ya cambió: lo que estaba en el aire se quita, y lo apuntado ya no sirve. */
export function yaCayo() { const q = baja; noCayo(); q?.(); }
