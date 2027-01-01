import { renovarAvisos, soltarAvisos } from './avisos';
import { BASE } from './casa';
import { codigoDe, ErrorNube, guardarInvitado, guardarSesion, haySesion, invitado, leerConfig, leerSesion, llamar, llamarCon, miCorreo, pedir, pedirSesion } from './nube';
import { mensajeError } from './textos';

/**
 * La cuenta de Velcore Games. Se entra con Google en /entrar/ (sitio/codigo/entrar.js), que regresa aquí con la sesión puesta:
 * es la misma para la página y todos los juegos. Quien ya jugaba como invitado se lleva sus salas a la cuenta al volver.
 */
const LUEGO = 'vg_ahora_no_zafo';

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
/** ¿Toca ofrecer la cuenta al abrir? A los tres días de haber dicho "Ahora no" se vuelve a ofrecer. */
export const tocaOfrecer = async () => {
  let antes = 0; try { antes = Number(localStorage.getItem(LUEGO)) || 0; } catch { return false; }
  return !miCorreo() && !navegadorDeOtraApp && Date.now() - antes > 3 * 864e5 && await hayGoogle();
};
export const ahoraNo = () => { try { localStorage.setItem(LUEGO, String(Date.now())); } catch { /* modo privado */ } };

/** Sale hacia Google. `sala` es el código al que iba, para seguir ahí al volver. */
export async function irAGoogle(sala: string) {
  ahoraNo(); // ya contestó: si se arrepiente allá, no se le ofrece otra vez al volver
  if (location.hostname.startsWith('www.')) {
    // Google solo regresa a la dirección sin www, y ahí no se ve lo guardado aquí: las salas viajan con un pase.
    const pase = haySesion() ? await llamar<{ pase: string }>('pase_crear', {}, { crear: false }).then(r => r.pase, e => { if (codigoDe(e) !== 'no_estas') throw e; return ''; }) : '';
    return location.assign(`${location.protocol}//${location.host.slice(4)}${BASE}#google=${pase}.${sala}`);
  }
  location.assign(`/entrar/?ir=1&volver=${encodeURIComponent(sala ? `${BASE}?sala=${sala}` : BASE)}`);
}

/** Pasa a la cuenta las salas que este celular tenía como invitado. Si falla, la sesión de invitado sigue guardada y se intenta al abrir otra vez. */
async function mudarSalas() {
  let viejo = invitado();
  if (!viejo || !miCorreo()) return;
  if (viejo.expira - 60000 < Date.now()) {
    const r = await pedirSesion('token?grant_type=refresh_token', { refresh_token: viejo.refreshToken });
    if (!r.s && (r.estado >= 500 || r.estado === 429)) throw new ErrorNube('servidor');
    if (!r.s) return guardarInvitado(null);
    guardarInvitado(viejo = r.s);
  }
  try {
    const { pase } = await llamarCon<{ pase: string }>(viejo, 'pase_crear');
    await llamar('pase_usar', { p_pase: pase }, { crear: false });
  } catch (e) { if (codigoDe(e) !== 'no_estas') throw e; } // no tenía salas
  guardarInvitado(null);
  await renovarAvisos();
}

const desdeWww = () => /^#google=([A-Z2-9]{0,8})\.([A-Z0-9]{0,5})$/.exec(location.hash);
/** ¿Falta algo de la cuenta antes de enseñar la entrada? Para no enseñarla un instante. */
export const faltaCuenta = () => !!desdeWww() || (!!miCorreo() && !!invitado());
export interface Vuelta { sala: string; mensaje: string; }
/** Al abrir la página: si acaba de entrar, pasa sus salas; si viene de www, sigue hacia Google. Si no falta nada, devuelve null. */
export function alDiaConCuenta(): Promise<Vuelta> | null {
  const www = desdeWww();
  if (!www && !faltaCuenta()) return null;
  const sala = www?.[2] ?? '';
  if (www) history.replaceState(null, '', BASE);
  return (async () => {
    if (!www) { await mudarSalas().catch(() => { throw new ErrorNube('faltan_salas'); }); return { sala, mensaje: '' }; }
    if (www[1]) await llamar('pase_usar', { p_pase: www[1] });
    await irAGoogle(sala);
    return new Promise<Vuelta>(() => {}); // la página ya va de salida
  })().catch(e => ({ sala, mensaje: mensajeError(codigoDe(e)) }));
}

/** Sale de la cuenta en este celular. Las salas se quedan en la cuenta. */
export async function salirDeCuenta() {
  await mudarSalas();
  await soltarAvisos();
  const c = await leerConfig(), s = leerSesion();
  if (s) await pedir(`${c.supabaseUrl}/auth/v1/logout?scope=local`, { method: 'POST', headers: { apikey: c.anonKey, Authorization: `Bearer ${s.accessToken}` } });
  guardarSesion(null);
  ahoraNo();
}
