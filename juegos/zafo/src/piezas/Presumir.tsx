import { useEffect, useState } from 'react';
import { CASA } from '../casa';
import { hacerImagen, type Presumible } from '../presumir';
import { suena } from '../sonidos';
import { modoDe } from '../textos';
import { H } from '../textosNoche';
import { Falla } from './Falla';
import { Hoja } from './Hoja';
import { Icono } from './Icono';

const NOMBRE = 'zafo.png';

/** El botón de presumir. Enseña la imagen antes de mandarla, para que se vea qué sale en ella. */
export function Presumir({ que, clase = 'boton oscuro' }: { que: Presumible; clase?: string }) {
  const [abierta, setAbierta] = useState(false);
  return <>
    <button type="button" className={`${clase} con-icono`} onClick={() => setAbierta(true)}><Icono de="compartir" />{H.presumir}</button>
    {abierta && <HojaPresumir que={que} alCerrar={() => setAbierta(false)} />}
  </>;
}

function HojaPresumir({ que, alCerrar }: { que: Presumible; alCerrar: () => void }) {
  const [va, setVa] = useState<{ url: string; archivo: File } | null>(null), [fallo, setFallo] = useState(false);
  useEffect(() => {
    let vivo = true, url = '';
    hacerImagen(que).then(b => { if (vivo) setVa({ url: url = URL.createObjectURL(b), archivo: new File([b], NOMBRE, { type: 'image/png' }) }); }).catch(() => { if (vivo) setFallo(true); });
    // Se suelta un rato después: si la cierran en cuanto la guardan, la descarga todavía la está leyendo.
    return () => { vivo = false; if (url) setTimeout(() => URL.revokeObjectURL(url), 20000); };
  }, []);
  const texto = `${que.premios ? H.enPremios : que.tipo ? H.enJuego(que.titulo, modoDe(que.tipo).t) : H.enNoche(que.titulo)} ${location.origin}${CASA}`;
  const puede = !!va && !!navigator.canShare?.({ files: [va.archivo] });
  const mandar = async () => { try { await navigator.share({ files: [va!.archivo], text: texto }); suena('copiado'); alCerrar(); } catch { /* la cerró sin mandarla */ } };
  return (
    <Hoja titulo={H.presumirTitulo} alCerrar={alCerrar}>
      {fallo ? <Falla>{H.noSalio}</Falla> : <>
        <div className="muestra">{va ? <img src={va.url} alt={H.imagenDe(que.titulo)} width={1080} height={1920} /> : <p role="status">{H.haciendo}</p>}</div>
        <div className="opciones">
          {(!va || puede) && <button type="button" className="boton amarillo con-icono" disabled={!va} onClick={mandar}><Icono de="compartir" />{H.mandar}</button>}
          {va && <a className={`boton ${puede ? 'oscuro' : 'amarillo'}`} href={va.url} download={NOMBRE}>{H.guardarImagen}</a>}
        </div>
      </>}
    </Hoja>
  );
}
