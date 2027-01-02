import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { colorGuardado, guardarColor } from './gustos';
import { llamar } from './nube';
import type { Estado } from './tipos';

const oyen = new Set<() => void>();
/** Cambia mi color favorito. Lo que esté abierto se vuelve a pintar, y si estoy en una sala se entera. */
export function ponerColor(n: number) { guardarColor(n); oyen.forEach(f => f()); }
export const useMiColor = () => useSyncExternalStore(f => { oyen.add(f); return () => void oyen.delete(f); }, colorGuardado);

/** Lleva mi color a la sala: al abrirla y cada vez que lo cambio. Una sola vez cada uno, por si traigo otro en otro celular. Contesta el que va en camino, para verme ya con ese. */
export function useLlevarColor(estado: Estado | null) {
  const mio = useMiColor(), llevado = useRef(''), [voy, setVoy] = useState<number | null>(null), suyo = estado?.jugadores.find(j => j.id === estado.yo.id)?.color ?? null;
  useEffect(() => {
    if (!estado || mio === null || llevado.current === `${estado.sala.id} ${mio}`) return;
    llevado.current = `${estado.sala.id} ${mio}`;
    if (suyo !== mio) { setVoy(mio); llamar('color', { p_sala: estado.sala.id, p_color: mio }).catch(() => { llevado.current = ''; setVoy(null); }); }
  }, [estado, mio]);
  useEffect(() => { if (suyo === voy) setVoy(null); }, [suyo, voy]);
  return voy;
}
