import { useState } from 'react';
import { CARAS } from '../dibujos/caras';
import { useMiColor } from '../miColor';
import { H } from '../textosNoche';
import type { Estado } from '../tipos';
import { Hoja } from './Hoja';
import { Icono } from './Icono';
import { Cara } from './Persona';
import { Colores } from './TuColor';

/** Todas las caras. Las que ya trae alguien de la sala salen apagadas. `i`: el lugar de quien escoge, para verlas con su color. `mia`: es la mía, así que también se escoge el color; con la sala, el que de verdad me toca ahí. */
export function HojaCaras({ va, i, ocupadas = [], mia, escoger, alCerrar }: { va: number; i: number; ocupadas?: number[]; mia?: Estado | true; escoger: (n: number) => void; alCerrar: () => void }) {
  const color = useSuColor(mia);
  return (
    <Hoja titulo={mia ? H.asiTeVen : H.escogeCara} alCerrar={alCerrar}>
      {mia && <Colores estado={mia === true ? undefined : mia} />}
      <div className="muchas-caras">{CARAS.map((c, n) => {
        const no = n !== va && ocupadas.includes(n);
        return <button key={c.t} type="button" data-suena="escoge" aria-pressed={n === va} aria-label={no ? H.ocupada(c.t) : c.t} disabled={no} onClick={() => { escoger(n); alCerrar(); }}><Cara i={i} cual={n} color={color} grande /></button>;
      })}</div>
    </Hoja>
  );
}
/** Fuera de una sala mi cara va con mi color favorito. Adentro, con el que me toca en mi lugar. */
function useSuColor(mia?: Estado | true) { const va = useMiColor(); return mia === true ? va ?? undefined : undefined; }

/** Mi cara con un lápiz: se toca para cambiarla. */
export function BotonCara({ va, i = 0, ocupadas, mia, escoger }: { va: number; i?: number; ocupadas?: number[]; mia?: Estado | true; escoger: (n: number) => void }) {
  const [abierta, setAbierta] = useState(false), color = useSuColor(mia);
  return <>
    <button type="button" className="boton-cara" aria-haspopup="dialog" aria-label={`${mia ? H.cambiarLoTuyo : H.cambiarCara}: ${CARAS[va]?.t ?? ''}`} onClick={() => setAbierta(true)}><Cara key={va} i={i} cual={va} color={color} /><span className="boton-cara-lapiz"><Icono de="lapiz" tam={12} /></span></button>
    {abierta && <HojaCaras va={va} i={i} ocupadas={ocupadas} mia={mia} escoger={escoger} alCerrar={() => setAbierta(false)} />}
  </>;
}
