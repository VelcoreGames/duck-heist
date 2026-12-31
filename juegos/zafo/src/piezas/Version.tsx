import { useEffect, useState } from 'react';
import { T } from '../textos';
import { apkPublicado, appAtrasada, enlaceApk, VERSION, type DatosApp } from '../version';

/** El número de versión, el mismo en la computadora, el navegador del celular y la app. Si la app se quedó atrás, aquí mismo se actualiza. */
export function Version() {
  const [app, setApp] = useState<DatosApp | null>(null);
  useEffect(() => { void apkPublicado().then(a => { if (a && appAtrasada(a)) setApp(a); }); }, []);
  return <p className="version">{app ? <a href={enlaceApk(app)} download>{T.actualizaApp(app.nombre)}</a> : T.version(VERSION)}</p>;
}
