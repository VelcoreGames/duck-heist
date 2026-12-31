import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ESPANOLES } from '../dibujos';
import { PALOS_ES, acomodar, numEspanol, paloEspanol, tantos } from '../baraja';
import { useAcomodo } from '../efectos';
import { soltar } from '../efectosMesa';
import type { DeMesa } from '../mesas';
import { CartaEspanola, Titulo } from '../piezas/Baraja';
import { Trazos } from '../piezas/Carta';
import { Dorso } from '../piezas/Naipe';
import { Cara } from '../piezas/Persona';
import { useCuenta } from '../reloj';
import { U } from '../textos';
import { B, cronicaMesa } from '../textosBaraja';

/** Mi mano de baraja española. `sirve` dice cuáles se pueden tocar. */
function MiMano({ d, sirve, elegidas = [], tocar, suena = 'escoge' }: { d: DeMesa; sirve: (n: number) => boolean; elegidas?: number[]; tocar: (n: number, e: Element) => void; suena?: string }) {
  const { m, mio, ocupado, estado: { yo } } = d, ref = useRef<HTMLDivElement>(null), l = acomodar(m.juego, mio?.cartas ?? []);
  useAcomodo(ref, l.join());
  return (
    <div ref={ref} className="manita" role="group" aria-label={U.tuMano} data-turno={m.turno === yo.id || undefined} data-n={l.length > 21 ? 'todas' : l.length > 18 ? 'muchas' : l.length > 10 ? 'varias' : undefined}>{l.map((n, i) => (
      <button key={n} type="button" data-suena={suena} data-k={n} data-voy={elegidas.includes(n) || undefined} aria-pressed={m.juego === 'mentirosa' ? elegidas.includes(n) : undefined} style={{ '--i': i } as CSSProperties} data-sirve={sirve(n) || undefined} disabled={!sirve(n) || ocupado} onClick={e => tocar(n, e.currentTarget)}>
        <span data-c={`mano ${n} ${n}`}><CartaEspanola n={n} /></span>
      </button>
    ))}</div>
  );
}

/** Mentirosa: se ponen cartas tapadas diciendo que son del número que toca. */
export function Mentirosa({ d }: { d: DeMesa }) {
  const { m, mio, ocupado, hacer, nombre, ahora, estado: { yo } } = d, { toca = 0, n = 0, quien = null, dijo = null } = m.dato;
  const [elegidas, setElegidas] = useState<number[]>([]);
  const voy = !!mio?.juega, mia = m.turno === yo.id, ultima = n > 0 && m.asientos.some(a => a.id === quien && a.n === 0);
  // Quien sigue espera 4 segundos, para que los demás alcancen a reclamar.
  const falta = useCuenta(n > 0 && mia && !ultima ? new Date(m.desde).getTime() + 4000 : 0, ahora), puedo = mia && !ultima;
  useEffect(() => { setElegidas(l => l.filter(x => mio?.cartas.includes(x))); }, [mio?.cartas.join()]);
  const x = m.ultimo, reclamo = x?.que === 'mentira' && n === 0 ? x : null, puedoReclamar = voy && n > 0 && quien !== yo.id;
  // Con esto la base sabe de cuál jugada hablo, aunque alguien más haya tocado al mismo tiempo.
  const esta = { quien, van: m.mesa.length };
  const tocar = (c: number) => setElegidas(l => (l.includes(c) ? l.filter(k => k !== c) : [...l, c].slice(-4)));
  const poner = async () => { soltar(document.querySelector('.manita [data-voy]')); if (await hacer('poner', { cartas: elegidas })) setElegidas([]); };
  return (
    <>
      <Titulo t={ultima ? (quien === yo.id ? B.tuUltima : B.ultimaCarta(nombre(quien))) : mia ? U.teToca : U.leToca(nombre(m.turno))} sub={!voy ? B.entras : ultima ? undefined : mia ? B.poneTu(toca) : B.tocan(toca)} />
      <div className="pano mentirosa-pano">
        {reclamo ? <span className="reclamo"><span className="cartas" style={{ '--an': '66px' } as CSSProperties}>{reclamo.cartas!.map((c, i) => <span key={c} data-c={`reclamo ${i} ${c}`}><CartaEspanola n={c} /></span>)}</span><span className="sello-chico" data-va={reclamo.era || undefined} data-t={reclamo.era ? B.eraVerdad : B.eraMentira} role="img" aria-label={reclamo.era ? B.eraVerdad : B.eraMentira} /></span>
          : <span className="montonazo">{m.mesa.length ? m.mesa.slice(-7).map((_, i) => { const k = Math.max(0, m.mesa.length - 7) + i; return <span key={k} data-c={`monton ${k} -1`} data-de={quien ?? undefined} style={{ '--g': `${((k * 47) % 38) - 19}deg`, '--x': `${((k * 31) % 21) - 10}px` } as CSSProperties}><Dorso /></span>; }) : <span className="hueco" />}</span>}
        <span className="pano-lado">
          {n > 0 && dijo !== null ? <b className="dicho" key={m.paso}>{quien === yo.id ? B.dijiste(tantos(n, dijo)) : B.dijo(nombre(quien), tantos(n, dijo))}</b> : reclamo && <b className="dicho">{cronicaMesa(m.juego, reclamo, yo.id, nombre)}</b>}
          <small>{m.mesa.length ? B.enMonton(m.mesa.length) : ''}</small>
        </span>
      </div>
      {puedoReclamar && <div className="mandos"><button key={m.paso} type="button" className="boton rojo mentirosa-boton" data-suena="lanza" disabled={ocupado} onClick={() => hacer('mentira', esta)}>{B.mentirosa}</button>
        {ultima && !mio.listo && <button type="button" className="boton verde" data-suena="va" disabled={ocupado} onClick={() => hacer('creer', esta)}>{B.leCreo}</button>}</div>}
      <div className="crece" />
      {puedo && <button type="button" className="boton amarillo" data-suena="lanza" disabled={ocupado || !elegidas.length || falta > 0} onClick={poner}>{falta > 0 ? `${B.espera} ${falta}` : elegidas.length ? B.poner(elegidas.length, toca) : B.escoge}</button>}
      {voy && <MiMano d={d} sirve={() => puedo} elegidas={elegidas} tocar={tocar} />}
    </>
  );
}

