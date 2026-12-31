import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { DIBUJO_MODO, INGLESES } from '../dibujos';
import { brinca, estalla } from '../efectos';
import type { DeMesa } from '../mesas';
import { CartaInglesa, Titulo } from '../piezas/Baraja';
import { Trazos } from '../piezas/Carta';
import { Dado, Dados } from '../piezas/Dado';
import { Escoger } from '../piezas/Escoger';
import { Cara } from '../piezas/Persona';
import { useCuenta } from '../reloj';
import { suena } from '../sonidos';
import { U } from '../textos';
import { B, cronicaMesa } from '../textosBaraja';
import { CARAS_PIRINOLA, J, PALOS_EN, castigos, dados, iguales } from '../textosMesas';

/** Las filas de la pirámide, de la punta a la base: en qué lugares de la mesa va cada una. */
const PISOS = [[14], [12, 13], [9, 10, 11], [5, 6, 7, 8], [0, 1, 2, 3, 4]];
/** Cuánto vale la carta `va` (del 1 al 15). Es lo mismo que mdu_fila en la base. */
const filaDe = (va: number) => PISOS.length - PISOS.findIndex(p => p.includes(va - 1));

/** La pirámide: se aprenden las cartas, y luego se reparten castigos con la verdad o con mentiras. */
export function Piramide({ d }: { d: DeMesa }) {
  const { m, mio, ocupado, hacer, nombre, ahora, estado: { yo, sala } } = d, { va = 0, memoria = false, tiros = [] } = m.dato;
  const voy = !!mio?.juega, carta = va ? m.mesa[va - 1] : -1, t = (n: number) => castigos(n, sala.tragos), una = va ? iguales(1, carta) : '';
  const paraMi = tiros.find(x => x.a === yo.id && x.e === 'dice'), dudan = tiros.find(x => x.de === yo.id && x.e === 'duda'), ya = tiros.some(x => x.de === yo.id), falta = tiros.find(x => x.e === 'dice' || x.e === 'duda');
  // Un ratito entre carta y carta, para que alcancen a decir que la tienen.
  const espera = useCuenta(va && !falta ? new Date(m.desde).getTime() + 5000 : 0, ahora), n = va ? t(filaDe(va)) : '', puedoDar = voy && va > 0 && !ya && !paraMi && !dudan;
  const mias = mio?.cartas ?? [], tapa = memoria && !!mio?.listo;
  const titulo = !voy ? { t: va ? `Salió ${una}` : J.memoriza, sub: B.entras }
    : memoria ? { t: mio.listo ? J.yaLasSabes : J.memoriza, sub: mio.listo ? J.memorizan : J.memorizaSub }
    : paraMi ? { t: J.teDa(nombre(paraMi.de), n), sub: J.teDaSub(una) }
    : dudan ? { t: J.enseña, sub: J.enseñaSub(una) }
    : !va ? { t: J.aVoltear, sub: J.aVoltearSub }
    : puedoDar ? { t: J.tienes(una), sub: J.tienesSub }
    : { t: falta ? (falta.e === 'duda' ? J.enseñando(nombre(falta.de)) : J.esperaA(nombre(falta.a))) : `Salió ${una}`, sub: undefined };
  return (
    <>
      <Titulo {...titulo} />
      <div className="pano piramide">
        <div className="pisos">{PISOS.map((p, f) => <div key={f}>{p.map(i => <span key={i} className="piso-carta" data-va={i === va - 1 || undefined} data-c={`pir ${i} ${m.mesa[i]}`}><CartaInglesa n={m.mesa[i]} /></span>)}</div>)}</div>
        {va > 0 && !paraMi && <b className="piramide-vale">{J.valeFila(n)}</b>}
        {tiros.some(x => x.naipe != null) && <ul className="ensenadas">{tiros.filter(x => x.naipe != null).map(x => <li key={x.de} data-va={x.e === 'verdad' || undefined}><Cara nombre={nombre(x.de)} i={d.indice(x.de)} /><CartaInglesa n={x.naipe!} chica /></li>)}</ul>}
      </div>
      <p className="ultima-paso" role="status">{m.ultimo && m.ultimo.que !== 'volteo' && !paraMi ? cronicaMesa(m.juego, m.ultimo, yo.id, nombre, sala.tragos) : ''}</p>
      {paraMi && <><div className="mandos"><button type="button" className="boton verde" data-suena="voto" disabled={ocupado} onClick={() => hacer('acepto', { de: paraMi.de })}>{J.leCreo}</button><button type="button" className="boton rojo" data-suena="lanza" disabled={ocupado} onClick={() => hacer('dudo', { de: paraMi.de })}>{J.loDudo}</button></div><p className="suave centrado">{J.dobleSi}</p></>}
      {puedoDar && <Escoger d={d} de={m.asientos.filter(a => a.juega && a.id !== yo.id).map(a => a.id)} suena="lanza" alTocar={a => void hacer('dar', { a, va })} />}
      <div className="crece" />
      {voy && mias.length > 0 && <div className="mis-tapadas" role="group" aria-label={U.tuMano} data-llama={dudan ? true : undefined}>{mias.map((c, i) => (
        <button key={i} type="button" data-suena="voltea" disabled={!dudan || ocupado} aria-label={c < 0 || tapa ? J.enLugar(i + 1) : undefined} onClick={() => hacer('pruebo', { k: i + 1 })}><span data-c={`mia ${i} ${tapa ? -1 : c}`}><CartaInglesa n={tapa ? -1 : c} /></span><b>{i + 1}</b></button>
      ))}</div>}
      {voy && memoria && !mio.listo && <button type="button" className="boton amarillo" disabled={ocupado} onClick={() => hacer('listo')}>{J.yaMemorice}</button>}
      {voy && !memoria && !falta && <button type="button" className={puedoDar ? 'boton oscuro' : 'boton amarillo'} data-suena="voltea" disabled={ocupado || espera > 0} onClick={() => hacer('voltear')}>{espera > 0 ? `${va < 15 ? J.voltear : J.terminarPir} (${espera})` : va === 0 ? J.volteaPrimera : va < 15 ? J.voltear : J.terminarPir}</button>}
    </>
  );
}

