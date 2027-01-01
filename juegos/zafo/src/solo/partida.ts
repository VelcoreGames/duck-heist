import { useCallback, useRef, useState } from 'react';
import type { Op, Resultado } from './tipos';

/** Lo que recibe cada juego. `inicial` es la partida que dejó a medias. */
export interface Juega<E = unknown> {
  id: string; op: Op; inicial: E | null;
  guarda: (e: E | null) => void;
  /** Se acabó: anota la marca y, tras `espera` ms, enseña cómo quedó. */
  termina: (r: Resultado, espera?: number) => void;
  acabo: boolean;
  /** Empieza otra escogiendo distinto. */
  cambia: (op: Op) => void;
  /** Cuántos segundos van. */
  seg: () => number;
}

/** El estado de una partida: se guarda solo con cada cambio y se puede deshacer. `vuelve` dice hasta dónde regresa: a la última vez que te tocaba. */
export function usePartida<E>(p: Juega<E>, nueva: () => E, vuelve: (e: E) => boolean = () => true) {
  const [e, setE] = useState<E>(() => p.inicial ?? nueva()), antes = useRef<E[]>([]), va = useRef(e), [puede, setPuede] = useState(false);
  const guarda = useRef(p.guarda); guarda.current = p.guarda;
  const fija = (x: E) => { va.current = x; setE(x); setPuede(antes.current.some(vuelve)); guarda.current(x); };
  /** `sinVuelta`: no se puede regresar de aquí (salió una carta nueva, cayó un dado). */
  const pon = useCallback((x: E, sinVuelta = false) => { if (sinVuelta) antes.current = []; else { antes.current.push(va.current); if (antes.current.length > 400) antes.current.shift(); } fija(x); }, []);
  const deshacer = useCallback((): E | null => {
    while (antes.current.length) { const x = antes.current.pop()!; if (vuelve(x)) { fija(x); return x; } }
    return null;
  }, []);
  return { e, pon, deshacer, puede, va };
}
