// Una sola versión: el juego en la PC, en el celular y la app de Android llevan el mismo número, el de movil/app.json.
// Aquí el juego se entera de que ya salió otra: la app pide actualizarse y quien lo tiene abierto en el navegador puede recargarlo.
import { apkPublicado, DIRECCION, enlaceApk, versionApp, type DatosApp } from './instalar';

export type Novedad = { tipo: 'app'; version: string; app: DatosApp } | { tipo: 'web'; version: string; huella: string };
/** Lo que escribe scripts/build-routes.mjs en version.json. Es uno solo para la PC y el celular. */
interface Publicada { version: string; web: string; app: DatosApp | null }

const LUEGO = 'dh_app_despues', INTENTADA = 'dh_version_intentada', CADA = 15 * 60e3;
const leer = (k: string) => { try { return sessionStorage.getItem(k) ?? ''; } catch { return ''; } };
const guardar = (k: string, v: string) => { try { sessionStorage.setItem(k, v); } catch { /* opcional */ } };

/** Los archivos con huella con los que abrió esta página. Se leen al arrancar: después el juego puede traer más. */
const CARGADA = [...document.querySelectorAll<HTMLScriptElement | HTMLLinkElement>('script[type="module"][src],link[rel="stylesheet"][href]')]
  .map(x => new URL('src' in x ? x.src : x.href).pathname).filter(r => r.startsWith('/assets/')).map(r => r.slice(8)).sort().join(' ');
const pospuestas = new Set<string>();

export const atrasada = (a: DatosApp | null): a is DatosApp => !!a && versionApp > 0 && versionApp < a.codigo;
/** El APK nuevo, si este celular trae uno anterior. */
export async function appNueva() { const a = versionApp ? await apkPublicado() : null; return atrasada(a) ? a : null; }

/** Lo que hay que actualizar: primero la app, porque trae el mismo número y al abrirla de nuevo el juego ya llega al día. */
async function busca(): Promise<Novedad | null> {
  try {
    const p = (await (await fetch(`${DIRECCION}version.json`, { cache: 'no-store', signal: AbortSignal.timeout(8000) })).json()) as Publicada;
    if (atrasada(p.app) && leer(LUEGO) !== String(p.app.codigo)) return { tipo: 'app', version: p.app.nombre, app: p.app };
    if (CARGADA && p.web && p.web !== CARGADA && p.web !== leer(INTENTADA) && !pospuestas.has(p.web)) return { tipo: 'web', version: p.version, huella: p.web };
  } catch { /* sin internet: se revisa a la próxima */ }
  return null;
}

/** "Más tarde": con la app, hasta que se vuelva a abrir; con el juego, hasta que se recargue o salga otra. */
export const pospone = (n: Novedad) => { if (n.tipo === 'app') guardar(LUEGO, String(n.app.codigo)); else pospuestas.add(n.huella); };
export function bajaApk(a: DatosApp) { const l = document.createElement('a'); l.href = enlaceApk(a); l.download = ''; document.body.append(l); l.click(); l.remove(); }
/** Descarga la app o recarga el juego. Si después de recargar sigue llegando lo anterior, no insiste. */
export function actualiza(n: Novedad) { if (n.tipo === 'app') { pospone(n); bajaApk(n.app); } else { guardar(INTENTADA, n.huella); location.reload(); } }

/** Revisa al abrir, al regresar al juego y cada tanto. Avisa solo cuando `libre`: nunca a media partida. */
export function vigila(libre: () => boolean, avisa: (n: Novedad) => void) {
  let vivo = true, espera = 0;
  const revisa = async () => {
    if (document.hidden || espera) return; const n = await busca(); if (!vivo || !n || espera) return;
    const dice = () => { if (!libre()) return false; window.clearInterval(espera); espera = 0; avisa(n); return true; };
    if (!dice()) espera = window.setInterval(dice, 500);
  };
  const reloj = window.setInterval(revisa, CADA); document.addEventListener('visibilitychange', revisa); void revisa();
  return { revisa, quita() { vivo = false; window.clearInterval(reloj); window.clearInterval(espera); document.removeEventListener('visibilitychange', revisa); } };
}
