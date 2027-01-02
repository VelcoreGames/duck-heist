// Los guardias fuera de la sala: en los menús, la Colección y las escenas. Mismos dibujos, al tamaño que quepa, sin dejar de ser pixeles.
import { MOMENTO, casaDe, dibujoDe } from './quien';
import { pintaDibujo, QUIETO } from './figura';
import type { Dibujo } from './taller';

const otros = new WeakMap<Dibujo, Map<number, Dibujo>>();
/** El mismo dibujo a otro tamaño: se vuelve a trazar, no se estira. */
export function aEscala(d: Dibujo, e: number): Dibujo {
  const k = Math.round(e * 20) / 20; if (k === 1) return d; let m = otros.get(d); if (!m) otros.set(d, m = new Map()); let n = m.get(k);
  if (!n) m.set(k, n = { ...d, z: (d.z ?? 1) * k, capas: d.capas.map(c => [{ haz: c[0].haz, fin: c[0].fin }, ...c.slice(1)] as unknown as Dibujo['capas'][number]) }); return n;
}
export interface Foto { /** Segundos que lleva. */ t?: number; camina?: boolean; /** 1 mira a la derecha. */ mira?: number; estilo?: string; escala?: number; apunta?: number; /** Del 1 al 0 después de disparar. */ tiro?: number; /** Destello del golpe, del 0 al 1. */ golpe?: number; gris?: boolean; caido?: boolean; sinSombra?: boolean; silueta?: string; orilla?: string }
/** Un guardia con los pies en (x, y). Dice si existe. */
export function pintaChico(c: CanvasRenderingContext2D, id: string, x: number, y: number, o: Foto = {}): boolean {
  const [tipo, abre] = MOMENTO[id] ?? [id, id === 'gallo_sarten' ? 1 : 0], d = dibujoDe(tipo, o.estilo ?? casaDe(tipo)); if (!d) return false; const t = o.t ?? 0;
  pintaDibujo(c, aEscala(d, o.escala ?? 1), x, y, { ...QUIETO, t, anda: o.camina ? 1 : 0, fase: o.camina ? t * 10.5 : 0, lejos: o.camina ? t * 34 : 0, apunta: o.apunta ?? 0, tiro: o.tiro ?? 0, abre, caido: o.caido ? 1 : 0 }, { voltea: (o.mira ?? 1) > 0, golpe: o.golpe, gris: o.gris, sinSombra: o.sinSombra, silueta: o.silueta, orilla: o.orilla });
  return true;
}
