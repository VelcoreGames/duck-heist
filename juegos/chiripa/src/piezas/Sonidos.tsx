import { useState } from 'react';
import { vibra } from '../reloj';
import { ponerSonidos, sonidosPrendidos } from '../sonidos';
import { T } from '../textosApp';
import { Icono } from './Icono';

/** El interruptor de los sonidos. Se guarda en el aparato. */
export function Sonidos() {
  const [si, setSi] = useState(sonidosPrendidos);
  return (
    <label className="renglon interruptor">
      <span className="renglon-icono f-reto"><Icono de={si ? 'sonido' : 'silencio'} /></span>
      <span className="renglon-texto"><b>{T.sonidos}</b>{vibra && <small>{T.sonidosSub}</small>}</span>
      <input type="checkbox" role="switch" checked={si} onChange={e => { setSi(e.target.checked); ponerSonidos(e.target.checked); }} />
    </label>
  );
}
