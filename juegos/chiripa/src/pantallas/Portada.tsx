import { useLayoutEffect, useRef, useState } from 'react';
import { llegaCartel, telon } from '../efectos';
import { GUIAS } from '../guia';
import { favoritos, ponFavorito } from '../gustos';
import { claveDe, guardaOpciones, guardaPartida, marcaDe, opcionesDe, partidaDe, type Guardada } from '../marcas';
import { Icono } from '../piezas/Icono';
import { Atras } from '../piezas/Renglon';
import { IconoJuego } from '../piezas/IconoJuego';
import { S, dichoOp, grupoDe, juegoDe, menosEsMejor, opDe, type Id } from '../textos';
import { G, M } from '../textosApp';
import { dichoAyuda } from '../ayuda';
import type { Op } from '../tipos';
import { Como, Datos } from './Marco';

/** Antes de empezar: qué nivel, contra quién, y cómo te ha ido. */
export function Portada({ id, empieza, alVolver }: { id: Id; empieza: (op: Op, g: Guardada | null, guia?: boolean) => void; alVolver: () => void }) {
  const j = juegoDe(id)!, [g] = useState(() => partidaDe(id)), [op, setOp] = useState(() => opDe(j, opcionesDe(id))), [como, setComo] = useState(false), [fav, setFav] = useState(() => favoritos().includes(id));
  const marca = marcaDe(claveDe(id, op), menosEsMejor(j.mide));
  const cartel = useRef<HTMLElement>(null), va = useRef(false);
  useLayoutEffect(() => llegaCartel(cartel.current?.querySelector('.cartel-fondo'), cartel.current?.querySelector(':scope > svg')), []);
  // Si mientras caen los mosaicos se regresó al menú, ya no se entra.
  const entra = (n: Element, o: Op, g: Guardada | null, guia = false) => { if (va.current) return; va.current = true; telon(grupoDe(id), () => { if (cartel.current?.isConnected) empieza(o, g, guia); }, n); };
  const jugar = (n: Element) => { guardaOpciones(id, op); guardaPartida(id, null); entra(n, op, null); };
  // La guiada es siempre en fácil y empiezas tú. Una partida a medias no se pierde: la guía sale cuando no hay otra.
  const guiada = (n: Element) => entra(n, opDe(j, { nivel: 'facil', sale: 'yo', gente: '2' }), null, true), nueva = marca.j === 0 && !g;
  const gusta = () => { ponFavorito(id, !fav); setFav(!fav); };
  return (
    <main className="pantalla clara portada">
      <header ref={cartel} data-llega="" className={`cartel g-${grupoDe(id)}`}><i className="cartel-fondo" aria-hidden="true" /><div className="cartel-arriba"><Atras nombre={S.volver} alTocar={alVolver} /><button type="button" className="redondo favorito" aria-label={M.favorito} aria-pressed={fav} data-suena="escoge" onClick={gusta}><Icono de="favorito" /></button></div><IconoJuego de={id} /><div><h1>{j.t}</h1><p>{j.sub}</p></div></header>
      <div className="columna crece cascada">
        {g && <div className="a-medias"><p><b>{S.siguen}</b>{dichoOp(j, g.op) && <small>{dichoOp(j, g.op)}</small>}</p><button type="button" className="boton amarillo" onClick={e => entra(e.currentTarget, g.op, g)}>{S.seguir}</button></div>}
        {j.ops.map(o => (
          <fieldset key={o.k}><legend>{o.t}</legend><div className="opciones juntas" data-muchas={o.l.length > 4 || undefined}>{o.l.map(([v, t, d]) => <button key={v} type="button" className="opcion" data-suena="toque" aria-pressed={op[o.k] === v} onClick={() => setOp({ ...op, [o.k]: v })}>{t}{d && <small>{d}</small>}</button>)}</div>{o.k === 'nivel' && dichoAyuda(id, op.nivel) && <p className="ayuda-nivel">{dichoAyuda(id, op.nivel)}</p>}</fieldset>
        ))}
        {GUIAS[id] && !g && <button type="button" className="aprende" data-nueva={nueva || undefined} onClick={e => guiada(e.currentTarget)}><Icono de="foco" tam={26} /><span><b>{G.aprende}</b><small>{G.aprendeSub}</small></span><Icono de="sigue" /></button>}
        {marca.j > 0 && <section aria-label={S.marcas}><h2 className="subtitulo">{S.marcas}</h2><Datos j={j} m={marca} /></section>}
        <button type="button" className="enlace con-icono" onClick={() => setComo(true)}><Icono de="libro" />{S.como}</button>
      </div>
      <div className="pie"><button type="button" className={`boton ${g ? 'blanco' : 'amarillo'}`} onClick={e => jugar(e.currentTarget)}>{g ? S.nueva : S.jugar}</button></div>
      {como && <Como j={j} alCerrar={() => setComo(false)} />}
    </main>
  );
}
