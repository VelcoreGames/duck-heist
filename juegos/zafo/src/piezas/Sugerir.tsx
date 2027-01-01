import { useMemo, useState } from 'react';
import { brinca, recordarIcono } from '../efectos';
import { cambiarFavorito, esFavorito, favoritos, guardarGusto, gustoGuardado, ultimos, type Ambiente } from '../gustos';
import { suena } from '../sonidos';
import { sugerencias } from '../sugerir';
import { comoVa, modoDe } from '../textos';
import { H } from '../textosNoche';
import type { Tipo } from '../tipos';
import { IconoModo } from './Trazos';
import { Icono } from './Icono';

/** La estrella de favoritos. */
export function Estrella({ tipo }: { tipo: Tipo }) {
  const [si, setSi] = useState(() => esFavorito(tipo));
  return <button type="button" className="favorita" data-suena="" aria-pressed={si} aria-label={si ? H.noFavorito : H.favorito} onClick={e => { const queda = cambiarFavorito(tipo); setSi(queda); suena(queda ? 'prende' : 'apaga'); brinca(e.currentTarget.firstElementChild); }}><svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M12 2.800 14.800 8.900 21.500 9.700 16.500 14.200 17.900 20.800 12 17.500 6.100 20.800 7.500 14.200 2.500 9.700 9.200 8.900Z" /></svg></button>;
}

/** ¿Qué jugamos?: propone un juego según cuántos son y el ambiente. `son` y `pareja` ya se saben dentro de una sala. */
export function Sugerir({ son, pareja = false, escoger, noSePuede }: { son?: number; pareja?: boolean; escoger: (t: Tipo) => void; noSePuede: (t: Tipo) => string }) {
  const [abierta, setAbierta] = useState(false);
  const [gusto, setGusto] = useState(() => { const g = gustoGuardado(); return { gente: son ?? g.gente, ambiente: pareja ? 'pareja' as const : son && g.ambiente === 'pareja' ? 'fiesta' as const : g.ambiente }; });
  const [va, setVa] = useState(0);
  const gente = gusto.ambiente === 'pareja' ? 2 : son ?? gusto.gente;
  // El orden se sortea una vez por cada cambio: "Otro" va bajando por la lista y nunca repite hasta que se acaba.
  const lista = useMemo(() => sugerencias({ gente, ambiente: gusto.ambiente, favoritos: favoritos(), ultimos: ultimos(), sirve: t => !noSePuede(t) }), [gente, gusto.ambiente, abierta]);
  const cambia = (g: Partial<typeof gusto>) => { const n = { ...gusto, ...g }; setGusto(n); setVa(0); if (!son) guardarGusto(n); };
  const toca = lista[va % Math.max(lista.length, 1)];
  const ambientes = (Object.keys(H.ambientes) as Ambiente[]).filter(a => !son || (a === 'pareja') === pareja || (pareja && a !== 'fiesta'));

  if (!abierta) return <button type="button" className="sugerir" onClick={() => setAbierta(true)}><Dado /><span><b>{H.queJugamos}</b><small>{son ? H.queJugamosSala : H.queJugamosSub}</small></span><Icono de="sigue" /></button>;
  return (
    <section className="sugerir-abierta" aria-label={H.queJugamos}>
      <h2 className="subtitulo">{H.queJugamos}</h2>
      {ambientes.length > 1 && <div className="opciones" role="group" aria-label={H.comoViene}>{ambientes.map(a => <button key={a} type="button" className="opcion" aria-pressed={gusto.ambiente === a} onClick={() => cambia({ ambiente: a })}>{H.ambientes[a]}</button>)}</div>}
      {!son && gusto.ambiente !== 'pareja' && <div className="cuantas" role="group" aria-label={H.cuantos}>
        <span>{H.cuantos}</span>
        <button type="button" className="redondo" aria-label={H.menos} disabled={gusto.gente <= 2} onClick={() => cambia({ gente: gusto.gente - 1 })}>−</button>
        <b aria-live="polite">{gusto.gente}</b>
        <button type="button" className="redondo" aria-label={H.masGente} disabled={gusto.gente >= 10} onClick={() => cambia({ gente: gusto.gente + 1 })}>+</button>
      </div>}
      {toca ? <article key={`${toca.tipo} ${va}`} className={`propuesta f-${modoDe(toca.tipo).color}`} aria-live="polite">
        <span className="propuesta-por">{H.porque[toca.por]}</span><Estrella tipo={toca.tipo} />
        <IconoModo tipo={toca.tipo} />
        <h3>{modoDe(toca.tipo).t}</h3>
        <p>{comoVa({ tipo: toca.tipo, duracion: 'noche', meta: 20 })}</p>
      </article> : <p className="suave centrado">{H.ninguno}</p>}
      {toca && <div className="opciones"><button type="button" className="boton amarillo" onClick={e => { recordarIcono(e.currentTarget.closest('.sugerir-abierta')?.querySelector('.propuesta > svg') ?? null); escoger(toca.tipo); }}>{H.este}</button>{lista.length > 1 && <button type="button" className="boton oscuro" data-suena="baraja" onClick={() => setVa(v => v + 1)}>{H.otro}</button>}</div>}
    </section>
  );
}

/** Lo que ya conocen: sus favoritos y lo último que jugaron, para no buscarlo entre todos. */
export function Conocidos({ escoger, noSePuede }: { escoger: (t: Tipo) => void; noSePuede: (t: Tipo) => string }) {
  const suyos = favoritos().filter(t => !noSePuede(t)).slice(0, 8), van = ultimos().filter(t => !noSePuede(t) && !suyos.includes(t)).slice(0, 4);
  const fila = (t: string, l: Tipo[]) => l.length > 0 && <section className="columna-corta" aria-label={t}><h2 className="subtitulo">{t}</h2><div className="conocidos">{l.map(x => <button key={x} type="button" className={`conocido f-${modoDe(x).color}`} onClick={e => { recordarIcono(e.currentTarget.querySelector('svg')); escoger(x); }}><IconoModo tipo={x} />{modoDe(x).t}</button>)}</div></section>;
  return <>{fila(H.favoritos, suyos)}{fila(H.ultimos, van)}</>;
}

const Dado = () => <svg viewBox="0 0 100 100" width="46" height="46" aria-hidden="true"><rect x="20" y="20" width="60" height="60" rx="14" transform="rotate(-10 50 50)" fill="#1b1320" /><g fill="#ffc42e" transform="rotate(-10 50 50)"><circle cx="35" cy="35" r="6.5" /><circle cx="65" cy="35" r="6.5" /><circle cx="50" cy="50" r="6.5" /><circle cx="35" cy="65" r="6.5" /><circle cx="65" cy="65" r="6.5" /></g></svg>;
