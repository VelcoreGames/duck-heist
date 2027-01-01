// Habla con Supabase: sesión (de invitado o de Google) y funciones mdu_*.
import { lugar } from './lugar';
interface Config { supabaseUrl: string; anonKey: string; }
/** `correo` solo lo tiene quien entró a su cuenta. */
export interface Sesion { userId: string; accessToken: string; refreshToken: string; expira: number; correo?: string; }
interface RespuestaSesion { access_token?: string; refresh_token?: string; expires_in?: number; user?: { id?: string; email?: string; is_anonymous?: boolean }; error_code?: string; code?: string | number; }

const CLAVE = 'mdu_sesion_v1';            // la sesión de invitado de este celular
const CUENTA = 'vg_account_session_v2';   // la cuenta de Velcore Games, la misma de la página y de los demás juegos (sitio/codigo/cuenta-velcore.js)
const ESPERA = 12000;

export class ErrorNube extends Error {
  codigo: string;
  constructor(codigo: string) { super(codigo); this.name = 'ErrorNube'; this.codigo = codigo; }
}
export const codigoDe = (e: unknown) => (e instanceof ErrorNube ? e.codigo : 'servidor');

let config: Promise<Config> | null = null;
export function leerConfig(): Promise<Config> {
  config ??= (async () => {
    const r = await pedir('/velcore-cloud.json', { cache: 'no-cache' });
    const c = (await r.json()) as Partial<Config>;
    if (!r.ok || !c.supabaseUrl || !c.anonKey) throw new ErrorNube('sin_base');
    return { supabaseUrl: c.supabaseUrl.trim().replace(/\/+$/, ''), anonKey: c.anonKey.trim() };
  })().catch(e => { config = null; throw e; });
  return config;
}

export async function pedir(url: string, init: RequestInit): Promise<Response> {
  try { return await fetch(url, { ...init, signal: AbortSignal.timeout(ESPERA) }); }
  catch { throw new ErrorNube('sin_internet'); }
}

interface DeVelcore { userId: string; email?: string; username?: string; accessToken: string; refreshToken: string; expiresAt: number; }
const leerJson = <R extends { accessToken: string; refreshToken: string },>(k: string): R | null => {
  try { const s = JSON.parse(localStorage.getItem(k) ?? 'null') as R | null; return s?.accessToken && s.refreshToken ? s : null; } catch { return null; }
};
const cuenta = (): Sesion | null => { const s = leerJson<DeVelcore>(CUENTA); return s?.userId ? { userId: s.userId, accessToken: s.accessToken, refreshToken: s.refreshToken, expira: s.expiresAt, correo: s.email || s.username || 'tu cuenta' } : null; };
/** La de invitado, aunque ya haya cuenta: sus salas faltan de pasarse. */
export const invitado = () => leerJson<Sesion>(CLAVE);
export const guardarInvitado = (s: Sesion | null) => { try { if (s) localStorage.setItem(CLAVE, JSON.stringify(s)); else localStorage.removeItem(CLAVE); } catch { /* modo privado */ } };
/** Con cuenta, manda la cuenta. En la computadora no se juega y solo cuenta la de invitado: es la que se lleva el QR (pantallas/Computadora.tsx), y las salas de la cuenta no salen de ella. */
const guardada = () => (lugar === 'pc' ? invitado() : cuenta() ?? invitado());
// Si en otra pestaña entran, salen o cambian de cuenta, las salas de aquí ya no son las mismas.
window.addEventListener('storage', e => {
  if (e.key !== CUENTA) return;
  const quien = (t: string | null) => { try { return (JSON.parse(t ?? 'null') as DeVelcore | null)?.userId ?? ''; } catch { return ''; } };
  if (quien(e.oldValue) !== quien(e.newValue)) location.reload();
});
let enMemoria: Sesion | null = null;
export const leerSesion = () => guardada() ?? enMemoria;
export function guardarSesion(s: Sesion | null) {
  enMemoria = s;
  const de = leerJson<DeVelcore>(CUENTA);
  if (lugar === 'pc' || (!s?.correo && !(de && !s))) return guardarInvitado(s);
  try {
    if (!s) localStorage.removeItem(CUENTA);
    else localStorage.setItem(CUENTA, JSON.stringify({ userId: s.userId, email: s.correo, username: de?.userId === s.userId ? de.username ?? '' : '', accessToken: s.accessToken, refreshToken: s.refreshToken, expiresAt: s.expira } satisfies DeVelcore));
  } catch { /* modo privado: se queda en memoria */ }
}
export const haySesion = () => !!leerSesion();
export const quienSoy = () => leerSesion()?.userId ?? '';
export const miCorreo = () => leerSesion()?.correo ?? '';

