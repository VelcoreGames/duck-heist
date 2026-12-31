import { useState } from 'react';
import { numEspanol } from '../baraja';
import type { DeMesa } from '../mesas';
import { CartaEspanola, Titulo } from '../piezas/Baraja';
import { Hoja } from '../piezas/Hoja';
import { Cara } from '../piezas/Persona';
import { B, EJEMPLOS_REGLA, RETOS, cronicaMesa } from '../textosBaraja';

/** El Rey manda: se voltea una carta y su número dice qué reto toca. */
export function ElRey({ d }: { d: DeMesa }) {
  const { m, mio, ocupado, hacer, nombre, tu, indice, estado: { yo } } = d, [rompio, setRompio] = useState(false), [regla, setRegla] = useState('');
  const mia = m.turno === yo.id, abierta = !!m.dato.abierta, carta = abierta ? m.mesa[0] : -1, num = abierta ? numEspanol(carta) : -1, reto = RETOS[num], van = m.asientos.filter(a => a.juega);
  const perdio = (quien: string | null) => void hacer('perdio', { quien });
  // Es una función y no un componente: un componente creado aquí se volvería a montar en cada actualización.
  const personas = (l: string[], escoger: (id: string) => void, suena: string) => <div className="personas" data-muchas={l.length > 4 || undefined}>{l.map(id => <button key={id} type="button" className="persona" data-suena={suena} disabled={ocupado} onClick={() => escoger(id)}><Cara nombre={nombre(id)} i={indice(id)} /><span className="nombre">{id === yo.id ? 'Yo' : nombre(id)}</span></button>)}</div>;
  return (
    <>
      {m.dato.regla && <div className="regla"><span><small>{B.laRegla} · {B.pusoRegla(tu(m.dato.regla.quien))}</small><b>{m.dato.regla.t}</b></span>{mio?.juega && <button type="button" className="chico" disabled={ocupado} onClick={() => setRompio(true)}>{B.rompio}</button>}</div>}
      <div className="rey-mesa" data-abierta={abierta || undefined}>
      <Titulo t={reto ? reto.t : mia ? B.volteaTu : B.volteaOtro(nombre(m.turno))} sub={reto ? reto.d : !mio ? B.entras : mia ? B.tocaVoltear : undefined} />
      <button type="button" className="rey-carta mazo" data-suena="voltea" data-llama={(mia && !abierta) || undefined} disabled={!mia || abierta || ocupado} aria-label={B.tocaVoltear} onClick={() => hacer('voltear')}><span data-c={`rey ${m.mano} ${carta}`}><CartaEspanola n={carta} /></span></button>
      </div>
      {!abierta && <p className="ultima-paso" role="status">{cronicaMesa(m.juego, m.ultimo, yo.id, nombre)}</p>}
      <div className="crece" />
      {abierta && !mia && <p className="suave centrado">{(num === 9 ? B.ponRegla : B.diceQuien)(nombre(m.turno))}</p>}
      {abierta && mia && (num === 9 ? (
        <form className="columna-corta" onSubmit={e => { e.preventDefault(); if (regla.trim()) void hacer('perdio', { quien: null, regla: regla.trim() }); }}>
          <label className="etiqueta">{B.escribeRegla}<input className="campo" value={regla} maxLength={60} placeholder={B.ejRegla} onChange={e => setRegla(e.target.value)} /></label>
          <div className="ejemplos">{EJEMPLOS_REGLA.map(t => <button key={t} type="button" className="chico" onClick={() => setRegla(t)}>{t}</button>)}</div>
          <button type="submit" className="boton amarillo" data-suena="lanza" disabled={ocupado || !regla.trim()}>{B.poner_}</button>
        </form>
      ) : num === 2 ? <button type="button" className="boton amarillo" data-suena="paso" disabled={ocupado} onClick={() => perdio(yo.id)}>{B.pierdesTu}</button> : <>
        <h2 className="subtitulo centrado">{num === 1 ? B.aQuien : B.quienPerdio}</h2>
        {personas(van.map(a => a.id).filter(id => num !== 1 || id !== yo.id), perdio, 'voto')}
        {num !== 1 && <button type="button" className="enlace" data-suena="paso" disabled={ocupado} onClick={() => perdio(null)}>{B.nadie}</button>}
      </>)}
      {rompio && <Hoja titulo={B.quienRompio} alCerrar={() => setRompio(false)}><p className="suave">{B.rompioSub}</p>{personas(van.map(a => a.id), id => { setRompio(false); void hacer('rompio', { quien: id }); }, 'vencida')}</Hoja>}
    </>
  );
}
