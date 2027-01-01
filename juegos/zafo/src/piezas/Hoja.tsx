import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { bajaHoja } from '../efectos';
import { siNadaMas, suena } from '../sonidos';
import type { Sonido } from '../sonidosDe';
import { T } from '../textos';
import { Icono } from './Icono';

/** Ventana que sube desde abajo (o llena la pantalla). Usa <dialog>: atrapa el foco y cierra con Escape o "atrás". */
export function Hoja({ titulo, alCerrar, children, completa = false, sinCerrar = false, alAbrir = 'abre' }: {
  titulo: string; alCerrar: () => void; children: ReactNode; completa?: boolean; sinCerrar?: boolean; alAbrir?: Sonido | null;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const cerrar = useRef(alCerrar);
  cerrar.current = alCerrar;
  useLayoutEffect(() => { const d = ref.current!; return () => { if (!completa && d.open) bajaHoja(d); }; }, []);
  useEffect(() => {
    const d = ref.current!;
    if (!d.open) d.showModal();
    if (alAbrir) suena(alAbrir); else d.focus(); // la que sale sola no empieza con el botón de cerrar marcado
    return () => { d.close(); siNadaMas('cierra'); };
  }, []);
  return (
    <dialog
      ref={ref} tabIndex={-1} className={completa ? 'hoja completa' : 'hoja'} aria-label={titulo}
      onCancel={e => { e.preventDefault(); cerrar.current(); }}
      onClick={e => { if (!completa && e.target === ref.current) cerrar.current(); }}
    >
      <div className="hoja-cuerpo">
        <div className="hoja-arriba">
          <h2>{titulo}</h2>
          {!sinCerrar && <button type="button" className="redondo" onClick={() => cerrar.current()} aria-label={T.cerrar}>
            <Icono de="cerrar" />
          </button>}
        </div>
        {children}
      </div>
    </dialog>
  );
}
