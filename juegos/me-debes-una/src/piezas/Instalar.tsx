import { useEffect, useState } from 'react';
import { instalar, plataforma, useInstalacion, yaInstalada } from '../instalar';
import { T } from '../textos';
import { apkPublicado, enlaceApk, type DatosApp } from '../version';
import { Hoja } from './Hoja';

/** "Instalar en mi celular". No sale en computadora ni dentro de la app. Con ?instalar en la dirección se abre sola. */
export function Instalar() {
  const evento = useInstalacion();
  const [abierta, setAbierta] = useState(() => new URLSearchParams(location.search).has('instalar'));
  const [apk, setApk] = useState<DatosApp | null>(null);
  useEffect(() => { if (new URLSearchParams(location.search).has('instalar')) history.replaceState(null, '', location.pathname); }, []);
  useEffect(() => { if (abierta && plataforma === 'android') void apkPublicado().then(setApk); }, [abierta]);
  if (plataforma === 'otra' || yaInstalada()) return null;
  return (
    <>
      <button type="button" className="enlace" onClick={() => setAbierta(true)}>{T.instalar}</button>
      {abierta && (
        <Hoja titulo={T.instalar} alCerrar={() => setAbierta(false)}>
          {plataforma === 'iphone' ? <>
            <ol className="pasos">{T.pasosIphone.map(p => <li key={p}>{p}</li>)}</ol>
            <p className="suave">{T.iphoneAntes}</p>
          </> : <>
            {evento
              ? <><p>{T.instalarSub}</p><button type="button" className="boton amarillo" onClick={() => { void instalar(evento); setAbierta(false); }}>{T.instalarYa}</button></>
              : <p>{T.instalarMenu}</p>}
            {apk && <><a className="boton oscuro" href={enlaceApk(apk)} download>{T.descargarApk(apk.nombre)}</a><p className="suave">{T.apkSub}</p></>}
          </>}
        </Hoja>
      )}
    </>
  );
}
