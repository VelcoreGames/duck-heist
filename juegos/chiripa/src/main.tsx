import { createRoot } from 'react-dom/client';
import '@fontsource-variable/bricolage-grotesque/wdth.css';
import '@fontsource/atkinson-hyperlegible-next/latin-500.css';
import '@fontsource/atkinson-hyperlegible-next/latin-600.css';
import '@fontsource/atkinson-hyperlegible-next/latin-700.css';
import '@fontsource/atkinson-hyperlegible-next/latin-800.css';
import './estilos.css';
import './casa.css';
import './mesas.css';
import './extras.css';
import './menu.css';
import './rondas.css';
import './ayuda.css';
import './rummy.css';
import './arrastra.css';
import './color.css';
import { App } from './App';
import { CASA } from './casa';
import { escucharCuenta } from './cuenta';
import { aplicaGustos } from './gustos';
import { escucharInstalacion } from './instalar';
import { lugar } from './lugar';
import { Actualizar } from './piezas/Actualizar';
import { escucharToques } from './sonidos';
import { recordarApp } from './version';

/** Ya abierto y en calma, se guarda todo para jugar sin internet. Con ahorro de datos, solo lo que se vaya usando. */
function guardarParaSinInternet() {
  if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
  setTimeout(() => void navigator.serviceWorker.ready.then(r => r.active?.postMessage({ guarda: true })), 4000);
}

recordarApp();
document.documentElement.dataset.lugar = lugar;
aplicaGustos();
escucharInstalacion();
escucharToques();
escucharCuenta();
if (import.meta.env.PROD) navigator.serviceWorker?.register(`${CASA}sw.js`).then(guardarParaSinInternet).catch(() => {});
createRoot(document.getElementById('raiz')!).render(<><App />{import.meta.env.PROD && <Actualizar />}</>);
