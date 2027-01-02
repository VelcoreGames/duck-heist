import { createRoot } from 'react-dom/client';
import './estilos.css';
import './menus/menus.css';
import './partida/partida.css';
import { App } from './App.tsx';
import { CASA } from './casa.ts';
import { escucharInstalacion } from './instalar.ts';
import { gustos, oyeGustos } from './gustos.ts';
import { lugar } from './lugar.ts';
import { escuchaCuenta } from './nube/cuenta.ts';
import { Actualizar } from './piezas/Actualizar.tsx';
import { escuchaAtras } from './piezas/atras.ts';
import { ponMarcos } from './piezas/marcos.ts';
import { Gira } from './piezas/Gira.tsx';
import { escuchaMedida } from './piezas/medida.ts';
import { enciende } from './sonido/sonido.ts';
import { recordarApp } from './version.ts';

/** Ya abierto y en calma, se guarda todo para jugar sin internet. Con ahorro de datos, solo lo que se vaya usando. */
function guardaParaSinInternet() { if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return; setTimeout(() => void navigator.serviceWorker.ready.then(r => r.active?.postMessage({ guarda: true })), 6000); }

recordarApp();
const raiz = document.documentElement, quieto = () => raiz.toggleAttribute('data-quieto', gustos().quieto); raiz.dataset.lugar = lugar; quieto(); oyeGustos(quieto);
escuchaMedida(); ponMarcos(); escuchaAtras(); escucharInstalacion(); enciende(); escuchaCuenta();
if (import.meta.env.PROD) navigator.serviceWorker?.register(`${CASA}sw.js`).then(guardaParaSinInternet).catch(() => {});
createRoot(document.getElementById('raiz')!).render(<><App />{import.meta.env.PROD && <Actualizar />}<Gira /></>);
