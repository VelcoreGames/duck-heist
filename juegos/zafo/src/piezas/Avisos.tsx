import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useDespedida } from '../efectos';
import { suena } from '../sonidos';
import { Carta } from './Carta';

interface Aviso { id: number; texto: string; carta?: number; malo?: boolean; }
export type Avisar = (a: Omit<Aviso, 'id'>) => void;

function Letrero({ a, abajo }: { a: Aviso; abajo: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useDespedida(ref, [{}, { transform: `translateY(${abajo ? 90 : -90}px) scale(.92)`, opacity: 0 }], 220);
  return <div ref={ref} className={a.malo ? 'aviso malo' : 'aviso'}>{a.carta && <span className="aviso-carta" aria-hidden="true"><Carta num={a.carta} mini /></span>}<span>{a.texto}</span></div>;
}

/** Avisos que bajan de arriba, uno a la vez. */
export function useAvisos(abajo = false): [Avisar, ReactNode] {
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const cuenta = useRef(0);
  const avisar = useCallback<Avisar>(a => { if (a.malo) suena('error'); setAvisos(l => [...l.slice(-3), { ...a, id: ++cuenta.current }]); }, []);
  useEffect(() => {
    if (!avisos.length) return;
    const t = setTimeout(() => setAvisos(l => l.slice(1)), 4500);
    return () => clearTimeout(t);
  }, [avisos]);
  const a = avisos[0];
  return [avisar, (
    <div className="avisos" data-abajo={abajo || undefined} role="status" aria-live="polite">
      {a && <Letrero key={a.id} a={a} abajo={abajo} />}
    </div>
  )];
}
