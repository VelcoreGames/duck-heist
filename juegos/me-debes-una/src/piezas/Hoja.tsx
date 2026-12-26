import { useEffect, useRef, type ReactNode } from 'react';
import { T } from '../textos';

/** Ventana que sube desde abajo (o llena la pantalla). Usa <dialog>: atrapa el foco y cierra con Escape o "atrás". */
export function Hoja({ titulo, alCerrar, children, completa = false, sinCerrar = false }: {
  titulo: string; alCerrar: () => void; children: ReactNode; completa?: boolean; sinCerrar?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const cerrar = useRef(alCerrar);
  cerrar.current = alCerrar;
  useEffect(() => {
    const d = ref.current!;
    if (!d.open) d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref} className={completa ? 'hoja completa' : 'hoja'} aria-label={titulo}
      onCancel={e => { e.preventDefault(); cerrar.current(); }}
      onClick={e => { if (!completa && e.target === ref.current) cerrar.current(); }}
    >
      <div className="hoja-cuerpo">
        <div className="hoja-arriba">
          <h2>{titulo}</h2>
          {!sinCerrar && <button type="button" className="equis" onClick={() => cerrar.current()} aria-label={T.cerrar}>
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M5 5 L19 19 M19 5 L5 19" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>
          </button>}
        </div>
        {children}
      </div>
    </dialog>
  );
}
