import { useEffect, useState } from 'react';
import { apagarAvisos, prenderAvisos, prepararAvisos, useEstadoAvisos } from '../avisos';
import { nombreIcono } from '../casa';
import { yaInstalada } from '../instalar';
import { lugar, plataforma } from '../lugar';
import { codigoDe } from '../nube';
import { T, mensajeError } from '../textos';
import { Hoja } from './Hoja';
import { Icono } from './Icono';
import { PasosIphone } from './Instalar';
import { Renglon, Renglones } from './Renglon';
import { Falla } from './Falla';

/** Prende o apaga y guarda lo que salió mal. */
function useAvisosCel() {
  const estado = useEstadoAvisos();
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { if (estado === 'apagados') prepararAvisos().catch(() => {}); }, [estado]);
  const hacer = async (f: () => Promise<void>) => {
    if (ocupado) return;
    setOcupado(true); setError('');
    try { await f(); } catch (e) { setError(mensajeError(codigoDe(e) === 'servidor' ? 'avisos_fallo' : codigoDe(e))); } finally { setOcupado(false); }
  };
  return { estado, ocupado, error, prender: () => hacer(prenderAvisos), apagar: () => hacer(apagarAvisos) };
}
const HojaIphone = ({ alCerrar }: { alCerrar: () => void }) => <Hoja titulo={T.recibirAvisos} alCerrar={alCerrar}><p>{T.avisosIphone}</p><PasosIphone conPase /></Hoja>;

/** El interruptor de los avisos, en el menú de la sala. */
export function AvisosCel() {
  const { estado, ocupado, error, prender, apagar } = useAvisosCel();
  const [pasos, setPasos] = useState(false);
  if (estado === 'no') return null;
  const texto = (sub: string) => <><span className="renglon-icono f-pregunta"><Icono de="campana" /></span><span className="renglon-texto"><b>{T.avisos}</b><small>{sub}</small></span></>;
  if (estado === 'instalar') return <>
    <Renglones><Renglon icono="campana" color="pregunta" t={T.recibirAvisos} sub={T.avisosSub} alTocar={() => setPasos(true)} /></Renglones>
    {pasos && <HojaIphone alCerrar={() => setPasos(false)} />}
  </>;
  if (estado !== 'apagados' && estado !== 'prendidos') return <Renglones><div className="renglon">{texto(estado === 'viejo' ? T.avisosViejo : T.avisosBloqueados[plataforma === 'iphone' ? 'iphone' : lugar === 'pc' ? 'pc' : yaInstalada() ? 'app' : 'web'](nombreIcono))}</div></Renglones>;
  return (
    <Renglones>
      <label className="renglon interruptor avisos-cel">
        {texto(T.avisosSub)}
        <input type="checkbox" role="switch" checked={estado === 'prendidos'} disabled={ocupado} onChange={e => void (e.target.checked ? prender() : apagar())} />
      </label>
      {error && <Falla>{error}</Falla>}
    </Renglones>
  );
}

/** En la sala de espera, para quien ya pasó el código y no quiere quedarse viendo la pantalla. */
export function AvisameCuandoEntren() {
  const { estado, ocupado, error, prender } = useAvisosCel();
  const [pasos, setPasos] = useState(false);
  if (estado === 'prendidos') return <p className="suave centrado sin-margen">{T.teAviso}</p>;
  if (estado !== 'apagados' && estado !== 'instalar') return null;
  return (
    <>
      <button type="button" className="boton oscuro" disabled={ocupado} onClick={() => (estado === 'instalar' ? setPasos(true) : void prender())}>{T.avisameEntren}</button>
      {error && <Falla centrado>{error}</Falla>}
      {pasos && <HojaIphone alCerrar={() => setPasos(false)} />}
    </>
  );
}

/** La pregunta que sale una sola vez, justo después de lanzar o contestar la primera carta. */
export function PreguntaAvisos({ rival, alCerrar }: { rival: string | null; alCerrar: () => void }) {
  const { estado, ocupado, error, prender } = useAvisosCel();
  const [pasos, setPasos] = useState(false);
  // Se cierra en cuanto contesta el permiso del celular, haya dicho sí o no.
  useEffect(() => { if (estado !== 'apagados' && estado !== 'instalar') alCerrar(); }, [estado, alCerrar]);
  if (pasos) return <HojaIphone alCerrar={alCerrar} />;
  return (
    <Hoja titulo={T.teAvisamos} sinCerrar alCerrar={alCerrar}>
      <p>{T.teAvisamosSub(rival)}</p>
      {error && <Falla>{error}</Falla>}
      <button type="button" className="boton amarillo" disabled={ocupado} onClick={() => (estado === 'instalar' ? setPasos(true) : void prender())}>{T.siAvisen}</button>
      <button type="button" className="enlace" onClick={alCerrar}>{T.ahoraNo}</button>
    </Hoja>
  );
}