const PREGUNTAS = [
  { t: J.color, sale: false, de: [['rojo', J.roja], ['negro', J.negra]] }, { t: J.mayorMenor, sale: true, de: [['mayor', J.mayor], ['menor', J.menor]] },
  { t: J.dentroFuera, sale: true, de: [['dentro', J.dentro], ['fuera', J.fuera]] }, { t: J.quePalo, sale: false, de: PALOS_EN.map((t, i) => [String(i), t]) },
];
const dichoDe = (va: number, que: string) => PREGUNTAS[va - 1]?.de.find(x => x[0] === que)?.[1] ?? '';

/** El autobús: cuatro preguntas para todos, y luego el viaje de quien falló más. */
export function Autobus({ d }: { d: DeMesa }) {
  const { m, mio, ocupado, hacer, nombre, estado: { yo, sala } } = d, { va = 1, que = 'adivinar', ult = {}, bus = null } = m.dato;
  const voy = !!mio?.juega, enBus = que === 'bus' && !!bus, mia = m.turno === yo.id, p = PREGUNTAS[Math.min(va, 4) - 1], t = castigos(va, sala.tragos), mias = mio?.cartas ?? [], mi = ult[yo.id];
  const titulo = enBus ? (mia ? { t: J.teSubes, sub: J.busSub } : { t: J.seSube(nombre(m.turno)), sub: J.busOtro(nombre(m.turno)) }) : { t: p.t, sub: !voy ? B.entras : (p.sale ? J.siFallas : J.siFallasSolo)(t) };
  const otros = m.asientos.filter(a => a.cartas.length && (enBus || a.id !== yo.id)), fallo = enBus && m.ultimo?.que === 'bus' && !m.ultimo.era;
  return (
    <>
      <Titulo {...titulo} />
      <div className="pano autobus">
        {enBus ? <>
          <div className="asientos-bus">{Array.from({ length: 6 }, (_, i) => bus.fila[i] === undefined ? <span key={i} className="hueco" /> : <span key={i} data-c={`bus ${bus.vez * 10 + i} ${bus.fila[i]}`}><CartaInglesa n={bus.fila[i]} /></span>)}</div>
          <b className="dicho" key={m.paso}>{fallo && bus.fila.length === 1 ? J.fallaBus : J.van5(bus.fila.length - 1)}</b><small className="bus-viaje"><Trazos d={DIBUJO_MODO.autobus} />{J.viaje(bus.vez + 1)}</small>
        </> : <>
          <div className="asientos-bus" data-cuatro>{Array.from({ length: 4 }, (_, i) => mias[i] === undefined ? <span key={i} className="hueco" data-va={i === mias.length || undefined} /> : <span key={i} data-c={`mia ${i} ${mias[i]}`}><CartaInglesa n={mias[i]} /></span>)}</div>
          {mi && <b className="dicho" data-mal={!mi.bien || undefined} key={va}>{mi.bien ? J.atinaste : `${J.fallaste}: ${castigos(va - 1, sala.tragos)}`}</b>}
        </>}
      </div>
      {enBus ? mia && <div className="mandos">{PREGUNTAS[1].de.map(([v, x]) => <button key={v} type="button" className="boton flecha" data-suena="escoge" disabled={ocupado} onClick={() => hacer('digo', { que: v, va })}><span aria-hidden="true">{v === 'mayor' ? '▲' : '▼'}</span>{x}</button>)}</div>
        : voy && <><div className="mandos" data-va={va}>{p.de.map(([v, x], i) => (
          <button key={v} type="button" data-suena="voto" className={`boton ${v === 'rojo' ? 'rojo' : v === 'negro' ? 'oscuro' : 'flecha'}${va === 4 ? ` f-${i % 2 ? 'rojo' : 'negro'} de-palo` : ''}`} aria-pressed={mio.jugada === v} disabled={ocupado} onClick={() => hacer('digo', { que: v, va })}>{va === 4 && <Trazos d={INGLESES[i]} />}{va === 2 && <span aria-hidden="true">{i ? '▼' : '▲'}</span>}{x}</button>
        ))}</div>{mio.listo && mio.jugada && <p className="suave centrado">{J.dijiste(dichoDe(va, mio.jugada))}</p>}</>}
      <div className="crece" />
      {otros.length > 0 && <ul className="de-otros">{otros.map(a => <li key={a.id}><Cara nombre={nombre(a.id)} i={d.indice(a.id)} /><span>{a.cartas.map((c, i) => <CartaInglesa key={i} n={c} chica />)}</span>{ult[a.id] && <b data-bien={ult[a.id].bien || undefined} role="img" aria-label={ult[a.id].bien ? J.leAtino : B.fallo}>{ult[a.id].bien ? '✓' : '✕'}</b>}</li>)}</ul>}
    </>
  );
}

