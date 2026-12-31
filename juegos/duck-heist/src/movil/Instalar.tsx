import { useEffect, useState, type ReactNode } from 'react';
import AccountFrame from '../cloud/AccountFrame';
import { apkPublicado, enlaceApk, instalar, pidenInstalar, plataforma, useOferta, type DatosApp } from './instalar';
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

export default function Instalar({ children }: { children: ReactNode }) {
  const [abierta, setAbierta] = useState(pidenInstalar);
  return abierta ? <Pantalla jugar={() => setAbierta(false)} /> : <>{children}</>;
}
