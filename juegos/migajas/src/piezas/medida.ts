// El tamaño de todo lo que se lee y se pica: sale del tamaño de la ventana, para que se vea igual de bien en un monitor grande y en un celular.
import { useSyncExternalStore } from 'react';
import { avisos } from '../casa.ts';
import { enPc } from '../lugar.ts';

export interface Medida { /** Píxeles de un rem. */ rem: number; /** Un punto de arte de la interfaz, en píxeles enteros de pantalla. */ p: number; dpr: number; acostado: boolean; /** Poco alto: celular acostado. */ bajo: boolean }
const { oye, avisa } = avisos(); let m: Medida = { rem: 16, p: 3, dpr: 1, acostado: true, bajo: false };
function mide() {
  const w = innerWidth, h = innerHeight, dpr = Math.min(4, devicePixelRatio || 1), corto = Math.min(w, h);
  let rem = enPc ? Math.max(13, Math.min(27, Math.min(w / 1280, h / 720) * 16)) : Math.max(13.5, Math.min(21, corto / 390 * 16));
  // En una tableta acostada caben las ventanas de la computadora si las letras miden lo que en un celular: más grandes, el centro quedaba angosto.
  if (!enPc && w > h && h >= rem * 30) rem = Math.max(16, Math.min(rem, w / 76, h / 41));
  const p = Math.max(1, Math.round(rem * .17 * dpr)) / dpr;
  m = { rem, p, dpr, acostado: w > h, bajo: h < rem * 30 }; const s = document.documentElement; s.style.fontSize = `${rem}px`; s.style.setProperty('--p', `${p}px`); s.dataset.forma = w > h ? 'acostado' : 'parado'; s.toggleAttribute('data-bajo', m.bajo); avisa();
}
export function escuchaMedida() { mide(); addEventListener('resize', mide); addEventListener('orientationchange', () => setTimeout(mide, 120)); }
export const medida = () => m, useMedida = () => useSyncExternalStore(oye, medida);
