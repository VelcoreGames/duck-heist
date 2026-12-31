import { useSyncExternalStore } from 'react';

/** Duck Heist Móvil como app: si ya está instalada, cómo se instala en este celular y qué APK está publicado. */
export const DIRECCION = '/duck-heist-movil/';
export interface DatosApp { codigo: number; nombre: string; archivo: string; }
interface EventoInstalar extends Event { prompt: () => Promise<unknown>; }

const APP = 'dh_app', DESPUES = 'dh_app_despues';
const leer = (k: string) => { try { return sessionStorage.getItem(k) ?? ''; } catch { return ''; } };
const guardar = (k: string, v: string) => { try { sessionStorage.setItem(k, v); } catch { /* opcional */ } };

const ua = navigator.userAgent;
export const plataforma: 'android' | 'iphone' | 'otra' =
  /Android/i.test(ua) ? 'android' : /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'iphone' : 'otra';

/** Número de versión del APK que abrió el juego; 0 si no viene de ahí. */
export let versionApp = 0;
/** Se revisa solo al abrir: después, la pantalla completa del navegador se ve igual que una app instalada. */
export let yaInstalada = false;
/** Dentro de la app de Android, la única con botón Atrás propio. */
export let enApp = false;
/** La dirección traía ?instalar y aquí sí se puede. */
export let pidenInstalar = false;

let evento: EventoInstalar | null = null;
const oyentes = new Set<() => void>();
const poner = (e: EventoInstalar | null) => { evento = e; oyentes.forEach(f => f()); };
export const useOferta = () => useSyncExternalStore(f => { oyentes.add(f); return () => { oyentes.delete(f); }; }, () => evento);
export async function instalar(e: EventoInstalar) { await e.prompt(); poner(null); }

/** Corre una vez al abrir /duck-heist-movil, antes de dibujar: el navegador ofrece instalar una sola vez y muy al principio. */
export function prepararMovil() {
  const url = new URL(location.href), app = url.searchParams.get('app');
  if (app && /^\d{1,6}$/.test(app)) guardar(APP, app);
  versionApp = Number(leer(APP)) || 0;
  yaInstalada = versionApp > 0 || (plataforma !== 'otra' && matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches) || (navigator as { standalone?: boolean }).standalone === true;
  enApp = yaInstalada && plataforma === 'android';
  pidenInstalar = url.searchParams.has('instalar') && plataforma !== 'otra' && !yaInstalada;
  if (app !== null || url.searchParams.has('instalar')) {
    url.searchParams.delete('app'); url.searchParams.delete('instalar');
    history.replaceState(history.state, '', url.pathname + url.search + url.hash);
  }
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); poner(e as EventoInstalar); });
  window.addEventListener('appinstalled', () => poner(null));
  if (import.meta.env.PROD) navigator.serviceWorker?.register(`${DIRECCION}sw.js`).catch(() => { /* sin copia para jugar sin internet */ });
}

export async function apkPublicado(): Promise<DatosApp | null> {
  try { return ((await (await fetch(`${DIRECCION}version.json`, { cache: 'no-store', signal: AbortSignal.timeout(5000) })).json()) as { app: DatosApp | null }).app; } catch { return null; }
}
/** El APK nuevo, si esta app es más vieja y no han dicho "Más tarde". */
export async function appNueva() { const a = versionApp && !leer(DESPUES) ? await apkPublicado() : null; return a && a.codigo > versionApp ? a : null; }
export const masTarde = () => guardar(DESPUES, '1');
export const enlaceApk = (a: DatosApp) => `${DIRECCION}descargas/${a.archivo}`;
