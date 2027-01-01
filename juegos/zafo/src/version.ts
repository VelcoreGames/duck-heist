import { CASA } from './casa';
import { guardarJuego } from './guardar';

/** La versión con que se compiló esta página. Sale de app.json, igual que la del APK: siempre es el mismo número. */
declare const __VERSION_ZAFO__: string;
export const VERSION = __VERSION_ZAFO__;

/** Lo que está publicado ahora. Lo escribe la compilación en version.json. */
export interface Publicada { version: string; web: string; /** Lo que guarda sw.js. */ archivos: string[]; app: DatosApp | null; }
export interface DatosApp { codigo: number; nombre: string; archivo: string; }
export type Novedad = { tipo: 'web'; version: string; huella: string } | { tipo: 'app'; app: DatosApp };

const APP = 'mdu_app', INTENTADA = 'mdu_version_intentada', LUEGO = 'mdu_app_luego';
const leer = (k: string) => { try { return sessionStorage.getItem(k) ?? ''; } catch { return ''; } };
const guardar = (k: string, v: string) => { try { sessionStorage.setItem(k, v); } catch { /* opcional */ } };

/** La app de Android abre el juego con ?app=N (su número de versión). Se guarda y se quita de la dirección. */
export function recordarApp() {
  const url = new URL(location.href), n = url.searchParams.get('app');
  if (n === null) return;
  if (/^\d{1,6}$/.test(n)) guardar(APP, n);
  guardar(LUEGO, ''); // cada vez que se abre la app, vuelve a pedir la actualización
  url.searchParams.delete('app');
  history.replaceState(null, '', url.pathname + url.search);
}
export const versionApp = () => Number(leer(APP)) || 0;
export const appAtrasada = (a: DatosApp) => versionApp() > 0 && versionApp() < a.codigo;

/** Los archivos con huella que cargó esta página: si cambian, hay versión nueva. */
const cargada = () => [...document.querySelectorAll<HTMLScriptElement | HTMLLinkElement>('script[type="module"][src], link[rel="stylesheet"]')]
  .map(e => ('src' in e ? e.src : e.href).split('/').pop()).sort().join(' ');

/** Lo que hay que actualizar, en orden: primero la app, porque trae el mismo número que el juego. Al abrirse de nuevo, el juego ya llega al día. */
export async function novedades(): Promise<Novedad[]> {
  try {
    const r = await fetch(`${CASA}version.json`, { cache: 'no-store', signal: AbortSignal.timeout(8000) });
    const p = (await r.json()) as Publicada, l: Novedad[] = [];
    if (p.app && appAtrasada(p.app) && leer(LUEGO) !== String(p.app.codigo)) l.push({ tipo: 'app', app: p.app });
    if (p.web && p.web !== cargada() && p.web !== leer(INTENTADA)) l.push({ tipo: 'web', version: p.version, huella: p.web });
    return l;
  } catch { return []; /* sin internet o sin archivo: se revisa a la próxima */ }
}
/** "Más tarde": la app no insiste hasta que se vuelva a abrir. */
export const appLuego = (a: DatosApp) => guardar(LUEGO, String(a.codigo));
export async function apkPublicado(): Promise<DatosApp | null> {
  try { return ((await (await fetch(`${CASA}version.json`, { cache: 'no-store' })).json()) as Publicada).app; } catch { return null; }
}
/** Primero se guarda la nueva, para que al cargar de nuevo salga esa aunque el internet ande lento. */
export async function recargarCon(huella: string) { guardar(INTENTADA, huella); await guardarJuego(6000); location.reload(); }
export const enlaceApk = (a: DatosApp) => `${CASA}descargas/${a.archivo}`;
