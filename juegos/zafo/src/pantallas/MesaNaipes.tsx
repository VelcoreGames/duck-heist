import { useEffect, useState } from 'react';
import { esJuego, hacenJuego, nombreEspanol, rango } from '../baraja';
import { useArrastre } from '../arrastra';
import { soltar } from '../sueltas';
import type { DeMesa } from '../mesas';
import { CartaEspanola, Cartas, Titulo } from '../piezas/Baraja';
import { Icono } from '../piezas/Icono';
import { MiMano } from '../piezas/MiMano';
import { Dorso } from '../piezas/Naipe';
import { Cara } from '../piezas/Persona';
import { U } from '../textos';
import { B, cronicaMesa } from '../textosBaraja';
import { J, iguales } from '../textosMesas';

const lista = (t?: string) => (t ?? '').split(',').filter(Boolean).map(Number);

/** Presidente: cada vez más alto, hasta quedarse sin cartas. */
export function Presidente({ d }: { d: DeMesa }) {
  const { m, mio, ocupado, hacer, nombre, tu, estado: { yo, sala: { ayuda } } } = d, { n = 0, num = null, quien = null, pila = [], cambio = [], puestos = [], limpio = null } = m.dato;
  const mia = m.turno === yo.id, mano = mio?.cartas ?? [], fuera = mio?.estado === 'salio', [van, setVan] = useState<number[]>([]);
  useEffect(() => { setVan(l => (m.turno === yo.id ? l.filter(c => mano.includes(c)) : [])); }, [m.paso]);
  const suyas = (c: number) => mano.filter(x => rango(x) === rango(c)), puede = (c: number) => (n ? rango(c) > (num ?? -1) && suyas(c).length >= n : true), nada = ayuda && mia && n > 0 && !mano.some(puede);
  // Para seguir hay que tirar justo tantas: con ayuda, al tocar una se escogen las que hacen falta.
  const tocar = (c: number) => setVan(l => {
    if (n && ayuda) return l.includes(c) ? [] : [c, ...suyas(c).filter(x => x !== c)].slice(0, n);
    if (l.includes(c)) return l.filter(x => x !== c);
    return l.length && rango(l[0]) === rango(c) ? [...l, c] : [c];
  });
  const tirar = async (l = van) => { soltar(...document.querySelectorAll('.manita [data-voy]')); const bien = await hacer('tirar', { cartas: l }); if (bien) setVan([]); return bien; };
  // Con el dedo se van juntas las escogidas, o las que hacen falta si hay ayuda.
  useArrastre([{ de: '.manita button', a: '.presidente-pano', si: mia && !fuera && !ocupado, lleva: c => (van.includes(c) ? van : n && ayuda ? [c, ...suyas(c).filter(x => x !== c)].slice(0, n) : van.length && rango(van[0]) === rango(c) ? [...van, c] : [c]), suelta: (_, _z, l) => tirar(l) }]);
  const empieza = !m.mesa.length && cambio.length > 0, mio_ = empieza ? (mio?.jugada ?? '').split('|') : [], abre = n === 0;
  const t = fuera ? J.saliste : mia ? U.teToca : U.leToca(nombre(m.turno));
  const sub = !mio?.juega ? B.entras : fuera ? J.puesto((m.dato.salieron ?? []).indexOf(yo.id), m.asientos.filter(a => a.juega).length) : mia ? (abre ? (limpio === yo.id ? J.limpio('tú') : J.abres) : nada ? J.nadaMasAlta : J.tiraMas(n, iguales(1, pila[0]))) : mio.listo ? J.pasaste : abre && limpio ? J.limpio(tu(limpio)) : undefined;
  return (
    <>
      <Titulo t={t} sub={sub} />
      <div className="pano presidente-pano">
        {abre || !pila.length ? (empieza ? <div className="cambio"><b>{J.cambio}</b>
          {mio_.length > 1 ? <><span><small>{J.cambioTu}</small><Cartas juego={m.juego} l={lista(mio_[0])} clave="recibi" ancho={44} /></span><span><small>{J.cambioDiste}</small><Cartas juego={m.juego} l={lista(mio_[1])} clave="di" ancho={44} /></span></>
            : cambio.map(c => <small key={c.de}>{J.cambioEntre(nombre(c.de), nombre(c.a), c.n)}</small>)}
        </div> : <span className="pila-vacia"><i className="hueco" /><small>{J.mesaLimpia}</small></span>)
          : <><Cartas juego={m.juego} l={pila} clave={`pila${m.mesa.length}`} de={quien ?? undefined} ancho={76} /><b className="dicho" key={m.mesa.length}>{quien === yo.id ? 'Tú' : nombre(quien)}: {iguales(pila.length, pila[0])}</b></>}
        <small className="orden">{J.orden}</small>
      </div>
      <p className="ultima-paso" role="status">{m.ultimo?.que === 'pasar' ? cronicaMesa(m.juego, m.ultimo, yo.id, nombre) : puestos[0] === yo.id && empieza ? J.eresPresidente : ''}</p>
      <div className="crece" />
      {mia && <div className="mandos">{n > 0 && <button type="button" className="boton oscuro" data-suena="paso" disabled={ocupado} onClick={() => hacer('paso')}>{J.paso}</button>}{!nada && <button type="button" className="boton amarillo" data-suena="lanza" disabled={ocupado || !van.length} onClick={() => void tirar()}>{van.length ? J.tirar(van.length, String(van[0])) : J.escogeCartas}</button>}</div>}
      {mio?.juega && !fuera && <MiMano d={d} sirve={c => mia && (!ayuda || puede(c))} elegidas={van} tocar={tocar} />}
    </>
  );
}

