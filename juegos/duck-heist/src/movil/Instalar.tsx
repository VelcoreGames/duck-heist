import { useEffect, useState, type ReactNode } from 'react';
import AccountFrame from '../cloud/AccountFrame';
import { appNueva, apkPublicado, enlaceApk, instalar, masTarde, pidenInstalar, plataforma, useOferta, type DatosApp } from './instalar';
import './instalar.css';

/** Pantalla para instalar el juego en el celular. Sale con ?instalar, antes de entrar. */
function Pantalla({ jugar }: { jugar: () => void }) {
  const oferta = useOferta(), [apk, setApk] = useState<DatosApp | null>(null), iphone = plataforma === 'iphone';
  useEffect(() => { if (!iphone) void apkPublicado().then(setApk); }, [iphone]);
  return <AccountFrame title="Instala Duck Heist" subtitle="Queda con su icono, como cualquier app, y siempre está al día.">
    <div className="mv-app">
      {iphone ? <>
        <ol className="mv-pasos"><li>Abre esta página en Safari.</li><li>Toca Compartir.</li><li>Escoge "Agregar a inicio".</li></ol>
        <p className="vg-account-note">En iPhone, la app empieza sin lo que jugaste en Safari. Con una cuenta sigues tu partida en los dos.</p>
      </> : <>
        {oferta ? <button type="button" className="vg-account-primary" onClick={() => void instalar(oferta)}>Instalar</button>
          : <p className="mv-menu">Abre el menú de tu navegador y toca "Agregar a pantalla de inicio".</p>}
        {apk && <><a className="vg-account-secondary" href={enlaceApk(apk)} download>Descargar el APK ({apk.nombre})</a>
          <p className="vg-account-note">Al abrirlo, Android te pide permiso para instalar apps que no vienen de Play Store.</p></>}
      </>}
      <button type="button" className="vg-account-link" onClick={jugar}>Jugar en el navegador</button>
    </div>
  </AccountFrame>;
}

/** Aviso de que hay otro APK. El juego se actualiza solo; esto es nada más cuando cambia la app misma. */
function Aviso() {
  const [apk, setApk] = useState<DatosApp | null>(null);
  useEffect(() => { let vivo = true; void appNueva().then(a => { if (vivo && a) { window.dispatchEvent(new Event('blur')); setApk(a); } }); return () => { vivo = false; }; }, []);
  if (!apk) return null;
  const cerrar = () => { masTarde(); setApk(null); };
  return <div className="mv-encima" role="dialog" aria-modal="true" aria-label="Actualiza la app">
    <AccountFrame title="Actualiza la app" subtitle="Se descarga un archivo. Ábrelo cuando termine y toca Actualizar. Tu partida sigue igual.">
      <div className="mv-app">
        <a className="vg-account-primary" href={enlaceApk(apk)} download onClick={cerrar}>Descargar la {apk.nombre}</a>
        <button type="button" className="vg-account-secondary" onClick={cerrar}>Más tarde</button>
      </div>
    </AccountFrame>
  </div>;
}

export default function Instalar({ children }: { children: ReactNode }) {
  const [abierta, setAbierta] = useState(pidenInstalar);
  return abierta ? <Pantalla jugar={() => setAbierta(false)} /> : <>{children}<Aviso /></>;
}
