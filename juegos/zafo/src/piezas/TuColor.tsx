import { useState } from 'react';
import { COLORES, repartirColores } from '../colores';
import { caraGuardada } from '../gustos';
import { ponerColor, useMiColor } from '../miColor';
import { suena } from '../sonidos';
import { H } from '../textosNoche';
import type { Estado } from '../tipos';
import { Hoja } from './Hoja';
import { Cara } from './Persona';
import { Renglon } from './Renglon';

/** Los doce colores, con sus nombres. En una sala dice si alguien llegó antes con el mío y cuál me toca. */
export function Colores({ estado }: { estado?: Estado }) {
  const va = useMiColor();
  const yo = estado ? estado.jugadores.findIndex(j => j.id === estado.yo.id) : -1, van = yo < 0 ? [] : repartirColores(estado!.jugadores.map((j, i) => (i === yo ? { ...j, color: va } : j)));
  const quien = va !== null && yo >= 0 && van[yo] !== va ? estado!.jugadores[van.indexOf(va)]?.nombre : undefined;
  return <>
    <div className="colores-mios" role="group" aria-label={H.tuColor}>{COLORES.map((c, n) => (
      <button key={c.t} type="button" data-suena="" aria-pressed={n === va} onClick={() => { ponerColor(n); suena('ficha'); }}><i style={{ background: c.c }} /><span>{c.t}</span></button>
    ))}</div>
    <p className="suave centrado" role="status">{quien ? H.colorDeOtra(quien, COLORES[va!].t, COLORES[van[yo]].t) : va === null ? H.sinColor : H.tuColorSub}</p>
  </>;
}

/** El renglón de los ajustes. */
export function TuColor({ estado }: { estado?: Estado }) {
  const [abierta, setAbierta] = useState(false), va = useMiColor(), i = estado ? estado.jugadores.findIndex(j => j.id === estado.yo.id) : 0;
  const cara = estado ? undefined : caraGuardada();
  return <>
    <Renglon icono={<Cara i={i} cual={cara} color={estado ? undefined : va ?? undefined} />} t={H.tuColor} sub={va === null ? H.escogeColor : `${COLORES[va].t}. ${H.tuColorCorto}`} alTocar={() => setAbierta(true)} />
    {abierta && <Hoja titulo={H.tuColor} alCerrar={() => setAbierta(false)}>
      <div className="asi-te-ven"><Cara key={va} i={i} cual={cara} color={estado ? undefined : va ?? undefined} grande /></div>
      <Colores estado={estado} />
    </Hoja>}
  </>;
}
