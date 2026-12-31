import { enApp } from './instalar';

const puesto = () => (history.state as { dh?: number } | null)?.dh === 1;
let yendo = false;
/** Abre otra dirección del juego. En la app no deja la anterior atrás, para que Atrás en la guarida siga cerrando. */
export function vePor(url: string, enLugar = false) {
  if (yendo) return; yendo = true; const va = () => enApp || enLugar ? location.replace(url) : location.assign(url);
  // Si el navegador la guarda y regresa a ella con Atrás, sigue sirviendo.
  window.addEventListener('pageshow', () => { yendo = false; }, { once: true });
  if (enApp && puesto()) { window.addEventListener('popstate', va, { once: true }); history.back(); } else va();
}

/**
 * El botón Atrás de Android dentro de la app: pausa la partida o regresa una pantalla, y en la guarida cierra.
 * Fuera de la guarida se guarda un paso extra en el historial; Atrás lo gasta y nos avisa. Android solo respeta ese paso si antes
 * hubo un toque, por eso se vuelve a poner hasta el siguiente. Atrás dos veces seguidas, sin tocar nada, cierra la app.
 */
export function escucharAtras(enGuarida: () => boolean, atras: () => void) {
  let toco = false, quitando = false;
  const alTocar = () => { toco = true; };
  const alRegresar = () => { if (yendo) return; if (quitando) { quitando = false; return; } toco = false; atras(); };
  window.addEventListener('pointerup', alTocar, true);
  window.addEventListener('popstate', alRegresar);
  return {
    /** En cada cuadro: pone el paso al salir de la guarida y lo quita al volver a ella. */
    revisa() {
      if (quitando || yendo) return;
      if (enGuarida()) { if (puesto()) { quitando = true; history.back(); } }
      else if (toco && !puesto()) history.pushState({ dh: 1 }, '');
    },
    quita() { window.removeEventListener('pointerup', alTocar, true); window.removeEventListener('popstate', alRegresar); },
  };
}
