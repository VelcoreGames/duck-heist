// La tabla de mejores del Reto del día. Vive en la cuenta de Velcore Games y solo sale quien quiso participar.
import { nube } from './cuenta';
import { gustos } from './gustos';
import { claveDia, misRetos, van } from './reto';

export interface Fila { u: string; n: number; s: number; l: number; yo: boolean; }
export interface Tabla { van: number; gente: Fila[]; }
/** 'apagada': todavía no existe en la cuenta. 'nombre': falta que escoja su nombre de usuario. */
export type Falla = 'sin_red' | 'apagada' | 'nombre';
async function pide(f: string, a: object): Promise<Tabla | Falla> {
  const C = await nube(); if (!C) return 'sin_red';
  try { const r = await C.llamar(f, a) as { ok: boolean; code?: string } & Tabla; return r.ok ? r : r.code === 'profile_required' ? 'nombre' : 'sin_red'; }
  catch (e) { return (e as { codigo?: string }).codigo === 'PGRST202' ? 'apagada' : 'sin_red'; }
}
/** Trae la de hoy. Si participa y ya lleva algo, primero manda lo suyo. */
export function tablaDeHoy(): Promise<Tabla | Falla> { const dia = claveDia(), v = van(misRetos()[dia]); return gustos().tabla && v.hechos ? pide('ch_reto_poner', { p_dia: dia, p_hechos: v.hechos, p_seg: Math.min(86400, Math.max(v.hechos * 3, v.seg)) }) : pide('ch_reto_ver', { p_dia: dia }); }
export const salirDeTabla = () => pide('ch_reto_salir', {});
/** ¿Ya existe la tabla? Sin haber entrado, la cuenta contesta «sin permiso» si existe y «no la encuentro» si no: solo se invita a entrar cuando hay a qué. */
export async function hayTabla() {
  const C = await nube(); if (!C) return false;
  try { await C.pide('/rest/v1/rpc/ch_reto_ver', { p_dia: claveDia() }); return true; } catch (e) { return ['401', '403'].includes(String((e as { estado?: number }).estado)); }
}
