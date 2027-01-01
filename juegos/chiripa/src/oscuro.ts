import { useEffect } from 'react';

/** La casa es clara y las mesas de juego, oscuras: cada grupo tiene la suya (mesas.css). Aquí cambia también la orilla del celular. */
export function useOscuro(grupo: string) {
  useEffect(() => {
    const m = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]'), antes = m?.content ?? '', h = document.documentElement;
    h.dataset.mesa = grupo; if (m) m.content = getComputedStyle(h).getPropertyValue('--mesa').trim() || '#0d2a27';
    return () => { delete h.dataset.mesa; if (m) m.content = antes; };
  }, [grupo]);
}
