import { useEffect } from 'react';
import { suena } from '../sonidos';

/** Lo que salió mal, con su sonido. */
export function Falla({ children, centrado = false }: { children: string; centrado?: boolean }) {
  useEffect(() => suena('error'), [children]);
  return <p className={centrado ? 'error centrado' : 'error'} role="alert">{children}</p>;
}
