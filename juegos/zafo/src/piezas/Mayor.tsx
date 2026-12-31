import { M } from '../textosNuevos';
import { soyMayor } from '../mayor';

/** La pregunta de antes de lo que es solo para adultos. */
export const Mayor = ({ que, si, no, ocupado = false }: { que: string; si: () => void; no: () => void; ocupado?: boolean }) => <>
  <p><b>{M.edad}</b></p>
  <p>{que}</p>
  <div className="dos-botones"><button type="button" className="boton oscuro" disabled={ocupado} onClick={no}>{M.noSoy}</button><button type="button" className="boton amarillo" disabled={ocupado} onClick={() => { soyMayor(); si(); }}>{M.soyMayor}</button></div>
</>;
