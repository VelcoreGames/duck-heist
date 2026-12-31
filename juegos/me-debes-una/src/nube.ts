// Habla con Supabase: sesión de invitado y funciones mdu_*.
interface Config { supabaseUrl: string; anonKey: string; }
interface Sesion { userId: string; accessToken: string; refreshToken: string; expira: number; }
interface RespuestaSesion { access_token?: string; refresh_token?: string; expires_in?: number; user?: { id?: string }; error_code?: string; code?: string | number; }

const CLAVE = 'mdu_sesion_v1';
const ESPERA = 12000;

export class ErrorNube extends Error {
  codigo: string;
  constructor(codigo: string) { super(codigo); this.name = 'ErrorNube'; this.codigo = codigo; }
}
export const codigoDe = (e: unknown) => (e instanceof ErrorNube ? e.codigo : 'servidor');

let config: Promise<Config> | null = null;
function leerConfig(): Promise<Config> {
  config ??= (async () => {
    const r = await pedir('/velcore-cloud.json', { cache: 'no-cache' });
    const c = (await r.json()) as Partial<Config>;
    if (!r.ok || !c.supabaseUrl || !c.anonKey) throw new ErrorNube('sin_base');
    return { supabaseUrl: c.supabaseUrl.trim().replace(/\/+$/, ''), anonKey: c.anonKey.trim() };
  })().catch(e => { config = null; throw e; });
  return config;
}

async function pedir(url: string, init: RequestInit): Promise<Response> {
  try { return await fetch(url, { ...init, signal: AbortSignal.timeout(ESPERA) }); }
  catch { throw new ErrorNube('sin_internet'); }
}

function leerSesion(): Sesion | null {
  try {
    const s = JSON.parse(localStorage.getItem(CLAVE) ?? 'null') as Sesion | null;
    return s?.accessToken && s.refreshToken ? s : null;
  } catch { return null; }
}
let enMemoria: Sesion | null = null;
function guardarSesion(s: Sesion | null) {
  enMemoria = s;
  try { if (s) localStorage.setItem(CLAVE, JSON.stringify(s)); else localStorage.removeItem(CLAVE); } catch { /* modo privado: se queda en memoria */ }
}
export const haySesion = () => !!(leerSesion() ?? enMemoria);
export const quienSoy = () => (leerSesion() ?? enMemoria)?.userId ?? '';

async function pedirSesion(ruta: string, cuerpo: object): Promise<{ s: Sesion | null; codigo: string; estado: number }> {
  const c = await leerConfig();
  const r = await pedir(`${c.supabaseUrl}/auth/v1/${ruta}`, {
    method: 'POST', headers: { apikey: c.anonKey, 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo),
  });
  const b = (await r.json().catch(() => ({}))) as RespuestaSesion;
  if (!r.ok || !b.access_token || !b.refresh_token || !b.user?.id) return { s: null, codigo: String(b.error_code ?? b.code ?? ''), estado: r.status };
  const s = { userId: b.user.id, accessToken: b.access_token, refreshToken: b.refresh_token, expira: Date.now() + (b.expires_in ?? 3600) * 1000 };
  guardarSesion(s);
  return { s, codigo: '', estado: r.status };
}

// Dos pestañas no deben renovar a la vez: el permiso de renovación se usa una sola vez.
const conCandado = <R,>(f: () => Promise<R>): Promise<R> =>
  navigator.locks ? (navigator.locks.request('mdu_sesion', f) as Promise<R>) : f();

let enCurso: Promise<Sesion> | null = null;
/** Sesión vigente. Si no hay, entra como invitado (salvo que `crear` sea false). */
export function asegurarSesion({ crear = true, renovar = false } = {}): Promise<Sesion> {
  const viejo = (leerSesion() ?? enMemoria)?.accessToken;
  const sirve = (s: Sesion) => s.expira - 60000 > Date.now() && !(renovar && s.accessToken === viejo);
  const s = leerSesion() ?? enMemoria;
  if (s && sirve(s)) return Promise.resolve(s);
  enCurso ??= conCandado(async () => {
    const actual = leerSesion() ?? enMemoria;
    if (actual && sirve(actual)) return actual;
    if (actual) {
      const r = await pedirSesion('token?grant_type=refresh_token', { refresh_token: actual.refreshToken });
      if (r.s) return r.s;
      if (r.estado >= 500 || r.estado === 429) throw new ErrorNube('servidor');
      guardarSesion(null);
    }
    if (!crear) throw new ErrorNube('sin_sesion');
    const r = await pedirSesion('signup', { data: {} });
    if (r.s) return r.s;
    if (r.codigo === 'anonymous_provider_disabled' || r.codigo === 'signup_disabled') throw new ErrorNube('invitados_apagados');
    throw new ErrorNube(r.estado === 429 ? 'demasiados_invitados' : 'servidor');
  }).finally(() => { enCurso = null; });
  return enCurso;
}

/** Llama una función del juego. Si el servidor dice que no, lanza ErrorNube con el código. */
export async function llamar<R>(funcion: string, args: Record<string, unknown> = {}, opciones: { crear?: boolean } = {}): Promise<R> {
  const c = await leerConfig();
  let s = await asegurarSesion(opciones);
  for (let intento = 0; ; intento++) {
    const r = await pedir(`${c.supabaseUrl}/rest/v1/rpc/mdu_${funcion}`, {
      method: 'POST',
      headers: { apikey: c.anonKey, Authorization: `Bearer ${s.accessToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
    });
    if (r.status === 401 && intento === 0) { s = await asegurarSesion({ ...opciones, renovar: true }); continue; }
    if (r.status === 404) throw new ErrorNube('sin_base');
    const b = (await r.json().catch(() => null)) as ({ ok?: boolean; code?: string } & R) | null;
    if (!r.ok || !b) throw new ErrorNube('servidor');
    if (!b.ok) throw new ErrorNube(b.code ?? 'servidor');
    return b;
  }
}
