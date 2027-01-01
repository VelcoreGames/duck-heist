import { useEffect } from 'react';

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

/** No todos los celulares dejan: el iPhone no. */
export const vibra = 'vibrate' in navigator;
/** Que tiemble el celular, donde se puede. El navegador no deja hasta que tocan la pantalla. */
export const tiembla = (como: number | number[]) => { try { if (vibra && navigator.userActivation?.hasBeenActive !== false) navigator.vibrate(como); } catch { /* sin permiso */ } };
