import { useCallback, useEffect, useRef, useState } from 'react';
import { semilla, type Op, type Resultado } from './tipos';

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
  /** En el reto del día, de dónde sale el reparto: con el mismo número, a todos les toca lo mismo. */
  semilla?: number;
  /** La partida guiada mira cada cambio para decir qué sigue. */
  mira?: (e: E) => void;
}
/** Hace algo con un azar que se repite. Las reglas toman Math.random al momento de repartir, así que se les presta otro. */
export function conSemilla<X>(s: number | undefined, haz: () => X): X {
  if (s === undefined) return haz();
  const de = Math.random; Math.random = semilla(s);
  try { return haz(); } finally { Math.random = de; }
}

/** El estado de una partida: se guarda solo con cada cambio y se puede deshacer. `vuelve` dice hasta dónde regresa: a la última vez que te tocaba. */
export function usePartida<E>(p: Juega<E>, nueva: () => E, vuelve: (e: E) => boolean = () => true) {
  const [e, setE] = useState<E>(() => p.inicial ?? conSemilla(p.semilla, nueva)), antes = useRef<E[]>([]), va = useRef(e), [puede, setPuede] = useState(false);
  const guarda = useRef(p.guarda); guarda.current = p.guarda;
  useEffect(() => p.mira?.(e), [e]);
  const fija = (x: E) => { va.current = x; setE(x); setPuede(antes.current.some(vuelve)); guarda.current(x); };
  /** `sinVuelta`: no se puede regresar de aquí (salió una carta nueva, cayó un dado). */
  const pon = useCallback((x: E, sinVuelta = false) => { if (sinVuelta) antes.current = []; else { antes.current.push(va.current); if (antes.current.length > 400) antes.current.shift(); } fija(x); }, []);
  const deshacer = useCallback((): E | null => {
    while (antes.current.length) { const x = antes.current.pop()!; if (vuelve(x)) { fija(x); return x; } }
    return null;
  }, []);
  return { e, pon, deshacer, puede, va };
}
