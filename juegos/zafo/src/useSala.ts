import { useCallback, useEffect, useRef, useState } from 'react';
import { codigoDe, llamar } from './nube';
import type { Estado, Juego } from './tipos';

const CADA = 2000;
/** En Última carta y en los juegos de baraja se espera el turno viendo la mesa: ahí se pregunta más seguido. */
const DE_PRISA = 1000;
/** Las rondas que se juegan contra el reloj también. */
const CONTRA_RELOJ = new Set<Juego>(['basta', 'tres']);

/** Mantiene la sala al día: pregunta cada 1 o 2 segundos mientras la pantalla está a la vista. */
export function useSala(salaId: string) {
  const [estado, setEstado] = useState<Estado | null>(null);
  const [conectado, setConectado] = useState(true);
  const [fuera, setFuera] = useState<string | null>(null);
  const desfase = useRef(0);
  const refrescar = useRef<() => Promise<void>>(async () => {});

  useEffect(() => {
    let vivo = true, reloj: ReturnType<typeof setTimeout> | undefined, rev: number | null = null, fallas = 0, cada = CADA;
    let actual: Promise<void> | null = null, otra = false;
    const preguntar = async () => {
      try {
        const r = await llamar<Estado & { sinCambios?: boolean }>('estado', { p_sala: salaId, p_rev: rev }, { crear: false });
        if (!vivo) return;
        fallas = 0; setConectado(true);
        desfase.current = new Date(r.ahora).getTime() - Date.now();
        if (!r.sinCambios) { rev = r.rev; cada = r.ultima?.fase === 'jugar' || (r.mesa && r.mesa.fase !== 'resultado') || (r.ronda && CONTRA_RELOJ.has(r.ronda.juego)) ? DE_PRISA : CADA; setEstado(r); }
      } catch (e) {
        if (!vivo) return;
        const c = codigoDe(e);
        if (c === 'no_estas' || c === 'sala_borrada' || c === 'sin_sesion') { vivo = false; setFuera(c); return; }
        fallas++; setConectado(false);
      }
    };
    const vuelta = (): Promise<void> => {
      clearTimeout(reloj);
      if (!vivo) return Promise.resolve();
      if (actual) { otra = true; return actual; }
      actual = (async () => { do { otra = false; await preguntar(); } while (otra && vivo); })().finally(() => {
        actual = null;
        if (vivo && !document.hidden) reloj = setTimeout(vuelta, fallas ? Math.min(CADA * 2 ** (fallas - 1), 15000) : cada);
      });
      return actual;
    };
    const alVer = () => { if (document.hidden) clearTimeout(reloj); else void vuelta(); };
    refrescar.current = vuelta;
    void vuelta();
    document.addEventListener('visibilitychange', alVer);
    window.addEventListener('online', alVer);
    return () => { vivo = false; clearTimeout(reloj); document.removeEventListener('visibilitychange', alVer); window.removeEventListener('online', alVer); };
  }, [salaId]);

  /** Manda una acción y espera a ver la sala ya actualizada. */
  const accion = useCallback(async <R = unknown>(funcion: string, args: Record<string, unknown>): Promise<R> => {
    try { return await llamar<R>(funcion, args, { crear: false }); }
    finally { await refrescar.current(); }
  }, []);
  const ahora = useCallback(() => Date.now() + desfase.current, []);

  return { estado, conectado, fuera, accion, ahora };
}
export type Conexion = ReturnType<typeof useSala>;

/** Vuelve a dibujar cada cierto tiempo, para los contadores. */
export function useTic(ms = 20000) {
  const [, set] = useState(0);
  useEffect(() => { const t = setInterval(() => set(n => n + 1), ms); return () => clearInterval(t); }, [ms]);
}
