// El juego completo se guarda en el celular (lo hace publico/sw.js): abre más rápido, y también sin internet.
const GUARDADO = 'mdu_guardado';
export const juegoGuardado = () => { try { return localStorage.getItem(GUARDADO) === '1'; } catch { return false; } };

/** Pide que se guarde lo que falte de la versión publicada y dice si ya está todo. */
export async function guardarJuego(maximo = 90000): Promise<boolean> {
  const tarde = new Promise<null>(r => setTimeout(() => r(null), maximo));
  const sw = (await Promise.race([navigator.serviceWorker?.ready, tarde]))?.active;
  if (!sw) return false;
  const { port1, port2 } = new MessageChannel(), listo = new Promise<boolean>(r => { port1.onmessage = e => r(e.data === true); });
  sw.postMessage({ guardar: true }, [port2]);
  const si = !!(await Promise.race([listo, tarde]));
  if (si) try { localStorage.setItem(GUARDADO, '1'); } catch { /* modo privado */ }
  return si;
}
