import { useState } from 'react';
import { ponerSonidos, sonidosPrendidos } from '../sonidos';
import { T } from '../textos';
import { Icono } from './Icono';

/** El interruptor de los sonidos. Se guarda en este celular. */
export function Sonidos() {
  const [si, setSi] = useState(sonidosPrendidos);
  return (
    <label className="renglon interruptor">
      <span className="renglon-icono f-reto"><Icono de={si ? 'sonido' : 'silencio'} /></span>
      <span className="renglon-texto"><b>{T.sonidos}</b>{'vibrate' in navigator && <small>{T.sonidosSub}</small>}</span>
      <input type="checkbox" role="switch" checked={si} onChange={e => { setSi(e.target.checked); ponerSonidos(e.target.checked); }} />
    </label>
  );
}
