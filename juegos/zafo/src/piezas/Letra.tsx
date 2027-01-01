import { useState } from 'react';
import { letraGrande, ponerLetra } from '../gustos';
import { A } from '../textosAjustes';
import { Icono } from './Icono';

/** El interruptor de la letra grande. Se guarda en el aparato. */
export function LetraGrande() {
  const [si, setSi] = useState(letraGrande);
  return (
    <label className="renglon interruptor">
      <span className="renglon-icono f-loteria"><Icono de="letra" /></span>
      <span className="renglon-texto"><b>{A.letra}</b><small>{A.letraSub}</small></span>
      <input type="checkbox" role="switch" checked={si} onChange={e => { setSi(e.target.checked); ponerLetra(e.target.checked); }} />
    </label>
  );
}
