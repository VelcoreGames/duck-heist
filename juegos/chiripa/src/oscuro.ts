import { useEffect } from 'react';

/** La casa es clara y las mesas de juego, oscuras. Aquí cambia también la orilla del celular. */
export function useOscuro() {
  useEffect(() => {
    const m = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]'), antes = m?.content ?? '', h = document.documentElement;
    h.dataset.mesa = ''; if (m) m.content = '#0d2a27';
    return () => { delete h.dataset.mesa; if (m) m.content = antes; };
  }, []);
}
