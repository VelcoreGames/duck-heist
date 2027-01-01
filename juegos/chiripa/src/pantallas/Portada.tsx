import { useState } from 'react';
import { DIBUJO } from '../dibujos/juegos';
import { claveDe, guardaOpciones, guardaPartida, marcaDe, opcionesDe, partidaDe, type Guardada } from '../marcas';
import { Icono } from '../piezas/Icono';
import { Atras } from '../piezas/Renglon';
import { Trazos } from '../piezas/Trazos';
import { S, dichoOp, grupoDe, juegoDe, menosEsMejor, opDe, opLimpia, type Id } from '../textos';
import type { Op } from '../tipos';
import { Como, Datos } from './Marco';

/** Antes de empezar: qué nivel, contra quién, y cómo te ha ido. */
export function Portada({ id, empieza, alVolver }: { id: Id; empieza: (op: Op, g: Guardada | null) => void; alVolver: () => void }) {
  const j = juegoDe(id)!, [g, setG] = useState(() => partidaDe(id)), [op, setOp] = useState(() => opDe(j, opcionesDe(id))), [como, setComo] = useState(false);
  const limpia = opLimpia(j, op), marca = marcaDe(claveDe(id, limpia), menosEsMejor(j.mide));
  const jugar = () => { guardaOpciones(id, op); setG(null); guardaPartida(id, null); empieza(limpia, null); };
  return (
    <main className="pantalla clara portada">
      <header className={`cartel g-${grupoDe(id)}`}><Atras nombre={S.volver} alTocar={alVolver} /><Trazos d={DIBUJO[id]} /><div><h1>{j.t}</h1><p>{j.sub}</p></div></header>
      <div className="columna crece cascada">
        {g && <div className="a-medias"><p><b>{S.siguen}</b>{dichoOp(j, g.op) && <small>{dichoOp(j, g.op)}</small>}</p><button type="button" className="boton amarillo" onClick={() => empieza(g.op, g)}>{S.seguir}</button></div>}
        {j.ops.filter(o => !o.si || o.si(op)).map(o => (
          <fieldset key={o.k}><legend>{o.t}</legend><div className="opciones juntas" data-muchas={o.l.length > 4 || undefined}>{o.l.map(([v, t]) => <button key={v} type="button" className="opcion" data-suena="toque" aria-pressed={op[o.k] === v} onClick={() => setOp({ ...op, [o.k]: v })}>{t}</button>)}</div></fieldset>
        ))}
        {op.con !== 'dos' && marca.j > 0 && <section aria-label={S.marcas}><h2 className="subtitulo">{S.marcas}</h2><Datos j={j} m={marca} /></section>}
        <button type="button" className="enlace con-icono" onClick={() => setComo(true)}><Icono de="libro" />{S.como}</button>
      </div>
      <div className="pie"><button type="button" className={`boton ${g ? 'blanco' : 'amarillo'}`} onClick={jugar}>{g ? S.nueva : S.jugar}</button></div>
      {como && <Como j={j} alCerrar={() => setComo(false)} />}
    </main>
  );
}
