// El botón de atrás del celular (y el del navegador) cierra lo que esté encima en vez de sacarte del juego.
import { useEffect, useRef } from 'react';
const pila: { f: () => void }[] = []; let puesto = false;
const acomoda = () => { if (pila.length && !puesto) { history.pushState({ mg: 1 }, ''); puesto = true; } };
export function escuchaAtras() { addEventListener('popstate', () => { puesto = false; pila.at(-1)?.f(); setTimeout(acomoda, 60); }); }
/** Mientras esté puesto, "atrás" hace esto. Gana el último que se puso. */
export function useAtras(f: () => void, activo = true) {
  const r = useRef({ f }); r.current.f = f; useEffect(() => { if (!activo) return; const x = r.current; pila.push(x); acomoda(); return () => { const k = pila.indexOf(x); if (k >= 0) pila.splice(k, 1); }; }, [activo]);
}
