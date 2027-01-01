import { createRoot } from 'react-dom/client';
import '@fontsource/lilita-one/latin-400.css';
import '@fontsource/figtree/latin-500.css';
import '@fontsource/figtree/latin-600.css';
import '@fontsource/figtree/latin-700.css';
import '@fontsource/figtree/latin-800.css';
import './estilos.css';
import { App } from './App';
import { BASE, CASA, enLaDeAntes } from './casa';
import { escucharInstalacion, yaInstalada } from './instalar';
import { lugar } from './lugar';
import { Computadora } from './pantallas/Computadora';
import { Actualizar } from './piezas/Actualizar';
import { escucharToques } from './sonidos';
import { recordarApp } from './version';

/** Ya abierto y en calma, se guarda el juego completo para que Jugar solo sirva sin internet. Con ahorro de datos, solo lo que se vaya usando. */
function guardarParaSinInternet() {
  if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
  setTimeout(() => void navigator.serviceWorker.ready.then(r => r.active?.postMessage({ guarda: true })), 4000);
}

recordarApp();
if (enLaDeAntes && !yaInstalada()) location.replace(CASA + location.search + location.hash);
else if (lugar === 'pc' && !new URLSearchParams(location.search).has('sonidos')) {
  document.querySelector('link[rel="manifest"]')?.remove(); // para que el navegador no ofrezca instalarlo ahí
  createRoot(document.getElementById('raiz')!).render(<Computadora />);
} else {
  escucharInstalacion();
  escucharToques();
  if (import.meta.env.PROD) navigator.serviceWorker?.register(`${BASE}sw.js`).then(guardarParaSinInternet).catch(() => {});
  createRoot(document.getElementById('raiz')!).render(<><App />{import.meta.env.PROD && <Actualizar />}</>);
}
