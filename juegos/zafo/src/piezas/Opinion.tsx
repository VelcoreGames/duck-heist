import { useState } from 'react';
import { codigoDe, llamar } from '../nube';
import { coloresDe, estalla } from '../efectos';
import { A } from '../textosAjustes';
import { esCaliente, mensajeError, modoDe } from '../textos';
import type { Tipo } from '../tipos';
import { VERSION } from '../version';
import { Falla } from './Falla';
import { Hoja } from './Hoja';
import { Icono, type NombreIcono } from './Icono';
import { Renglon } from './Renglon';

const CARAS: NombreIcono[] = ['caraMal', 'caraRegular', 'cara'];

/** El renglón para mandar una opinión. Con `tipo` es de ese juego; de los calientes no se dice cuál. */
export function TuOpinion({ tipo = null, deJuego = false }: { tipo?: Tipo | null; /** Preguntar por el juego que acaban de jugar. */ deJuego?: boolean }) {
  const [abierta, setAbierta] = useState(false), cual = tipo && !esCaliente(tipo) ? tipo : null;
  return <>
    <Renglon icono="cara" color="frase" t={deJuego && cual ? A.opinionDe(modoDe(cual).t) : A.opinion} sub={A.opinionSub} alTocar={() => setAbierta(true)} />
    {abierta && <HojaOpinion tipo={cual} titulo={cual ? A.opinionDe(modoDe(cual).t) : A.queTal} alCerrar={() => setAbierta(false)} />}
  </>;
}

/** Una cara y, si quiere, unas palabras. Llega sin nombre. */
function HojaOpinion({ tipo, titulo, alCerrar }: { tipo: Tipo | null; titulo: string; alCerrar: () => void }) {
  const [cara, setCara] = useState(0), [texto, setTexto] = useState(''), [error, setError] = useState(''), [ocupado, setOcupado] = useState(false), [ya, setYa] = useState(false);
  const mandar = async () => {
    if (ocupado) return;
    setOcupado(true); setError('');
    try { await llamar('opinar', { p_cara: cara, p_texto: texto.trim(), p_tipo: tipo, p_version: VERSION }); setYa(true); }
    catch (e) { setError(mensajeError(codigoDe(e))); }
    finally { setOcupado(false); }
  };
  if (ya) return <Hoja titulo={A.gracias} alCerrar={alCerrar}><p role="status">{A.graciasSub}</p><button type="button" className="boton amarillo" onClick={alCerrar}>{A.listo}</button></Hoja>;
  return (
    <Hoja titulo={titulo} alCerrar={alCerrar}>
      <div className="tercia caras-opinion" role="group" aria-label={titulo}>{CARAS.map((c, i) => <button key={c} type="button" className="persona" data-suena="voto" aria-pressed={cara === i + 1} onClick={e => { estalla(e.currentTarget, coloresDe(e.currentTarget), 9); setCara(i + 1); }}><Icono de={c} tam={44} /><span>{A.caras[i]}</span></button>)}</div>
      <label className="etiqueta">{A.cuentanos}<textarea className="campo largo" rows={4} maxLength={500} value={texto} placeholder={A.cuentanosEj} onChange={e => setTexto(e.target.value)} /></label>
      <p className="suave">{A.sinNombre} <a href={`mailto:${A.correo}`}>{A.correo}</a>.</p>
      {error && <Falla>{error}</Falla>}
      <button type="button" className="boton amarillo" disabled={!cara || ocupado} onClick={() => void mandar()}>{!cara ? A.escogeCara : ocupado ? A.mandando : A.mandar}</button>
    </Hoja>
  );
}
