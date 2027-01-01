import { useState } from 'react';
import { CARAS } from '../dibujos/caras';
import { H } from '../textosNoche';
import { Hoja } from './Hoja';
import { Icono } from './Icono';
import { Cara } from './Persona';

/** Todas las caras. Las que ya trae alguien de la sala salen apagadas. `i`: el lugar de quien escoge, para verlas con su color. */
export function HojaCaras({ va, i, ocupadas = [], escoger, alCerrar }: { va: number; i: number; ocupadas?: number[]; escoger: (n: number) => void; alCerrar: () => void }) {
  return (
    <Hoja titulo={H.escogeCara} alCerrar={alCerrar}>
      <div className="muchas-caras">{CARAS.map((c, n) => {
        const no = n !== va && ocupadas.includes(n);
        return <button key={c.t} type="button" data-suena="escoge" aria-pressed={n === va} aria-label={no ? H.ocupada(c.t) : c.t} disabled={no} onClick={() => { escoger(n); alCerrar(); }}><Cara i={i} cual={n} grande /></button>;
      })}</div>
    </Hoja>
  );
}

/** Mi cara con un lápiz: se toca para cambiarla. */
export function BotonCara({ va, i = 0, ocupadas, escoger }: { va: number; i?: number; ocupadas?: number[]; escoger: (n: number) => void }) {
  const [abierta, setAbierta] = useState(false);
  return <>
    <button type="button" className="boton-cara" aria-haspopup="dialog" aria-label={`${H.cambiarCara}: ${CARAS[va]?.t ?? ''}`} onClick={() => setAbierta(true)}><Cara key={va} i={i} cual={va} /><span className="boton-cara-lapiz"><Icono de="lapiz" tam={12} /></span></button>
    {abierta && <HojaCaras va={va} i={i} ocupadas={ocupadas} escoger={escoger} alCerrar={() => setAbierta(false)} />}
  </>;
}
