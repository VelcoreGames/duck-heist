import { useState } from 'react';
import { codigoDe, llamar } from '../nube';
import { T, mensajeError } from '../textos';
import { Hoja } from './Hoja';
import { Falla } from './Falla';

/** Confirma y borra la sala para todos. `con` son los nombres de los demás. */
export function BorrarSala({ id, nombre, con, alBorrar, alCerrar }: { id: string; nombre: string | null; con: string[]; alBorrar: () => void; alCerrar: () => void }) {
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');
  const borrar = async () => {
    if (ocupado) return;
    setOcupado(true); setError('');
    try { await llamar('borrar', { p_sala: id }, { crear: false }); alBorrar(); }
    catch (e) { setError(mensajeError(codigoDe(e))); setOcupado(false); }
  };
  return (
    <Hoja titulo={T.borrarSeguro(nombre)} alCerrar={alCerrar}>
      <p>{T.borrarSub(con)}</p>
      {error && <Falla>{error}</Falla>}
      <div className="opciones"><button type="button" className="boton amarillo" onClick={alCerrar}>{T.mejorNo}</button><button type="button" className="boton rojo" disabled={ocupado} onClick={borrar}>{ocupado ? T.borrando : T.siBorrar}</button></div>
    </Hoja>
  );
}
