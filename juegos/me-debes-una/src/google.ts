import { renovarAvisos, soltarAvisos } from './avisos';
import { codigoDe, conCandado, ErrorNube, guardarSesion, haySesion, leerConfig, leerSesion, llamar, llamarCon, miCorreo, pedir, pedirSesion, type Sesion } from './nube';
import { mensajeError } from './textos';

/**
 * Entrar con Google. Supabase lleva a la página de Google y regresa aquí con un código de un solo uso,
 * que solo sirve con la contraseña al azar que se quedó en este celular (PKCE).
 * Quien ya jugaba como invitado se lleva sus salas a la cuenta.
 */
const IDA = 'mdu_google_ida';        // lo que hace falta para terminar al volver
const INVITADO = 'mdu_invitado_v1';  // la sesión de invitado cuyas salas faltan de pasar a la cuenta
const BASE = import.meta.env.BASE_URL;

const leer = <R,>(k: string): R | null => { try { return JSON.parse(localStorage.getItem(k) ?? 'null') as R | null; } catch { return null; } };
const quitar = (k: string) => { try { localStorage.removeItem(k); } catch { /* modo privado */ } };
const aTexto = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

/** Google no deja entrar desde el navegador que traen adentro Facebook, Instagram o TikTok. */
export const navegadorDeOtraApp = /FBAN|FBAV|Instagram|musical_ly|BytedanceWebview|Line\/|; wv\)/.test(navigator.userAgent);

let prendido: Promise<boolean> | null = null;
/** ¿Está prendido Google en Supabase? Mientras no, el botón no sale. */
export function hayGoogle(): Promise<boolean> {
  prendido ??= (async () => {
    const c = await leerConfig(), r = await pedir(`${c.supabaseUrl}/auth/v1/settings`, { headers: { apikey: c.anonKey } });
    if (!r.ok) throw new ErrorNube('servidor');
    return !!((await r.json()) as { external?: { google?: boolean } }).external?.google;
  })().catch(() => { prendido = null; return false; });
  return prendido;
}

/** Sale hacia Google. `sala` es el código al que iba, para seguir ahí al volver. */
export async function irAGoogle(sala: string) {
  if (location.hostname.startsWith('www.')) {
    // Google solo regresa a la dirección sin www, y ahí no se ve lo guardado aquí: las salas viajan con un pase.
    const pase = haySesion() ? await llamar<{ pase: string }>('pase_crear', {}, { crear: false }).then(r => r.pase, e => { if (codigoDe(e) !== 'no_estas') throw e; return ''; }) : '';
    return location.assign(`${location.protocol}//${location.host.slice(4)}${BASE}#google=${pase}.${sala}`);
  }
  const c = await leerConfig(), verificador = aTexto(crypto.getRandomValues(new Uint8Array(48)));
  const reto = aTexto(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verificador))));
  try { localStorage.setItem(IDA, JSON.stringify({ verificador, sala })); } catch { throw new ErrorNube('google_fallo'); }
  location.assign(`${c.supabaseUrl}/auth/v1/authorize?${new URLSearchParams({
    provider: 'google', redirect_to: location.origin + BASE, code_challenge: reto, code_challenge_method: 's256', prompt: 'select_account',
  })}`);
}

/** Pasa a la cuenta las salas que este celular tenía como invitado. Si falla, se queda apuntado y se intenta al abrir otra vez. */
async function mudarSalas() {
  let viejo = leer<Sesion>(INVITADO);
  if (!viejo) return;
  if (viejo.expira - 60000 < Date.now()) {
    const r = await pedirSesion('token?grant_type=refresh_token', { refresh_token: viejo.refreshToken });
    if (!r.s && (r.estado >= 500 || r.estado === 429)) throw new ErrorNube('servidor');
    if (!r.s) return quitar(INVITADO);
    viejo = r.s;
    localStorage.setItem(INVITADO, JSON.stringify(viejo));
  }
  try {
    const { pase } = await llamarCon<{ pase: string }>(viejo, 'pase_crear');
    await llamar('pase_usar', { p_pase: pase }, { crear: false });
  } catch (e) { if (codigoDe(e) !== 'no_estas') throw e; } // no tenía salas
  quitar(INVITADO);
  await renovarAvisos();
}

async function terminar(codigo: string, verificador: string) {
  await conCandado(async () => {
    const { s } = await pedirSesion('token?grant_type=pkce', { auth_code: codigo, code_verifier: verificador });
    if (!s) throw new ErrorNube('google_fallo');
    const antes = leerSesion();
    if (antes && !antes.correo && antes.userId !== s.userId) localStorage.setItem(INVITADO, JSON.stringify(antes));
    guardarSesion(s);
  });
  await mudarSalas().catch(() => { throw new ErrorNube('faltan_salas'); });
}

/** ¿Esta página se abrió porque alguien viene de regreso? Para no enseñar la entrada un instante. */
export const vieneDeGoogle = () => /[?&#](code|error|google)=/.test(location.search + location.hash);
export interface Vuelta { sala: string; mensaje: string; }
/** Al abrir la página. Si viene de Google, limpia la dirección y termina de entrar; si no, devuelve null. */
export function volverDeGoogle(): Promise<Vuelta> | null {
  const q = new URLSearchParams(location.search), h = new URLSearchParams(location.hash.slice(1));
  const codigo = q.get('code'), error = q.get('error') ?? h.get('error'), desdeWww = /^([A-Z2-9]{0,8})\.([A-Z0-9]{0,5})$/.exec(h.get('google') ?? '');
  if (!codigo && !error && !desdeWww) {
    if (miCorreo()) void mudarSalas().catch(() => {}); // por si la vez pasada faltó
    return null;
  }
  history.replaceState(null, '', BASE);
  const ida = leer<{ verificador: string; sala: string }>(IDA), sala = desdeWww?.[2] ?? ida?.sala ?? '';
  quitar(IDA);
  return (async () => {
    if (desdeWww) {
      if (desdeWww[1]) await llamar('pase_usar', { p_pase: desdeWww[1] });
      await irAGoogle(sala);
      return new Promise<Vuelta>(() => {}); // la página ya va de salida
    }
    if (error) throw new ErrorNube(error === 'access_denied' ? 'google_cancelado' : 'google_fallo');
    if (ida) await terminar(codigo!, ida.verificador); // sin eso no se pidió desde aquí: se ignora
    return { sala, mensaje: '' };
  })().catch(e => ({ sala, mensaje: mensajeError(codigoDe(e)) }));
}

/** Sale de la cuenta en este celular. Las salas se quedan en la cuenta. */
export async function salirDeGoogle() {
  await mudarSalas();
  await soltarAvisos();
  const c = await leerConfig(), s = leerSesion();
  if (s) await pedir(`${c.supabaseUrl}/auth/v1/logout?scope=local`, { method: 'POST', headers: { apikey: c.anonKey, Authorization: `Bearer ${s.accessToken}` } });
  guardarSesion(null);
}
