// Guardar una partida con un nombre y una clave, para seguirla en otro aparato sin tener cuenta.
import type { MapaGuardado, Panadero } from '../motor/tipos.ts';
import { leeMapa, metePartida, panaderos } from './caja.ts';
import { nube } from './cuenta.ts';
import { desempaca, empaca, esMapa, revisaPanadero } from './junta.ts';

const DICE: Record<string, string> = {
  nombre: 'El nombre lleva de 3 a 24 letras o números', clave_corta: 'La clave lleva al menos 4 letras o números', clave: 'Ese nombre ya existe y la clave no es esa', no_hay: 'No hay ninguna partida con ese nombre', espera: 'Demasiados intentos. Espera unos minutos',
  grande: 'Esta partida es muy grande para guardarla por nombre. Usa tu cuenta', datos: 'La partida no se pudo leer',
};
const LLAVE = 'mg_nombres'; interface Apunte { nombre: string; revision: number; cuando: number }
const lee = (): Record<string, Apunte> => { try { return JSON.parse(localStorage.getItem(LLAVE) ?? '{}') as Record<string, Apunte>; } catch { return {}; } };
const apunta = (id: string, a: Apunte) => { try { localStorage.setItem(LLAVE, JSON.stringify({ ...lee(), [id]: a })); } catch { /* opcional */ } };
/** Con qué nombre se guardó este mapa la última vez. */
export const nombreDe = (id: string): Apunte | null => lee()[id] ?? null;

interface Respuesta { ok: boolean; code?: string; revision?: number; en?: string; datos?: { panadero: unknown; mapa: string } }
async function llama(f: string, a: object): Promise<Respuesta | string> {
  const N = await nube(); if (!N) return 'No hay internet';
  try { return await N.pide(`/rest/v1/rpc/${f}`, a) as Respuesta; } catch (e) { return (e as { codigo?: string }).codigo === 'sin_internet' ? 'No hay internet. Intenta otra vez' : 'No se pudo. Intenta otra vez en un rato'; }
}
/** Sube un mapa con su panadero. `choque` quiere decir que en la nube hay una versión que este aparato no ha visto. */
export async function subePorNombre(id: string, panadero: string, nombre: string, clave: string, encima = false): Promise<{ bien: true } | { mal: string } | { choque: number }> {
  const g = leeMapa(id), p = panaderos().find(q => q.id === panadero) ?? panaderos()[0]; if (!g || !p) return { mal: 'Falta el mapa o el panadero' }; const ya = nombreDe(id), mismo = ya && ya.nombre.toLowerCase() === nombre.trim().toLowerCase();
  const r = await llama('mg_sube', { p_nombre: nombre, p_clave: clave, p_datos: { v: 1, panadero: p, mapa: await empaca(g) }, p_revision: encima ? null : mismo ? ya.revision : 0 }); if (typeof r === 'string') return { mal: r };
  if (r.ok) { apunta(id, { nombre: nombre.trim(), revision: r.revision ?? 1, cuando: Date.now() }); return { bien: true }; } return r.code === 'choque' ? { choque: Date.parse(r.en ?? '') || 0 } : { mal: DICE[r.code ?? ''] ?? 'No se pudo guardar' };
}
/** Trae una partida a este aparato. */
export async function bajaPorNombre(nombre: string, clave: string): Promise<{ mapa: MapaGuardado; panadero: Panadero } | { mal: string }> {
  const r = await llama('mg_baja', { p_nombre: nombre, p_clave: clave }); if (typeof r === 'string') return { mal: r }; if (!r.ok || !r.datos) return { mal: r.code === 'clave' ? 'La clave no es esa' : DICE[r.code ?? ''] ?? 'No se pudo traer' };
  const p = revisaPanadero(r.datos.panadero), g = await desempaca<unknown>(r.datos.mapa).catch(() => null); if (!p || !esMapa(g)) return { mal: DICE.datos }; metePartida(p, g); apunta(g.id, { nombre: nombre.trim(), revision: r.revision ?? 1, cuando: Date.now() }); return { mapa: g, panadero: p };
}
