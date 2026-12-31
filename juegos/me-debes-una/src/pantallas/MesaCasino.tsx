import type { ReactNode } from 'react';
import { ESCALONES, cobraria, cuanto, vale } from '../baraja';
import { faltanDe, type DeMesa } from '../mesas';
import { Apuesta, CartaDe, Cartas, Pila, Titulo } from '../piezas/Baraja';
import { Icono } from '../piezas/Icono';
import { R } from '../textos';
import { B } from '../textosBaraja';

/** La primera parte de cada mano: cuánto apuesta cada quien. */
export function Apostar({ d, valor, puede, arriba, titulo = B.apuesta, nota }: { d: DeMesa; valor?: Record<string, unknown>; puede?: boolean; arriba?: ReactNode; titulo?: string; nota?: string }) {
  const { m, mio, ocupado, hacer } = d, faltan = faltanDe(d);
  if (!mio?.juega) return <><Titulo t={titulo} sub={B.entras} />{arriba}</>;
  return (
    <>
      <Titulo t={mio.listo ? B.apostaste(mio.apuesta) : titulo} sub={mio.listo && faltan.length ? R.faltan(faltan) : mio.fiado ? B.meFio(mio.fiado) : m.mano === 1 ? B.deMentiras : undefined} />
      {arriba}
      {arriba && <div className="crece" />}
      <Apuesta sola={!arriba} tengo={mio.fichas} puesta={mio.apuesta} listo={mio.listo} ocupado={ocupado} puede={puede} nota={nota} apostar={n => void hacer('apostar', { ...valor, n })} />
    </>
  );
}

/** Veintiuna y Siete y media: cada quien contra la casa. */
export function Casa({ d }: { d: DeMesa }) {
  const { m, mio, ocupado, hacer } = d, siete = m.juego === 'siete', faltan = faltanDe(d);
  if (m.fase === 'apostar') return <Apostar d={d} />;
  const voy = mio?.juega, v = mio ? vale(m.juego, mio.cartas) : 0, lleno = v === (siete ? 15 : 21), casa = vale(m.juego, m.mesa);
  const t = !mio || !voy ? B.casa : mio.estado === 'paso' ? B.tePasaste : lleno ? (siete ? B.sieteYMedia : B.veintiuna) : mio.listo ? B.plantado : B.pidesOPlantas;
  return (
    <>
      <Titulo t={t} sub={!voy ? B.entras : mio?.listo && faltan.length ? R.faltan(faltan) : undefined} />
      <div className="pano">
        <span className="pano-t">{B.casa}{casa > 0 && <small>{cuanto(m.juego, casa)}</small>}</span>
        <Cartas juego={m.juego} l={m.mesa} clave="casa" ancho={64} />
        {mio && voy && <>
          <span className="bote"><Pila n={mio.apuesta} /><b>{mio.apuesta}</b></span>
          <Cartas juego={m.juego} l={mio.cartas} clave="mia" ancho={mio.cartas.length > 4 ? 68 : 86} />
          <span className="pano-t mia">{B.tuMano}<b key={v} className="vale" data-tono={mio.estado === 'paso' ? 'mal' : lleno ? 'bien' : undefined}>{cuanto(m.juego, v)}</b></span>
        </>}
      </div>
      <div className="crece" />
      {mio && voy && !mio.listo && <div className="mandos" data-tres={(!siete && mio.cartas.length === 2 && mio.fichas >= mio.apuesta) || undefined}>
        <button type="button" className="boton amarillo" data-suena="saca" disabled={ocupado} onClick={() => hacer('pedir')}>{B.pedir}</button>
        <button type="button" className="boton verde" data-suena="va" disabled={ocupado} onClick={() => hacer('plantarse')}>{B.plantarse}</button>
        {!siete && mio.cartas.length === 2 && mio.fichas >= mio.apuesta && <button type="button" className="boton oscuro" data-suena="ficha" disabled={ocupado} onClick={() => hacer('doblar')}>{B.doblar} +{mio.apuesta}</button>}
      </div>}
    </>
  );
}

/** Mayor o menor: todos ven la misma carta y suben la misma escalera, hasta que fallen o se planten. */
export function Escalera({ d }: { d: DeMesa }) {
  const { m, mio, ocupado, hacer } = d, faltan = faltanDe(d), va = m.dato.va ?? 0;
  if (m.fase === 'apostar') return <Apostar d={d} />;
  const vivo = mio?.juega && mio.estado === null, arriba = m.mesa.length - 1, llevo = cobraria(mio?.apuesta ?? 0, va);
  const t = !mio?.juega ? B.laSiguiente : mio.estado === 'perdio' ? B.yaPerdiste : mio.estado === 'planto' ? B.cobraste(mio.apuesta + (mio.gana ?? 0)) : mio.listo ? B.sigueViva : B.laSiguiente;
  return (
    <>
      <Titulo t={t} sub={!mio?.juega ? B.entras : (mio.listo || !vivo) && faltan.length ? R.faltan(faltan) : undefined} />
      <ol className="escalera" aria-label={B.aciertos(va)}>{ESCALONES.map((x, i) => (
        <li key={x} data-va={va === i + 1 || undefined} data-ya={va > i + 1 || undefined} data-vivo={vivo || undefined}><b>{B.veces(x)}</b>{mio?.juega && <small>{cobraria(mio.apuesta, i + 1)}</small>}</li>
      ))}</ol>
      <div className="pano mayor-pano">
        <span className="mayor-antes">{m.mesa.slice(Math.max(0, arriba - 3), arriba).map((n, i) => <CartaDe key={`${i} ${n}`} juego={m.juego} n={n} chica />)}</span>
        <span className="mayor-carta" key={arriba} data-c={`mesa ${arriba} ${m.mesa[arriba]}`}><CartaDe juego={m.juego} n={m.mesa[arriba]} /></span>
      </div>
      <div className="crece" />
      {vivo && <div className="mandos">
        {(['menor', 'mayor'] as const).map(q => <button key={q} type="button" className="boton flecha" data-suena="voto" aria-pressed={mio.jugada === q} disabled={ocupado} onClick={() => hacer(q, { va })}><Icono de={q === 'mayor' ? 'sube' : 'bajar'} tam={26} />{B[q]}</button>)}
        {va > 0 && <button type="button" className="boton verde ancho" data-suena="fichas" aria-pressed={mio.jugada === 'planto'} disabled={ocupado} onClick={() => hacer('planto', { va })}>{B.cobro(llevo)}</button>}
      </div>}
    </>
  );
}
