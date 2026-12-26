/** Lo que está publicado ahora. Lo escribe la compilación en version.json. */
export interface Publicada { web: string; app: DatosApp | null; }
export interface DatosApp { codigo: number; nombre: string; archivo: string; }
export type Novedad = { tipo: 'web'; version: string } | { tipo: 'app'; app: DatosApp };

const APP = 'mdu_app', INTENTADA = 'mdu_version_intentada';
const leer = (k: string) => { try { return sessionStorage.getItem(k) ?? ''; } catch { return ''; } };
const guardar = (k: string, v: string) => { try { sessionStorage.setItem(k, v); } catch { /* opcional */ } };

/** La app de Android abre el juego con ?app=N (su número de versión). Se guarda y se quita de la dirección. */
export function recordarApp() {
  const url = new URL(location.href), n = url.searchParams.get('app');
  if (n === null) return;
  if (/^\d{1,6}$/.test(n)) guardar(APP, n);
  url.searchParams.delete('app');
  history.replaceState(null, '', url.pathname + url.search);
}
export const versionApp = () => Number(leer(APP)) || 0;

/** Los archivos con huella que cargó esta página: si cambian, hay versión nueva. */
const cargada = () => [...document.querySelectorAll<HTMLScriptElement | HTMLLinkElement>('script[type="module"][src], link[rel="stylesheet"]')]
  .map(e => ('src' in e ? e.src : e.href).split('/').pop()).sort().join(' ');

export async function buscarNovedad(): Promise<Novedad | null> {
  try {
    const r = await fetch(`${import.meta.env.BASE_URL}version.json`, { cache: 'no-store', signal: AbortSignal.timeout(8000) });
    const p = (await r.json()) as Publicada;
    if (p.web && p.web !== cargada() && p.web !== leer(INTENTADA)) return { tipo: 'web', version: p.web };
    if (p.app && versionApp() && versionApp() < p.app.codigo) return { tipo: 'app', app: p.app };
  } catch { /* sin internet o sin archivo: se revisa a la próxima */ }
  return null;
}
export async function apkPublicado(): Promise<DatosApp | null> {
  try { return ((await (await fetch(`${import.meta.env.BASE_URL}version.json`, { cache: 'no-store' })).json()) as Publicada).app; } catch { return null; }
}
export function recargarCon(version: string) { guardar(INTENTADA, version); location.reload(); }
export const enlaceApk = (a: DatosApp) => `${import.meta.env.BASE_URL}descargas/${a.archivo}`;
