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
import { Actualizar } from './piezas/Actualizar';
import { escucharToques } from './sonidos';
import { recordarApp } from './version';

recordarApp();
if (enLaDeAntes && !yaInstalada()) location.replace(CASA + location.search + location.hash);
else {
  escucharInstalacion();
  escucharToques();
  if (import.meta.env.PROD) navigator.serviceWorker?.register(`${BASE}sw.js`).catch(() => {});
  createRoot(document.getElementById('raiz')!).render(<><App />{import.meta.env.PROD && <Actualizar />}</>);
}