/** Conquián: cada quien destapa la suya, y con ella baja juego o la deja pasar. Sin ayuda nadie avisa si servía. */
export function Conquian({ d }: { d: DeMesa }) {
  const { m, mio, ocupado, hacer, no, nombre, tu, estado: { yo, sala: { ayuda } } } = d, { bajadas = {}, carta = null, de = null, origen = null, tirar = false, tapada = false } = m.dato;
  const mia = m.turno === yo.id, mano = mio?.cartas ?? [], mias = bajadas[yo.id] ?? [], [van, setVan] = useState<number[]>([]);
  useEffect(() => { setVan([]); }, [m.paso]);
  const escoge = mia && !tirar && carta !== null, sirven = ayuda && escoge ? hacenJuego(carta, mano, mias) : [], cabe = (b: number[], l = van) => escoge && esJuego([...b, ...l, carta]);
  const nada = ayuda && escoge && !sirven.length && !mias.some(b => esJuego([...b, carta])), listo = escoge && van.length > 1 && esJuego([...van, carta]);
  const t = mia ? (tapada ? J.destapa : tirar ? J.tiraUna : J.sirve) : (tapada ? J.vaADestapar : tirar ? J.tiraOtro : J.leSirve)(nombre(m.turno));
  const usar = (a?: number, l = van) => {
    if (a === undefined ? l.length < 2 || !cabe([], l) : !cabe(mias[a], l)) { no('no_es_juego', a === undefined ? '.manita' : `.mis-juegos button:nth-child(${a + 1})`); return false; }
    soltar(...document.querySelectorAll('.manita [data-voy], .conquian-sale [data-k]'));
    return hacer('usar', { cartas: l, carta, ...(a === undefined ? {} : { a }) });
  };
  const tirarla = (n: number, e?: Element) => { soltar(e); return hacer('tirar', { n }); };
  const enCual = (z: HTMLElement) => [...z.parentElement!.children].indexOf(z);
  useArrastre([
    { de: '.monton-quedan', a: '.conquian-sale', si: tapada && mia && !ocupado, nueva: true, suena: 'voltea', suelta: () => hacer('destapar') },
    { de: '.manita button', a: '.conquian-sale', si: mia && tirar && !ocupado, suelta: n => tirarla(n) },
    { de: '.manita button', a: '.conquian-sale, .mis-juegos button', si: escoge && !ocupado, lleva: c => (van.includes(c) ? van : [c]), suelta: (c, z, l) => {
      if (z.matches('.mis-juegos button')) return usar(enCual(z), l);
      // De una en una se van quedando escogidas, hasta que están las del juego.
      if (!van.includes(c)) { setVan([...van, c]); return false; }
      return usar(undefined, l);
    } },
    // La que salió también se puede llevar: a un juego de la mesa, o a la mano con las que ya escogí.
    { de: '.conquian-sale > [data-k]', a: '.mis-juegos button, .manita', si: escoge && !ocupado, suelta: (_, z) => usar(z.matches('.manita') ? undefined : enCual(z)) },
  ]);
  const juegos = (id: string, l: number[][], chica: boolean) => l.map((b, i) => <Cartas key={i} juego={m.juego} l={b} clave={`baja-${id}-${i}`} de={id} ancho={chica ? 26 : 38} chica />);
  return (
    <>
      <Titulo t={t} sub={!mio?.juega ? B.entras : !mia || tirar ? undefined : tapada ? J.destapaSub : nada ? J.sinJuego : ayuda ? J.sirveSub : J.sirveSolo} />
      <div className="pano conquian-pano">
        <button type="button" className="monton-quedan" data-suena="voltea" data-llama={(tapada && mia) || undefined} disabled={!tapada || !mia || ocupado} aria-label={tapada && mia ? J.destapa : J.quedanMonton(m.monton)} onClick={() => hacer('destapar')}><span className="mazo">{m.monton ? <Dorso /> : <i className="hueco" />}</span><small>{J.quedanMonton(m.monton)}</small></button>
        <span className="conquian-sale">{carta === null ? <i className="hueco" /> : <span data-k={carta} data-c={`sale ${m.mesa.length * 100 + carta} ${carta}`} data-de={origen === 'tiro' ? de ?? undefined : undefined}><CartaEspanola n={carta} /></span>}<small>{carta === null ? '' : origen === 'tiro' ? J.laTiro(tu(de)) : J.delMonton}</small></span>
      </div>
      <p className="ultima-paso" role="status">{cronicaMesa(m.juego, m.ultimo, yo.id, nombre)}</p>
      {m.asientos.some(a => a.id !== yo.id && bajadas[a.id]?.length) && <ul className="de-otros juegos">{m.asientos.filter(a => a.id !== yo.id && bajadas[a.id]?.length).map(a => <li key={a.id}><Cara i={d.indice(a.id)} /><span className="solo-voz">{J.susJuegos(nombre(a.id))}</span><span>{juegos(a.id, bajadas[a.id], true)}</span></li>)}</ul>}
      <div className="crece" />
      {mias.length > 0 && <div className="mis-juegos"><small>{J.tusJuegos}. {J.faltanBajar(9 - (mio?.ronda ?? 0))}</small><div>{mias.map((b, i) => {
        const si = ayuda ? cabe(b) : escoge;
        return <button key={i} type="button" data-suena="lanza" data-cabe={(ayuda && si) || undefined} disabled={!si || ocupado} aria-label={si ? J.agregarA(b.map(nombreEspanol).join(', ')) : b.map(nombreEspanol).join(', ')} onClick={() => void usar(i)}><Cartas juego={m.juego} l={b} clave={`baja-${yo.id}-${i}`} de={yo.id} ancho={38} chica />{si && <small><Icono de="mas" tam={14} />{J.agregar}</small>}</button>;
      })}</div></div>}
      {escoge && <div className="mandos"><button type="button" className={nada ? 'boton amarillo' : 'boton oscuro'} data-suena="paso" disabled={ocupado} onClick={() => hacer('paso', { carta })}>{J.noSirve}</button>{!nada && <button type="button" className="boton amarillo" data-suena="lanza" disabled={ocupado || (ayuda ? !listo : !van.length)} onClick={() => void usar()}>{(ayuda ? listo : van.length) ? J.bajar(van.length) : J.escogeJuego}</button>}</div>}
      {mio?.juega && <MiMano d={d} activa={mia && !tapada} sirve={c => mia && !tapada && (tirar || !ayuda || sirven.includes(c))} elegidas={tirar ? undefined : van} suena={tirar ? 'lanza' : 'escoge'} tocar={(c, e) => { if (tirar) void tirarla(c, e); else setVan(l => (l.includes(c) ? l.filter(x => x !== c) : [...l, c])); }} />}
    </>
  );
}
