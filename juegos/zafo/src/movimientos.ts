import type { Ultima } from './tipos';
import { sigueEn, valorDe } from './naipes.ts';

// Las cuentas de lo que se mueve, sin tocar la pantalla. Quien dibuja es efectos.ts.

/** Lo que se le grita a alguien en la mesa de Última carta. Sin `quien`, es para todos. */
export interface Grito { quien: string | null; que: 'salta' | 'voltea' | 'toma' | 'color' | 'debes' | 'canto' | 'cacho' | 'cambio' | 'pasan' | 'tira' | 'todos' | 'fuera'; n?: number; }
export interface Viajes {
  /** Empieza una mano: se reparten todas las mías. */
  reparte: boolean;
  /** La carta que cayó en la mesa. `quien` es null si no se alcanzó a ver de quién salió. */
  puso: { quien: string | null; naipe: number } | null;
  tomaron: { quien: string; n: number }[];
  /** Las que llegaron a mi mano. */
  mias: number[];
  /** Sin piedad: las manos que cambiaron de dueño, de quién a quién. */
  cambian: [string, string][];
  grita: Grito | null;
}

function gritoDe({ ultimo: x }: Ultima): Grito | null {
  if (x?.fuera) return { quien: x.fuera, que: 'fuera' };
  if (x?.que === 'pila') return { quien: x.quien, que: 'toma', n: x.n };
  if (x?.que === 'canto') return { quien: x.quien, que: 'canto' };
  if (x?.que === 'cacho') return { quien: x.a ?? null, que: 'cacho', n: x.n };
  if (x?.que !== 'jugo') return null;
  switch (valorDe(x.naipe!)) {
    case 10: return { quien: x.a ?? null, que: 'salta' };
    case 11: return { quien: null, que: 'voltea' };
    case 12: case 17: case 18: case 19: return { quien: x.a ?? null, que: 'toma', n: x.n };
    case 7: return x.a ? { quien: x.a, que: 'cambio' } : null;
    case 0: return { quien: null, que: 'pasan' };
    case 15: return { quien: x.quien, que: 'tira' };
    case 16: return { quien: x.quien, que: 'todos' };
    case 13: return { quien: null, que: 'color' };
    case 14: return { quien: x.a ?? null, que: 'debes', n: x.n };
    default: return null;
  }
}

/** Quién le dio su mano a quién con el 7 y el 0 de Sin piedad. */
function cambios(u: Ultima): [string, string][] {
  const x = u.ultimo;
  // Si con esa carta se le acabaron, nadie cambia nada.
  if (x?.que !== 'jugo' || u.fase !== 'jugar') return [];
  const v = valorDe(x.naipe!);
  if (v === 7 && x.a) return [[x.quien, x.a], [x.a, x.quien]];
  return v === 0 ? u.orden.map(de => [de, sigueEn(u, de)!] as [string, string]) : [];
}

/** Qué cartas viajan entre dos vistas de la mesa de Última carta. */
export function viajes(a: Ultima | null, u: Ultima): Viajes {
  const nada: Viajes = { reparte: false, puso: null, tomaron: [], mias: [], cambian: [], grita: null };
  if (u.fase !== 'jugar') return nada;
  if (!a || a.mano !== u.mano || a.fase !== 'jugar') return { ...nada, reparte: true, mias: u.mias };
  if (a.paso === u.paso) return nada;
  const arriba = u.mesa[u.mesa.length - 1], x = u.ultimo, de = cambios(u);
  return {
    reparte: false,
    puso: arriba === a.mesa[a.mesa.length - 1] ? null : { quien: x?.que === 'jugo' && x.naipe === arriba ? x.quien : null, naipe: arriba },
    cambian: de,
    tomaron: de.length ? [] : u.orden.map(quien => ({ quien, n: (u.cuantas[quien] ?? 0) - (a.cuantas[quien] ?? 0) })).filter(t => t.n > 0),
    mias: u.mias.filter(n => !a.mias.includes(n)),
    grita: gritoDe(u),
  };
}

/** Un lugar de la pantalla y a qué tamaño se ve ahí lo que viaja. */
export interface Parada { x: number; y: number; e: number; }
const suave = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
/** El camino de algo que se avienta de un lugar a otro: sube `alto` a la mitad y llega frenando. */
export function curva(de: Parada, a: Parada, alto: number, pasos: number): Parada[] {
  return Array.from({ length: pasos + 1 }, (_, i) => {
    if (i === pasos) return { ...a };
    const t = suave(i / pasos), lleva = (p: number, q: number) => p + (q - p) * t;
    return { x: lleva(de.x, a.x), y: lleva(de.y, a.y) - alto * 4 * t * (1 - t), e: lleva(de.e, a.e) };
  });
}

/** Un número que se cuenta solo: rápido al principio y frena al llegar. `t` va de 0 a 1. */
export const subiendo = (de: number, a: number, t: number) => Math.round(de + (a - de) * (1 - (1 - Math.min(1, t)) ** 3));

export type Forma = 'papel' | 'naipe' | 'chispa' | 'humo' | 'aro' | 'corazon' | 'luna' | 'hoja' | 'sol';
/** Un pedacito de algo que salió volando. Lo que mide tiempo va en segundos y lo demás en pixeles. */
export interface Grano {
  x: number; y: number; vx: number; vy: number;
  /** Cuánto lo jala el suelo y cuánto lo frena el aire. */
  g: number; roce: number;
  giro: number; vgiro: number;
  /** Los papelitos también dan vueltas de canto. */
  vuelta: number; vvuelta: number;
  tam: number; crece: number; color: string; forma: Forma;
  /** Con edad negativa todavía no sale. */
  edad: number; dura: number;
}

/** Lo mueve un instante. Dice si sigue vivo. */
export function moverGrano(p: Grano, dt: number): boolean {
  p.edad += dt;
  if (p.edad <= 0) return true;
  const freno = Math.exp(-p.roce * dt);
  p.vy += p.g * dt; p.vx *= freno; p.vy *= freno;
  p.x += p.vx * dt; p.y += p.vy * dt;
  p.giro += p.vgiro * dt; p.vuelta += p.vvuelta * dt;
  return p.edad < p.dura;
}
