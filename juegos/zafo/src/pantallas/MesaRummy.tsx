import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { bajadasCon, hacen, nombreIngles, numIngles, pega, sirvenRummy } from '../baraja';
import { soltar } from '../efectosMesa';
import type { DeMesa } from '../mesas';
import { CartaInglesa, Titulo } from '../piezas/Baraja';
import { MiMano } from '../piezas/MiMano';
import { Dorso } from '../piezas/Naipe';
import { U } from '../textos';
import { B, cronicaMesa } from '../textosBaraja';
import { J, conMenos, laInglesa } from '../textosMesas';
import { colorDe } from '../utiles';

const porNumero = (l: number[]) => [...l].sort((a, b) => numIngles(a) - numIngles(b) || a - b);

/** Rummy 500: tomas una, bajas lo que tengas y tiras otra. Los juegos de la mesa son de todos. */
export function Rummy({ d }: { d: DeMesa }) {
  const { m, mio, ocupado, hacer, no, nombre, indice, estado: { yo, sala: { ayuda } } } = d, { que = 'tomar', juegos = [], debe = null, meta = 0 } = m.dato;
  const mia = m.turno === yo.id, toma = mia && que === 'tomar', juega = mia && que === 'jugar', mano = mio?.cartas ?? [], pozo = m.mesa;
  const [van, setVan] = useState<number[]>([]), [desde, setDesde] = useState<number | null>(null), [junta, setJunta] = useState(false);
  useEffect(() => { setVan([]); setDesde(null); }, [m.paso]);
  // Con ayuda se prenden las que hacen juego y las del pozo que sirven. Sin ayuda, nada.
  const sirven = useMemo(() => (ayuda && juega ? sirvenRummy(mano, juegos, debe) : new Set<number>()), [m.paso, ayuda]);
  const abren = useMemo(() => new Set(ayuda && toma ? pozo.flatMap((c, i) => (bajadasCon([...mano, ...pozo.slice(i)], juegos, c).length ? [i] : [])) : []), [m.paso, ayuda]);
  const x = m.ultimo, nuevas = mia ? (mio?.jugada ?? '').split(',').filter(Boolean).map(Number) : [], k = desde === null ? 0 : pozo.length - desde;

  const tomar = (i: number) => {
    // La de arriba se toma sin más. Una de en medio solo si se va a usar en este turno.
    if (i < pozo.length - 1 && !bajadasCon([...mano, ...pozo.slice(i)], juegos, pozo[i]).length) { setDesde(null); return no('no_te_sirve', '.ru-pozo'); }
    void hacer('levantar', { i });
  };
  const falta = () => debe !== null && !van.includes(debe);
  const bajar = (a: number | null) => {
    if (falta()) return no('usa_la_del_pozo', '.manita');
    if (a === null ? !hacen(van) : !pega(juegos[a], van)) return a === null ? no('no_es_juego', '.manita') : no('ahi_no_queda', `.ru-juego[data-i="${a}"]`);
    soltar(document.querySelector('.manita [data-voy]'));
    void hacer(a === null ? 'bajar' : 'pegar', { cartas: van, ...(a === null ? {} : { a }) });
  };
  // Si las escogidas ya son un juego, es uno nuevo. Si no, se agregan donde queden; si quedan en dos lados, lo dice quien juega.
  const boton = () => {
    if (falta() || hacen(van)) return bajar(null);
    const l = juegos.flatMap((j, i) => (pega(j, van) ? [i] : []));
    if (l.length > 1) return no('cabe_en_dos', '.ru-juegos');
    bajar(l[0] ?? null);
  };
  const tirar = () => { if (debe !== null) return no('usa_la_del_pozo', '.manita'); soltar(document.querySelector('.manita [data-voy]')); void hacer('tirar', { n: van[0] }); };

  const t = !mia ? U.leToca(nombre(m.turno)) : toma ? J.toma : debe !== null ? J.usa(laInglesa(debe)) : J.juega;
  const sub = !mio?.juega ? B.entras : !mia ? cronicaMesa(m.juego, x, yo.id, nombre)
    : toma ? (desde === null ? J.tomaSub : k > 1 ? J.teLlevasVarias(k, laInglesa(pozo[desde])) : J.teLlevas(laInglesa(pozo[desde])))
    : debe !== null ? J.usaSub : x?.quien === yo.id && x.que === 'robo' && nuevas.length ? J.teSalio(laInglesa(nuevas[0])) : x?.quien === yo.id && x.que === 'levanto' ? J.tomaste(x.n ?? 1) : J.juegaSub;

  return (
    <>
      <Titulo t={t} sub={sub} />
      <div className="pano ru-mesa">
        <div className="ru-juegos" data-vacia={!juegos.length || undefined}>{juegos.length ? juegos.map((j, i) => {
          const si = ayuda && juega && van.length > 0 && !!pega(j, van);
          return <button key={i} type="button" className="ru-juego" data-i={i} data-suena="lanza" data-cabe={si || undefined} disabled={!juega || !van.length || ocupado} aria-label={juega && van.length ? J.agregarA(j.c.map(nombreIngles).join(', ')) : j.c.map(nombreIngles).join(', ')} onClick={() => bajar(i)}>{j.c.map((c, y) => <span key={c} data-c={`junta${i} ${c} ${c}`} data-de={j.de[y]} style={{ '--de': colorDe(indice(j.de[y])) } as CSSProperties}><CartaInglesa n={c} chica /></span>)}</button>;
        }) : <p>{J.aquiSeBajan}</p>}</div>
        <div className="ru-abajo">
          <button type="button" className="ru-mazo mazo" data-suena="saca" data-llama={(toma && desde === null) || undefined} disabled={!toma || ocupado} aria-label={toma ? J.delMazo : J.mazoCon(m.monton)} onClick={() => hacer('robar')}><Dorso /><small>{m.monton}</small></button>
          <div className="ru-pozo" role="group" aria-label={J.pozo} data-toca={toma || undefined} data-n={pozo.length > 24 ? 'todas' : pozo.length > 11 ? 'muchas' : undefined}>{pozo.map((c, i) => (
            <button key={c} type="button" data-suena="escoge" data-sel={(desde !== null && i >= desde) || undefined} data-abre={(abren.has(i) && desde === null) || undefined} disabled={!toma || ocupado} aria-label={J.enElPozo(nombreIngles(c), pozo.length - i)} onClick={() => (desde === i ? tomar(i) : setDesde(i))}><span data-c={`pozo ${i} ${c}`} data-de={x?.que === 'tiro' ? x.quien : undefined}><CartaInglesa n={c} /></span></button>
          ))}{!pozo.length && <small>{J.pozoVacio}</small>}</div>
        </div>
      </div>
      {mio?.juega && <div className="ru-yo"><small>{J.llevas_}</small><b>{conMenos(mio.fichas)}</b>{mio.ronda > 0 && <i>+{mio.ronda}</i>}<small>{J.deMeta(meta)}</small><button type="button" className="ru-junta" data-suena="escoge" aria-label={junta ? J.porPalo : J.porNumero} onClick={() => setJunta(!junta)}>{junta ? J.paloCorto : J.numeroCorto}</button></div>}
      {mia && <div className="mandos">{toma
        ? <><button type="button" className="boton oscuro" data-suena="saca" disabled={ocupado} onClick={() => hacer('robar')}>{J.delMazo}</button><button type="button" className="boton amarillo" data-suena="saca" disabled={ocupado || desde === null} onClick={() => tomar(desde!)}>{k > 1 ? J.delPozo(k) : J.laDeArriba}</button></>
        : <><button type="button" className="boton oscuro" data-suena="lanza" disabled={ocupado || van.length !== 1} onClick={tirar}>{J.tirarla}</button><button type="button" className="boton amarillo" data-suena="lanza" disabled={ocupado || !van.length} onClick={boton}>{J.bajarlas}</button></>}</div>}
      {mio?.juega && <MiMano d={d} activa={juega} sirve={() => juega} luce={c => !sirven.size || sirven.has(c)} elegidas={van} orden={junta ? porNumero : undefined} de={x?.quien === yo.id && x.que === 'levanto' ? '.ru-pozo' : undefined}
        marca={c => (c === debe ? 'debe' : nuevas.includes(c) ? 'nueva' : undefined)} tocar={c => setVan(l => (l.includes(c) ? l.filter(y => y !== c) : [...l, c]))} />}
    </>
  );
}
