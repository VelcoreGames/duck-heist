import { useState } from 'react';
import { CARTAS } from '../cartas';
import type { DeMesa } from '../mesas';
import { Titulo } from '../piezas/Baraja';
import { Carta } from '../piezas/Carta';
import { Reverso } from '../piezas/Trazos';
import { Hoja } from '../piezas/Hoja';
import { Cara } from '../piezas/Persona';
import { U } from '../textos';
import { B } from '../textosBaraja';
import { J } from '../textosMesas';

/** Memorama con premio: cada par es un favor que alguien debe. */
export function Memorama({ d }: { d: DeMesa }) {
  const { m, mio, ocupado, hacer, nombre, tu, indice, estado: { yo } } = d, { abiertas = [], pares = [] } = m.dato, [ver, setVer] = useState<number | null>(null);
  const mia = m.turno === yo.id, x = m.ultimo, par = x?.que === 'par' ? pares.find(p => p.carta === x.naipe) : null, una = abiertas.length === 1, visto = ver === null ? null : pares.find(p => p.carta === ver);
  return (
    <>
      <Titulo t={par && !una ? J.esPar(tu(par.de)) : mia ? (una ? J.volteaOtra : J.volteaDos) : U.leToca(nombre(m.turno))} sub={!mio?.juega ? B.entras : par && !una ? `${CARTAS[par.carta].nombre}. ${J.leDebe(tu(par.debe), tu(par.de))}.` : x?.que === 'fallo' ? J.noEran : mia ? J.volteaDosSub : undefined} />
      <div className="memorama" role="group" aria-label={U.mesa}>{m.mesa.map((n, i) => {
        const p = n < 0 ? undefined : pares.find(y => y.carta === n), abierta = abiertas.includes(i + 1);
        return (
          <button key={i} type="button" data-suena="voltea" data-par={p ? true : undefined} data-abierta={abierta || undefined} disabled={ocupado || (n < 0 ? !mia : !p)} aria-label={n < 0 ? J.tapada(i + 1) : p ? `${J.verFavor}: ${CARTAS[n].nombre}` : CARTAS[n].nombre} onClick={() => (p ? setVer(n) : hacer('voltear', { i: i + 1 }))}>
            <span data-c={`memo ${i} ${n}`}>{n < 0 ? <Reverso /> : <Carta num={n} mini />}</span>
            {p && <Cara i={indice(p.de)} />}
          </button>
        );
      })}</div>
      <p className="suave centrado">{J.encontrados(pares.length)}</p>
      <div className="crece" />
      {visto && <Hoja titulo={CARTAS[visto.carta].nombre} alCerrar={() => setVer(null)}><div className="prenda"><Carta num={visto.carta} /></div><p className="centrado"><strong>{J.leDebe(tu(visto.debe), tu(visto.de))}</strong></p></Hoja>}
    </>
  );
}

/** Al cerrar, qué favores se deben. */
export function Favores({ d: { m, tu } }: { d: DeMesa }) {
  const van = m.dato.pares ?? [];
  return van.length > 0 && <><h2 className="subtitulo centrado">{J.favores}</h2><ul className="filas favores">{van.map(p => <li key={p.carta}><span className="favor-carta" aria-hidden="true"><Carta num={p.carta} mini /></span><span className="fila-texto"><b>{CARTAS[p.carta].nombre}</b><small>{J.leDebe(tu(p.debe), tu(p.de))}</small></span></li>)}</ul></>;
}