/** Burro castigado: se sigue el palo; quien no tiene, toma hasta que le salga. */
export function Burro({ d }: { d: DeMesa }) {
  const { m, mio, ocupado, hacer, nombre, tu, indice, estado: { yo } } = d, { palo = null, baza = [], llevo = null } = m.dato;
  const mia = m.turno === yo.id, salio = mio?.estado === 'salio', cartas = mio?.cartas ?? [], sigue = (n: number) => palo === null || paloEspanol(n) === palo, nada = mia && !cartas.some(sigue);
  const vistas = baza.length ? baza : llevo?.baza ?? [], p = palo === null ? null : PALOS_ES[palo], nom = p?.t.toLowerCase() ?? '';
  const gana = baza.length ? [...baza].sort((a, b) => numEspanol(b[1]) - numEspanol(a[1]))[0][0] : llevo?.gano;
  const t = salio ? B.saliste : mia ? U.teToca : U.leToca(nombre(m.turno));
  const sub = !mio?.juega ? B.entras : salio ? undefined : mia ? (palo === null ? (llevo?.gano === yo.id ? B.seLlevo('tú') : B.abres) : nada ? (m.monton ? B.noTienes(nom) : B.seAcabo) : B.siguePalo(nom)) : !baza.length ? (llevo ? B.seLlevo(tu(llevo.gano)) : B.abre(tu(m.turno))) : undefined;
  return (
    <>
      <Titulo t={t} sub={sub} />
      <div className="pano burro-pano">
        <button type="button" className="monton mazo" data-suena="saca" data-llama={nada || undefined} disabled={!nada || ocupado} aria-label={m.monton ? B.tomar : B.pasas} onClick={() => hacer('tomar')}>{m.monton ? <Dorso /> : <span className="hueco" />}<span className="monton-t">{m.monton ? B.tomar : B.pasas}</span></button>
        <ul className="baza" data-vieja={!baza.length || undefined} data-muchas={vistas.length > 6 || undefined}>{vistas.map(([id, n], i) => (
          <li key={`${id} ${n}`} data-gana={gana === id || undefined}><span data-c={`baza ${i} ${n}`} data-de={id}><CartaEspanola n={n} /></span><Cara nombre={nombre(id)} i={indice(id)} /></li>
        ))}</ul>
        <span className={p ? `va-color f-${p.color}` : 'va-color vacio'} role="img" aria-label={p ? B.van(nom) : B.abre(tu(m.turno))}>{p && palo !== null && <><Trazos d={ESPANOLES[palo]} /><b>{p.t}</b></>}</span>
      </div>
      <p className="ultima-paso" role="status">{cronicaMesa(m.juego, m.ultimo, yo.id, nombre)}</p>
      <div className="crece" />
      {mio?.juega && !salio && <MiMano d={d} suena="lanza" sirve={n => mia && sigue(n)} tocar={(n, e) => { soltar(e); void hacer('tirar', { n }); }} />}
    </>
  );
}