/** Lo que tarda en caer la pirinola, en milisegundos. */
export const GIRA = 1700;
/** La pirinola: toma, pon o toma todo. */
export function Pirinola({ d }: { d: DeMesa }) {
  const { m, mio, ocupado, hacer, nombre, tu, ahora, estado: { yo } } = d, { centro = 0, giro = null, va = 0, tope = 0 } = m.dato, trompo = useRef<HTMLDivElement>(null);
  const cae = useCuenta(giro ? new Date(m.desde).getTime() + GIRA : 0, ahora) > 0, mia = m.turno === yo.id, antes = useRef(cae);
  useEffect(() => {
    if (antes.current && !cae && giro) { brinca(trompo.current, 1.12); suena(giro.cara === 2 ? 'fichas' : giro.cara < 2 ? 'ficha' : 'paso'); if (giro.cara === 2) estalla(trompo.current, undefined, 30); }
    antes.current = cae;
  }, [cae]);
  const t = cae ? J.girando : mio?.estado === 'salio' ? J.afuera : mia ? J.giraTu : U.leToca(nombre(m.turno));
  return (
    <>
      <Titulo t={t} sub={!mio?.juega ? B.entras : mio.estado === 'salio' && !cae ? J.seAcabaron : undefined} />
      <div className="pano pirinola-pano">
        <div ref={trompo} key={va} className="trompo" data-gira={cae || undefined}><Trazos d={DIBUJO_MODO.pirinola} /></div>
        <b className="trompo-cae" role="status">{cae || !giro ? '' : CARAS_PIRINOLA[giro.cara].t}</b>
        <small>{cae || !giro ? '' : J.leSalio(tu(giro.quien))}</small>
        <span className="centro-fichas"><small>{J.enCentro}</small><b>{cae ? '…' : J.fichasN(centro)}</b></span>
      </div>
      <p className="suave centrado">{J.giros(Math.min(va + 1, tope), tope)}</p>
      <div className="crece" />
      {mio?.juega && mio.estado !== 'salio' && <p className="mis-fichas"><small>{J.tusFichas}</small><b>{cae ? '…' : J.fichasN(mio.fichas)}</b></p>}
      {mia && <button type="button" className="boton amarillo" data-suena="moneda" disabled={ocupado || cae} onClick={() => hacer('girar')}>{J.gira}</button>}
    </>
  );
}

