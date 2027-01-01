// Junta lo de dos aparatos sin perder nada. Panaderos y mapas van por separado: de cada uno gana el más nuevo, y si un
// mapa avanzó en los dos lados, el que pierde se queda como copia.
import { COSAS, UTILES, type Cosa } from '../motor/datos.ts';
import type { MapaGuardado, Panadero } from '../motor/tipos.ts';

export interface Borrado { borrado: number }
export type Guardado<X> = Record<string, X | Borrado>;
/** Un mapa como viaja a la cuenta: comprimido, con lo necesario para compararlo sin abrirlo. */
export interface Bulto { cuando: number; nombre: string; z: string }
export interface Ajeno { codigo: string; nombre: string; de: string; cuando: number }
export interface Doc { v: 1; panaderos: Guardado<Panadero>; mapas: Guardado<Bulto>; ajenos?: Record<string, Ajeno | Borrado> }
export const borrado = (x: unknown): x is Borrado => !!x && typeof (x as Borrado).borrado === 'number';
const hora = (x: { cuando: number } | Borrado | undefined) => x ? (borrado(x) ? x.borrado : x.cuando) : 0;

/** De cada uno, el más nuevo. Un borrado solo gana si es más nuevo que lo último que se guardó. */
export function junta<X extends { cuando: number }>(a: Guardado<X>, b: Guardado<X>): Guardado<X> {
  const r: Guardado<X> = { ...a }; for (const [k, x] of Object.entries(b)) if (hora(x) > hora(r[k])) r[k] = x; return r;
}
/** Lo borrado se olvida a los 90 días. */
export const limpia = <X>(g: Guardado<X>, ahora: number): Guardado<X> => Object.fromEntries(Object.entries(g).filter(([, x]) => !borrado(x) || ahora - x.borrado < 90 * 864e5));

const B = 32768;
const a64 = (b: Uint8Array) => { let s = ''; for (let i = 0; i < b.length; i += B) s += String.fromCharCode(...b.subarray(i, i + B)); return btoa(s); };
const de64 = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const pasa = async (b: Uint8Array, t: { readable: ReadableStream; writable: WritableStream }) => new Uint8Array(await new Response(new Blob([b as BlobPart]).stream().pipeThrough(t as unknown as ReadableWritablePair<Uint8Array, Uint8Array>)).arrayBuffer());
/** `g` comprimido, `j` tal cual: los navegadores viejos no saben comprimir. */
export async function empaca(x: unknown): Promise<string> { const t = JSON.stringify(x); return typeof CompressionStream === 'undefined' ? `j${t}` : `g${a64(await pasa(new TextEncoder().encode(t), new CompressionStream('gzip')))}`; }
export async function desempaca<X>(z: string): Promise<X> { return JSON.parse(z[0] === 'j' ? z.slice(1) : new TextDecoder().decode(await pasa(de64(z.slice(1)), new DecompressionStream('gzip')))) as X; }

const num = (n: unknown, a: number, b: number, si = a) => typeof n === 'number' && Number.isFinite(n) ? Math.max(a, Math.min(b, n)) : si;
export const limpiaNombre = (t: unknown, largo = 14) => String(t ?? '').replace(/[^\p{L}\p{N} .'_-]/gu, '').replace(/\s+/g, ' ').trimStart().slice(0, largo);
/** Un panadero que llegó de fuera (otro aparato, un amigo): se queda solo lo que tiene sentido. */
export function revisaPanadero(x: unknown): Panadero | null {
  const p = x as Partial<Panadero> | null; if (!p || typeof p !== 'object' || typeof p.id !== 'string' || !/^[\w-]{4,40}$/.test(p.id)) return null;
  const a = (p.aspecto ?? {}) as unknown as Record<string, unknown>, n = (p.niv ?? {}) as unknown as Record<string, unknown>, e = (p.efectos ?? {}) as Record<string, unknown>, b = (p.bolsa ?? {}) as Record<string, unknown>;
  return { id: p.id, nombre: limpiaNombre(p.nombre).trim() || 'Panadero', aspecto: { piel: Math.floor(num(a.piel, 0, 3)), pelo: Math.floor(num(a.pelo, 0, 4)), ropa: Math.floor(num(a.ropa, 0, 5)) }, vida: num(p.vida, 1, 100, 100), hambre: num(p.hambre, 0, 100, 100),
    bolsa: Object.fromEntries(COSAS.map(c => [c, Math.floor(num(b[c], 0, 99999))] as [Cosa, number]).filter(([, q]) => q > 0)), niv: Object.fromEntries(UTILES.map(u => [u, Math.floor(num(n[u], 0, 3))])) as unknown as Panadero['niv'],
    efectos: Object.fromEntries((['veloz', 'fuerte', 'abrigado'] as const).map(k => [k, num(e[k], 0, 120)] as const).filter(([, t]) => t > 0)), creado: num(p.creado, 0, 1e14), cuando: num(p.cuando, 0, 1e14), ...(p.gano && { gano: true }) };
}
export const esMapa = (g: unknown): g is MapaGuardado => { const m = g as MapaGuardado | null; return !!m && m.v === 1 && typeof m.id === 'string' && typeof m.semilla === 'number' && typeof m.t === 'number' && typeof m.cuando === 'number' && !!m.islas && typeof m.islas === 'object'; };
