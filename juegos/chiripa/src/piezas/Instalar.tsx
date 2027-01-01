import { useEffect, useState } from 'react';
import { instalar, useInstalacion, yaInstalada } from '../instalar';
import { lugar, plataforma } from '../lugar';
import { T } from '../textosApp';
import { apkPublicado, enlaceApk, type DatosApp } from '../version';
import { Hoja } from './Hoja';
import { Renglon } from './Renglon';

/** "Instalar". No sale dentro de la app, ni en una computadora cuyo navegador no lo permite. Con ?instalar en la dirección se abre sola. */
export function Instalar() {
  const evento = useInstalacion(), [abierta, setAbierta] = useState(() => new URLSearchParams(location.search).has('instalar')), [apk, setApk] = useState<DatosApp | null>(null);
  useEffect(() => { if (abierta && lugar === 'cel' && plataforma === 'android') void apkPublicado().then(setApk); }, [abierta]);
  if (lugar === 'app' || yaInstalada() || (!evento && (lugar === 'pc' || plataforma === 'otra'))) return null;
  return (
    <>
      <Renglon icono={lugar === 'pc' ? 'bajar' : 'celular'} t={T.instalar} sub={T.instalarCorto} alTocar={() => setAbierta(true)} />
      {abierta && (
        <Hoja titulo={T.instalar} alCerrar={() => setAbierta(false)}>
          {plataforma === 'iphone' ? <ol className="pasos">{T.pasosIphone.map(p => <li key={p}>{p}</li>)}</ol> : <>
            {evento ? <><p>{T.instalarSub}</p><button type="button" className="boton amarillo" onClick={() => { void instalar(evento); setAbierta(false); }}>{T.instalarYa}</button></> : <p>{T.instalarMenu}</p>}
            {apk && <><a className="boton oscuro" href={enlaceApk(apk)} download>{T.descargarApk(apk.nombre)}</a><p className="suave">{T.apkSub}</p></>}
          </>}
        </Hoja>
      )}
    </>
  );
}
