import { useState } from 'react';
import { sincroniza } from '../cuenta';
import { ESTILOS, cambiaGustos, gustos } from '../gustos';
import { suena } from '../sonidos';
import { T } from '../textosApp';

/** Tu color: con ese sales en todos los juegos. Se ve al momento, hasta a media partida. */
export function TuColor() {
  const [v, setV] = useState(gustos().fichas ?? ''), q = ESTILOS.fichas;
  const pon = (x: string) => { cambiaGustos({ fichas: x || undefined }); setV(x); suena('ficha'); void sincroniza(); };
  return (
    <div className="renglon tu-color" role="group" aria-label={q.t}>
      <span className="renglon-icono" data-fichas={v || 'amarillo'} style={{ background: 'var(--tu)' }} />
      <span className="renglon-texto"><b>{q.t}: {q.l.find(x => x[0] === v)?.[1].toLowerCase()}</b><small>{T.tuColorSub}</small></span>
      <div>{q.l.map(([x, t]) => <button key={x} type="button" data-suena="" data-fichas={x || 'amarillo'} aria-label={t} aria-pressed={v === x} onClick={() => pon(x)}><i /></button>)}</div>
    </div>
  );
}
