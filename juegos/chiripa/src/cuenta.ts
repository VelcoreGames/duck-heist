// La cuenta de Velcore Games: la misma para la página y todos los juegos. El código compartido está en /cuenta.js (sitio/codigo/cuenta-velcore.js).
import { useSyncExternalStore } from 'react';
import { aplicaGustos } from './gustos';
import { aparato, guardaOtros, loMio, marcasDe, type Lleva } from './marcas';
import { T } from './textosApp';

interface Sesion { userId: string; email: string; username?: string; }
interface Nube {
  llamar(funcion: string, args?: object): Promise<unknown>;
  pide(ruta: string, cuerpo: object, permiso?: string): Promise<unknown>;
  LOGO: string; sesion(): Sesion | null; google(): Promise<boolean>; entrar(volver?: string): void; salir(): Promise<void>; toca(lugar: string, dias?: number): Promise<boolean>; ahoraNo(lugar: string): void;
  invita(lugar: string, o?: { titulo?: string; texto?: string; suelta?: boolean }): Promise<boolean>;
  cargar(juego: string): Promise<{ datos: Doc | null; revision: number } | null>;
  guardar(juego: string, datos: Doc, revision?: number): Promise<{ revision: number } | { choque: { datos: Doc | null; revision: number } }>;
}
/** Lo que se guarda en la cuenta: cada aparato escribe solo lo suyo y así nadie pisa a nadie. */
interface Doc { v: 1; aparatos: Record<string, Lleva & { c: number }>; }
declare const VelcoreCuenta: Nube;
const JUEGO = 'chiripa', MAX = 40;

let trae: Promise<Nube | null> | null = null;
/** Se baja aparte y sin estorbar: sin internet, los juegos abren igual. */
export const nube = (): Promise<Nube | null> => trae ??= new Promise(si => {
  const s = document.createElement('script'); s.src = '/cuenta.js'; s.async = true;
  s.onload = () => { try { si(VelcoreCuenta); } catch { trae = null; si(null); } };
  s.onerror = () => { s.remove(); trae = null; si(null); };
  document.head.append(s);
});

/** Quién está dentro. Se lee del navegador, sin esperar a nada. */
function leeSesion(): Sesion | null { try { const s = JSON.parse(localStorage.getItem('vg_account_session_v2') ?? 'null') as (Sesion & { accessToken?: string; refreshToken?: string }) | null; return s?.accessToken && s.refreshToken && s.userId ? s : null; } catch { return null; } }
/** Lo que se enseña de la cuenta. `vez` sube cuando cambian las marcas. */
export interface Estado { quien: string; nombre: string; correo: string; va: 'quieta' | 'guardando' | 'lista' | 'sin_red'; cuando: number; vez: number; }
const de = (s: Sesion | null) => ({ quien: s?.userId ?? '', nombre: s ? s.username || s.email.split('@')[0] : '', correo: s?.email ?? '' });
let estado: Estado = { ...de(leeSesion()), va: 'quieta', cuando: 0, vez: 0 };
const oyen = new Set<() => void>(), pon = (e: Partial<Estado>) => { estado = { ...estado, ...e }; oyen.forEach(f => f()); };
export const useCuenta = () => useSyncExternalStore(f => { oyen.add(f); return () => { oyen.delete(f); }; }, () => estado);

let va: Promise<void> | null = null, otraVez = false;
/** Junta lo de aquí con lo de la cuenta. Si se pide mientras va una, al acabar va otra. */
export function sincroniza(): Promise<void> {
  if (va) { otraVez = true; return va; }
  return va = hazlo().finally(() => { va = null; if (otraVez) { otraVez = false; void sincroniza(); } });
}
async function hazlo() {
  const s0 = leeSesion(); if (s0?.userId !== (estado.quien || undefined)) pon(de(s0));
  if (!s0) return;
  if (marcasDe(s0.userId)) { aplicaGustos(); pon({ vez: estado.vez + 1 }); }
  pon({ va: 'guardando' });
  const C = await nube(); if (!C) return pon({ va: 'sin_red' });
  try {
    let n = await C.cargar(JUEGO);
    for (let k = 0; k < 4; k++) {
      // Mientras contestaba pudo salir de la cuenta o entrar otra persona.
      if (C.sesion()?.userId !== s0.userId) return pon({ ...de(C.sesion()), va: 'quieta' });
      const yo = aparato(), todos = n?.datos?.aparatos ?? {}, mio = loMio();
      if (guardaOtros(Object.entries(todos).filter(([a]) => a !== yo).map(([, { m, h, r, l, g }]) => ({ m: m ?? {}, h: h ?? [], r, l, g })))) { aplicaGustos(); pon({ vez: estado.vez + 1 }); }
      const ya = todos[yo];
      if ((ya && iguales({ ...ya, c: undefined }, mio)) || (!ya && !mio.h.length && !Object.keys(mio.m).length && !mio.r && !mio.g)) break;
      const datos: Doc = { v: 1, aparatos: Object.fromEntries([[yo, { ...mio, c: Date.now() }] as const, ...Object.entries(todos).filter(([a]) => a !== yo).sort((a, b) => b[1].c - a[1].c)].slice(0, MAX)) };
      const r = await C.guardar(JUEGO, datos, n?.revision ?? 0);
      if (!('choque' in r)) break;
      if (k === 3) throw new Error('choque');
      n = r.choque;
    }
    pon({ va: 'lista', cuando: Date.now() });
  } catch { pon({ ...de(leeSesion()), va: leeSesion() ? 'sin_red' : 'quieta' }); }
}
/** La base puede devolver las llaves en otro orden. */
const orden = (x: unknown): unknown => (Array.isArray(x) ? x.map(orden) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => [k, orden(v)])) : x);
const iguales = (a: unknown, b: unknown) => JSON.stringify(orden(a)) === JSON.stringify(orden(b));

export const hayGoogle = async () => !!await (await nube())?.google();
export async function entrar() { const C = await nube(); if (!C) return false; C.entrar(); return true; }
export async function salir() { await (await nube())?.salir(); pon({ ...de(leeSesion()), va: 'quieta', cuando: 0 }); }
/** La ventana de "Entrar con Google / Ahora no", como en los demás juegos. Solo al llegar al menú: a media partida no se estorba. */
export async function invita() { await (await nube())?.invita(JUEGO, { titulo: T.guarda, texto: T.guardaSub, suelta: true }); }
/** Al abrir, y cada vez que regresa el internet o la persona. */
export function escucharCuenta() {
  void sincroniza();
  window.addEventListener('online', () => void sincroniza());
  document.addEventListener('visibilitychange', () => { if (!document.hidden) void sincroniza(); });
}
