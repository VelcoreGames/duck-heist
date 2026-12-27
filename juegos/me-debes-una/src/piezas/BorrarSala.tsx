import { useState } from 'react';
import { codigoDe, llamar } from '../nube';
import { T, mensajeError } from '../textos';
import { Hoja } from './Hoja';

/** Confirma y borra la sala para todos. `con` son los nombres de los demás. */
export function BorrarSala({ id, con, alBorrar, alCerrar }: { id: string; con: string[]; alBorrar: () => void; alCerrar: () => void }) {
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');
  const borrar = async () => {
    if (ocupado) return;
    setOcupado(true); setError('');
    try { await llamar('borrar', { p_sala: id }, { crear: false }); alBorrar(); }
    catch (e) { setError(mensajeError(codigoDe(e))); setOcupado(false); }
  };
  return (
    <Hoja titulo={T.borrarSeguro} alCerrar={alCerrar}>
      <p>{T.borrarSub(con)}</p>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="opciones"><button type="button" className="boton amarillo" onClick={alCerrar}>{T.mejorNo}</button><button type="button" className="boton rojo" disabled={ocupado} onClick={borrar}>{ocupado ? T.borrando : T.siBorrar}</button></div>
    </Hoja>
  );
}

/** El enlace "Borrar la sala" que va dentro de una sala abierta. */
export function EnlaceBorrar({ id, con, alSalir }: { id: string; con: string[]; alSalir: () => void }) {
  const [abierta, setAbierta] = useState(false);
  return <>
    <button type="button" className="enlace" onClick={() => setAbierta(true)}>{T.borrarSala}</button>
    {abierta && <BorrarSala id={id} con={con} alBorrar={alSalir} alCerrar={() => setAbierta(false)} />}
  </>;
}
