import { useEffect, useState } from 'react';
import { lugar } from './lugar';

/** Segundos que faltan para `hasta`, contados con el reloj del servidor. Deja de dibujar cuando llega a cero. */
export function useCuenta(hasta: number, ahora: () => number): number {
  const [, tic] = useState(0);
  const quedan = Math.max(0, Math.ceil((hasta - ahora()) / 1000)), acabo = quedan === 0;
  useEffect(() => {
    if (acabo) return;
    const t = setInterval(() => tic(n => n + 1), 200);
    return () => clearInterval(t);
  }, [acabo, hasta]);
  return quedan;
}

/** Que la pantalla no se apague mientras se usa. Si el celular no sabe hacerlo, todo sigue igual. */
export function useDespierto() {
  useEffect(() => {
    let seguro: WakeLockSentinel | null = null, vivo = true;
    const pedir = () => { if (!document.hidden) void navigator.wakeLock?.request('screen').then(s => { if (vivo) seguro = s; else void s.release(); }, () => {}); };
    pedir();
    document.addEventListener('visibilitychange', pedir);
    return () => { vivo = false; document.removeEventListener('visibilitychange', pedir); void seguro?.release().catch(() => {}); };
  }, []);
}

/** Solo el celular y la app vibran: en la PC algunos navegadores dicen que saben, pero no pasa nada. */
export const vibra = lugar !== 'pc' && 'vibrate' in navigator;
/** Que tiemble el celular, donde se puede. El navegador no deja hasta que tocan la pantalla. */
export const tiembla = (como: number | number[]) => { try { if (vibra && navigator.userActivation?.hasBeenActive !== false) navigator.vibrate(como); } catch { /* sin permiso */ } };
