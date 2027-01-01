import { useCallback, useEffect, useRef, useState } from 'react';
import { T } from '../textos';
import { appLuego, enlaceApk, novedades, recargarCon, type Novedad } from '../version';
import { Hoja } from './Hoja';

/** Revisa si hay versión nueva al abrir y cada vez que la persona regresa al juego. En la app de Android pide actualizar la app. */
export function Actualizar() {
  const [novedad, setNovedad] = useState<Novedad | null>(null), [va, setVa] = useState(false);
  const pospuestas = useRef(new Set<string>()), vivo = useRef(true);
  const revisar = useCallback(async () => {
    if (document.hidden) return;
    const n = (await novedades()).find(x => x.tipo === 'app' || !pospuestas.current.has(x.huella));
    if (vivo.current && n) setNovedad(n);
  }, []);
  useEffect(() => {
    vivo.current = true;
    void revisar();
    document.addEventListener('visibilitychange', revisar);
    return () => { vivo.current = false; document.removeEventListener('visibilitychange', revisar); };
  }, [revisar]);
  if (!novedad) return null;
  const luego = () => {
    if (novedad.tipo === 'app') appLuego(novedad.app); else pospuestas.current.add(novedad.huella);
    setNovedad(null);
    void revisar(); // si dejó la app para después, el juego sí puede ponerse al día
  };
  return novedad.tipo === 'web' ? (
    <Hoja titulo={T.versionNueva} sinCerrar alCerrar={luego}>
      <p>{T.versionNuevaSub(novedad.version)}</p>
      <button type="button" className="boton amarillo" disabled={va} onClick={() => { setVa(true); void recargarCon(novedad.huella); }}>{va ? T.actualizando : T.actualizar}</button>
      <button type="button" className="enlace" disabled={va} onClick={luego}>{T.masTarde}</button>
    </Hoja>
  ) : (
    <Hoja titulo={T.appNueva} sinCerrar alCerrar={luego}>
      <p>{T.appNuevaSub(novedad.app.nombre)}</p>
      <a className="boton amarillo" href={enlaceApk(novedad.app)} download>{T.descargarVersion(novedad.app.nombre)}</a>
      <button type="button" className="enlace" onClick={luego}>{T.masTarde}</button>
    </Hoja>
  );
}
