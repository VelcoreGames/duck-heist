import { useState } from 'react';
import { DORSOS, dorsoGuardado, ponerDorso } from '../gustos';
import { suena } from '../sonidos';
import { G } from '../textosGente';
import { Dorso } from './Naipe';
import { Hoja } from './Hoja';
import { Renglon } from './Renglon';

/** El renglón para escoger el dorso. Se guarda en el aparato: los demás ven el suyo. */
export function TuDorso() {
  const [abierta, setAbierta] = useState(false), [va, setVa] = useState(dorsoGuardado);
  return <>
    <Renglon icono={<span className="muestra-dorso"><Dorso /></span>} t={G.dorso} sub={`${G.dorsos[va]}. ${G.dorsoSub}.`} alTocar={() => setAbierta(true)} />
    {abierta && <Hoja titulo={G.dorso} alCerrar={() => setAbierta(false)}>
      <div className="dorsos">{DORSOS.map(d => <button key={d} type="button" data-suena="" data-dorso={d} aria-pressed={d === va} onClick={() => { ponerDorso(d); setVa(d); suena('voltea'); }}><Dorso /><b>{G.dorsos[d]}</b></button>)}</div>
    </Hoja>}
  </>;
}