/** Pide una sesión, sin guardarla. */
export async function pedirSesion(ruta: string, cuerpo: object): Promise<{ s: Sesion | null; codigo: string; estado: number }> {
  const c = await leerConfig();
  const r = await pedir(`${c.supabaseUrl}/auth/v1/${ruta}`, {
    method: 'POST', headers: { apikey: c.anonKey, 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo),
  });
  const b = (await r.json().catch(() => ({}))) as RespuestaSesion;
  if (!r.ok || !b.access_token || !b.refresh_token || !b.user?.id) return { s: null, codigo: String(b.error_code ?? b.code ?? ''), estado: r.status };
  const s: Sesion = { userId: b.user.id, accessToken: b.access_token, refreshToken: b.refresh_token, expira: Date.now() + (b.expires_in ?? 3600) * 1000 };
  if (b.user.email && !b.user.is_anonymous) s.correo = b.user.email;
  return { s, codigo: '', estado: r.status };
}

// Dos pestañas no deben renovar a la vez: el permiso de renovación se usa una sola vez.
export const conCandado = <R,>(f: () => Promise<R>): Promise<R> =>
  navigator.locks ? (navigator.locks.request('vg_sesion', f) as Promise<R>) : f();

let enCurso: Promise<Sesion> | null = null;
/** Sesión vigente. Si no hay, entra como invitado (salvo que `crear` sea false). */
export function asegurarSesion({ crear = true, renovar = false } = {}): Promise<Sesion> {
  const viejo = leerSesion()?.accessToken;
  const sirve = (s: Sesion) => s.expira - 60000 > Date.now() && !(renovar && s.accessToken === viejo);
  const s = leerSesion();
  if (s && sirve(s)) return Promise.resolve(s);
  enCurso ??= conCandado(async () => {
    const actual = leerSesion();
    if (actual && sirve(actual)) return actual;
    if (actual) {
      const r = await pedirSesion('token?grant_type=refresh_token', { refresh_token: actual.refreshToken });
      if (r.s) { guardarSesion(r.s); return r.s; }
      if (r.estado >= 500 || r.estado === 429) throw new ErrorNube('servidor');
      guardarSesion(null);
    }
    if (!crear) throw new ErrorNube('sin_sesion');
    const r = await pedirSesion('signup', { data: {} });
    if (r.s) { guardarSesion(r.s); return r.s; }
    if (r.codigo === 'anonymous_provider_disabled' || r.codigo === 'signup_disabled') throw new ErrorNube('invitados_apagados');
    throw new ErrorNube(r.estado === 429 ? 'demasiados_invitados' : 'servidor');
  }).finally(() => { enCurso = null; });
  return enCurso;
}

async function llamada(s: Sesion, funcion: string, args: Record<string, unknown>): Promise<Response> {
  const c = await leerConfig();
  return pedir(`${c.supabaseUrl}/rest/v1/rpc/mdu_${funcion}`, {
    method: 'POST',
    headers: { apikey: c.anonKey, Authorization: `Bearer ${s.accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
  });
}
async function abrirRespuesta<R>(r: Response): Promise<R> {
  if (r.status === 404) throw new ErrorNube('sin_base');
  const b = (await r.json().catch(() => null)) as ({ ok?: boolean; code?: string } & R) | null;
  if (!r.ok || !b) throw new ErrorNube('servidor');
  if (!b.ok) throw new ErrorNube(b.code ?? 'servidor');
  return b;
}
/** Llama una función del juego. Si el servidor dice que no, lanza ErrorNube con el código. */
export async function llamar<R>(funcion: string, args: Record<string, unknown> = {}, opciones: { crear?: boolean } = {}): Promise<R> {
  let r = await llamada(await asegurarSesion(opciones), funcion, args);
  if (r.status === 401) r = await llamada(await asegurarSesion({ ...opciones, renovar: true }), funcion, args);
  return abrirRespuesta<R>(r);
}
/** Lo mismo, con una sesión que no es la de ahora. */
export const llamarCon = async <R,>(s: Sesion, funcion: string, args: Record<string, unknown> = {}) => abrirRespuesta<R>(await llamada(s, funcion, args));