/** Dudo: cuántos dados hay de una cara entre todos. */
export function Dudo({ d }: { d: DeMesa }) {
  const { m, mio, ocupado, hacer, nombre, tu, estado: { yo } } = d, { n = null, cara = null, quien = null, abierto = null } = m.dato;
  const mia = m.turno === yo.id && !abierto, total = m.asientos.reduce((s, a) => s + (a.juega ? a.n : 0), 0), abre = n === null || cara === null;
  const minimo = (): [number, number] => (abre ? [1, 2] : cara < 6 ? [n, cara + 1] : [Math.min(n + 1, total), 2]);
  const [digo, setDigo] = useState(minimo), [k, c] = digo;
  useEffect(() => { setDigo(minimo()); }, [m.paso]);
  const sube = abre || k > n || (k === n && c > cara), van = m.asientos.filter(a => a.juega && a.estado !== 'salio').length, fuera = mio?.estado === 'salio';
  const titulo = abierto ? { t: J.hubo(abierto.hubo, abierto.cara), sub: J.pierdeDado(tu(abierto.pierde)) }
    : abre ? { t: mia ? J.abreTu : J.abreOtro(nombre(m.turno)), sub: fuera ? J.sinDados : !mio?.juega ? B.entras : J.enTotal(total) }
    : { t: J.dijo(tu(quien), dados(n, cara)), sub: fuera ? J.sinDados : mia ? J.subeODuda : U.leToca(nombre(m.turno)) };
  return (
    <>
      <Titulo {...titulo} />
      <div className="pano dudo-pano">
        {abierto ? <TodosLosDados d={d} /> : abre ? <span className="cubilete"><Trazos d={DIBUJO_MODO.dudo} /></span> : <span className="puja" key={m.paso}><b>{n}</b><i aria-hidden="true">×</i><Dado n={cara} /></span>}
        {!abierto && !abre && <small>{J.enTotal(total)}</small>}
      </div>
      {!abierto && mia && <div className="pujar">
        <div className="cuantos" role="group" aria-label={J.cuantos}><button type="button" className="redondo" aria-label={J.menosN} disabled={k <= 1} onClick={() => setDigo([k - 1, c])}>−</button><b aria-live="polite">{k}</b><button type="button" className="redondo" aria-label={J.masN} disabled={k >= total} onClick={() => setDigo([k + 1, c])}>+</button></div>
        <div className="caras" role="group" aria-label={J.deCual}>{[2, 3, 4, 5, 6].map(x => <button key={x} type="button" data-suena="escoge" aria-pressed={x === c} aria-label={J.cara(x)} onClick={() => setDigo([k, x])}><Dado n={x} /></button>)}</div>
        <div className="mandos">{!abre && <button type="button" className="boton rojo" data-suena="lanza" disabled={ocupado} onClick={() => hacer('dudar')}>{J.dudo}</button>}<button type="button" className="boton amarillo" data-suena="ficha" disabled={ocupado || !sube} onClick={() => hacer('pujar', { n: k, cara: c })}>{J.digo(k, c)}</button></div>
      </div>}
      <div className="crece" />
      {!abierto && !!mio?.cartas.length && <div className="mis-dados"><small>{J.tusDados}</small><Dados l={mio.cartas} cara={cara} /></div>}
      {abierto && mio?.juega && van > 1 && <button type="button" className="boton amarillo" data-suena="baraja" disabled={ocupado} onClick={() => hacer('otra')}>{J.otra}</button>}
    </>
  );
}
/** Al dudar se destapan los de todos. */
export function TodosLosDados({ d: { m, nombre, indice, estado: { yo } } }: { d: DeMesa }) {
  const a = m.dato.abierto;
  return a && <ul className="destapados">{m.asientos.filter(s => a.dados[s.id]).map((s, i) => <li key={s.id} style={{ '--f': i } as CSSProperties} data-pierde={s.id === a.pierde || undefined}><Cara nombre={nombre(s.id)} i={indice(s.id)} /><span className="solo-voz">{s.id === yo.id ? 'Tú' : nombre(s.id)}</span><Dados l={a.dados[s.id]} cara={a.cara} /></li>)}</ul>;
}
