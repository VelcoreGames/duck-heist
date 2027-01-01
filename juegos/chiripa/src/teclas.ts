import { useEffect, useRef } from 'react';

/** Arriba, derecha, abajo, izquierda: el mismo orden que usan los juegos. */
export const FLECHAS = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'];
/** El teclado de la computadora. Con una ventana abierta o con Ctrl, Alt o Cmd no se usa: esas son del navegador. */
export function useTeclas(al: (e: KeyboardEvent) => void) {
  const ya = useRef(al); ya.current = al;
  useEffect(() => {
    const oye = (e: KeyboardEvent) => { if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return; if ((e.key === 'Enter' || e.key === ' ') && (document.activeElement as HTMLElement | null)?.matches('button:focus-visible')) return; ya.current(e); };
    window.addEventListener('keydown', oye); return () => window.removeEventListener('keydown', oye);
  }, []);
}
