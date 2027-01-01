import { useState } from 'react';
import { apuntar, noGusta } from '../noGusta';
import { suena } from '../sonidos';
import { F } from '../textosFamilia';
import { Icono } from './Icono';

/** "Esta no me gustó": con un toque ya no sale. Otro toque la perdona. */
export function NoGusta({ de, num }: { de: 'tarjeta' | 'carta'; num: number }) {
  const [si, setSi] = useState(() => noGusta(de, num));
  return <button type="button" className="no-gusta" data-suena="" aria-pressed={si} aria-label={F.noGustoVoz} onClick={() => { apuntar(de, num, !si); setSi(!si); suena(si ? 'prende' : 'apaga'); }}><Icono de="noGusta" tam={18} />{si ? F.yaNoSale : F.noGusto}</button>;
}
