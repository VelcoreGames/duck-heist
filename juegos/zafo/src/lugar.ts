/**
 * En dónde se abrió. Zafo es solo para celular: en una computadora (`pc`) no se juega, sale un QR para abrirlo en el celular (pantallas/Computadora.tsx).
 * cel: el navegador de un celular o una tablet. app: la app de Android. Cada uno enseña solo lo suyo: la app no habla del navegador.
 */
export type Lugar = 'pc' | 'cel' | 'app';
export type Plataforma = 'android' | 'iphone' | 'otra';

/** `dedos`: cuántos sabe seguir la pantalla. `conDedo`: si se maneja sobre todo con el dedo, no con ratón. `app`: si la abrió la app de Android. */
export function lugarDe({ ua, dedos, conDedo, app }: { ua: string; dedos: number; conDedo: boolean; app: boolean }): { lugar: Lugar; plataforma: Plataforma } {
  // En las tablets, Chrome se presenta como computadora aunque lo haya abierto la app.
  if (app) return { lugar: 'app', plataforma: 'android' };
  if (/Android/i.test(ua)) return { lugar: 'cel', plataforma: 'android' };
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && dedos > 1)) return { lugar: 'cel', plataforma: 'iphone' };
  // Lo que no dice ser Windows, Mac ni Chromebook y se maneja con el dedo es un celular que pidió el sitio de escritorio.
  return { lugar: conDedo && !/Windows|Macintosh|CrOS/.test(ua) ? 'cel' : 'pc', plataforma: 'otra' };
}

/** La app abre el juego con ?app=N, y version.ts lo guarda mientras siga abierta. */
function abiertoPorLaApp() {
  try { return /[?&]app=\d/.test(location.search) || Number(sessionStorage.getItem('mdu_app')) > 0; } catch { return false; }
}
export const { lugar, plataforma } = lugarDe({
  ua: globalThis.navigator?.userAgent ?? '', dedos: globalThis.navigator?.maxTouchPoints ?? 0,
  conDedo: typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches, app: abiertoPorLaApp(),
});

/** Escoge entre lo del navegador del celular y lo de la app. */
export const segun = <X>(o: { cel: X; app: X }): X => (lugar === 'app' ? o.app : o.cel);
