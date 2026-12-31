import { useSyncExternalStore } from 'react';
import { versionApp } from './version';

interface EventoInstalar extends Event { prompt: () => Promise<unknown>; }
let evento: EventoInstalar | null = null;
const oyentes = new Set<() => void>();
const poner = (e: EventoInstalar | null) => { evento = e; oyentes.forEach(f => f()); };

/** El navegador ofrece instalar una sola vez y muy al principio: hay que guardarlo. */
export function escucharInstalacion() {
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); poner(e as EventoInstalar); });
  window.addEventListener('appinstalled', () => poner(null));
}
export const useInstalacion = () => useSyncExternalStore(f => { oyentes.add(f); return () => { oyentes.delete(f); }; }, () => evento);
export async function instalar(e: EventoInstalar) { await e.prompt(); poner(null); }

const ua = navigator.userAgent;
export const plataforma: 'android' | 'iphone' | 'otra' =
  /Android/i.test(ua) ? 'android' : /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'iphone' : 'otra';
/** Safari exige enseñar todos los avisos, aunque la sala esté en pantalla: si no, los apaga. */
export const avisosSiempre = /iPhone|iPad|Macintosh/.test(ua) && !/Chrom|Firefox/.test(ua);
export const yaInstalada = () => versionApp() > 0 || matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
