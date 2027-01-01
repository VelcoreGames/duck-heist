/**
 * En dónde se abrió. Cada lugar enseña solo lo suyo.
 * pc: una computadora. cel: el navegador de un celular o una tablet. app: la app de Android, que no habla del navegador.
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
  try { return /[?&]app=\d/.test(location.search) || Number(sessionStorage.getItem('ch_app')) > 0; } catch { return false; }
}
export const { lugar, plataforma } = lugarDe({
  ua: globalThis.navigator?.userAgent ?? '', dedos: globalThis.navigator?.maxTouchPoints ?? 0,
  conDedo: typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches, app: abiertoPorLaApp(),
});

/** Escoge lo que toca según dónde se abrió. */
export const segun = <X>(o: Record<Lugar, X>): X => o[lugar];
