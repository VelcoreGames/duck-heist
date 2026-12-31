import { useEffect, useRef, useState } from 'react';
import { T } from '../textos';
import { buscarNovedad, enlaceApk, recargarCon, type Novedad } from '../version';
import { Hoja } from './Hoja';

const clave = (n: Novedad) => (n.tipo === 'web' ? n.version : `app ${n.app.codigo}`);

/** Revisa si hay versión nueva al abrir y cada vez que la persona regresa al juego. */
export function Actualizar() {
  const [novedad, setNovedad] = useState<Novedad | null>(null);
  const pospuestas = useRef(new Set<string>());
  useEffect(() => {
    let vivo = true;
    const revisar = async () => {
      if (document.hidden) return;
      const n = await buscarNovedad();
      if (vivo && n && !pospuestas.current.has(clave(n))) setNovedad(n);
    };
    void revisar();
    document.addEventListener('visibilitychange', revisar);
    return () => { vivo = false; document.removeEventListener('visibilitychange', revisar); };
  }, []);
  if (!novedad) return null;
  const luego = () => { pospuestas.current.add(clave(novedad)); setNovedad(null); };
  return novedad.tipo === 'web' ? (
    <Hoja titulo={T.versionNueva} sinCerrar alCerrar={luego}>
      <p>{T.versionNuevaSub}</p>
      <button type="button" className="boton amarillo" onClick={() => recargarCon(novedad.version)}>{T.actualizar}</button>
      <button type="button" className="enlace" onClick={luego}>{T.masTarde}</button>
    </Hoja>
  ) : (
    <Hoja titulo={T.appNueva} sinCerrar alCerrar={luego}>
      <p>{T.appNuevaSub}</p>
      <a className="boton amarillo" href={enlaceApk(novedad.app)} download>{T.descargarVersion(novedad.app.nombre)}</a>
      <button type="button" className="enlace" onClick={luego}>{T.masTarde}</button>
    </Hoja>
  );
}
