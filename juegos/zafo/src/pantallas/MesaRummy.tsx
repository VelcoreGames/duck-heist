import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { bajadasCon, hacen, nombreIngles, numIngles, pega, sirvenRummy } from '../baraja';
import { useArrastre } from '../arrastra';
import { soltar } from '../sueltas';
import type { DeMesa } from '../mesas';
import { CartaInglesa, Titulo } from '../piezas/Baraja';
import { MiMano } from '../piezas/MiMano';
import { Dorso } from '../piezas/Naipe';
import { Cara, useColores } from '../piezas/Persona';
import { U } from '../textos';
import { B, cronicaMesa } from '../textosBaraja';
import { J, conMenos, laInglesa } from '../textosMesas';

const porNumero = (l: number[]) => [...l].sort((a, b) => numIngles(a) - numIngles(b) || a - b);

/** Rummy 500: tomas una, bajas lo que tengas y tiras otra. Los juegos de la mesa son de todos. */
export function Rummy({ d }: { d: DeMesa }) {
  const { m, mio, ocupado, hacer, no, nombre, indice, estado: { yo, sala: { ayuda } } } = d, { que = 'tomar', juegos = [], debe = null, meta = 0 } = m.dato;
  const mia = m.turno === yo.id, toma = mia && que === 'tomar', juega = mia && que === 'jugar', mano = mio?.cartas ?? [], pozo = m.mesa;
  const color = useColores(), [van, setVan] = useState<number[]>([]), [desde, setDesde] = useState<number | null>(null), [junta, setJunta] = useState(false);
  useEffect(() => { setVan([]); setDesde(null); }, [m.paso]);
  // Con ayuda se prenden las que hacen juego y las del pozo que sirven. Sin ayuda, nada.
  const sirven = useMemo(() => (ayuda && juega ? sirvenRummy(mano, juegos, debe) : new Set<number>()), [m.paso, ayuda]);
  const abren = useMemo(() => new Set(ayuda && toma ? pozo.flatMap((c, i) => (bajadasCon([...mano, ...pozo.slice(i)], juegos, c).length ? [i] : [])) : []), [m.paso, ayuda]);
  const x = m.ultimo, nuevas = mia ? (mio?.jugada ?? '').split(',').filter(Boolean).map(Number) : [], k = desde === null ? 0 : pozo.length - desde;

  const tomar = (i: number) => {
    // La de arriba se toma sin más. Una de en medio solo si se va a usar en este turno.
    if (i < pozo.length - 1 && !bajadasCon([...mano, ...pozo.slice(i)], juegos, pozo[i]).length) { setDesde(null); no('no_te_sirve', '.ru-pozo'); return false; }
    return hacer('levantar', { i });
  };
  const falta = (l: number[]) => debe !== null && !l.includes(debe), dondeCaben = (l: number[]) => juegos.flatMap((j, i) => (pega(j, l) ? [i] : []));
  const bajar = (a: number | null, l = van) => {
    const mal = falta(l) ? 'usa_la_del_pozo' : a === null ? (hacen(l) ? '' : 'no_es_juego') : pega(juegos[a], l) ? '' : 'ahi_no_queda';
    if (mal) { no(mal, mal === 'ahi_no_queda' ? `.ru-juego[data-i="${a}"]` : '.manita'); return false; }
    soltar(...document.querySelectorAll('.manita [data-voy]'));
    return hacer(a === null ? 'bajar' : 'pegar', { cartas: l, ...(a === null ? {} : { a }) });
  };
  // Si las escogidas ya son un juego, es uno nuevo. Si no, se agregan donde queden; si quedan en dos lados, lo dice quien juega.
  const boton = (l = van) => {
    const caben = falta(l) || hacen(l) ? [] : dondeCaben(l);
    if (caben.length > 1) { no('cabe_en_dos', '.ru-juegos'); return false; }
    return bajar(caben[0] ?? null, l);
  };
  const tirar = (n = van[0]) => { if (debe !== null) { no('usa_la_del_pozo', '.manita'); return false; } soltar(...document.querySelectorAll('.manita [data-voy]')); return hacer('tirar', { n }); };
  useArrastre([
    { de: '.ru-mazo', a: '.manita', si: toma && !ocupado, nueva: true, suena: 'saca', suelta: () => hacer('robar') },
    // Del pozo se vienen todas las de encima.
    { de: '.ru-pozo button', a: '.manita', si: toma && !ocupado, suena: 'saca', lleva: c => pozo.slice(pozo.indexOf(c)), suelta: c => tomar(pozo.indexOf(c)) },
    { de: '.manita button', a: '.ru-juego, .ru-juegos, .ru-pozo', si: juega && !ocupado, lleva: c => (van.includes(c) ? van : [c]), suelta: (c, z, l) => {
      if (z.matches('.ru-pozo')) { if (l.length > 1) { no('tira_solo_una', '.ru-pozo'); return false; } return tirar(c); }
      const juntas = l.length > 1 ? l : [...van.filter(x => x !== c), c], a = Number(z.dataset.i);
      // Encima de un juego se agregan a ese; si ahí no quedan pero entre ellas ya son uno, es uno nuevo.
      if (z.matches('.ru-juego') && (pega(juegos[a], l) || !hacen(juntas))) return bajar(a, l);
      // De una en una se van quedando escogidas, y cuando ya son un juego se bajan.
      if (l.length > 1 || hacen(juntas)) return boton(juntas);
      if (!van.filter(x => x !== c).length && dondeCaben([c]).length) return boton([c]);
      setVan(juntas); return false;
    } },
  ]);

  // Lo que bajó cada quien va aparte: primero los demás, en el orden de la mesa, y lo mío hasta abajo, cerca de mi mano.
  const bajaron = [...new Set([...m.asientos.map(a => a.id), ...juegos.map(j => j.de[0])])].filter(id => juegos.some(j => j.de[0] === id)).sort((a, b) => Number(a === yo.id) - Number(b === yo.id));
  const unJuego = (j: (typeof juegos)[number], i: number) => {
    const si = ayuda && juega && van.length > 0 && !!pega(j, van), dice = j.c.map(nombreIngles).join(', ');
    return <button key={i} type="button" className="ru-juego" data-i={i} data-suena="lanza" data-cabe={si || undefined} disabled={!juega || !van.length || ocupado} aria-label={juega && van.length ? J.agregarA(dice) : dice} onClick={() => void bajar(i)}>{j.c.map((c, y) => <span key={c} data-c={`junta${i} ${c} ${c}`} data-de={j.de[y]} style={{ '--de': color(indice(j.de[y])) } as CSSProperties}><CartaInglesa n={c} chica /></span>)}</button>;
  };

  const t = !mia ? U.leToca(nombre(m.turno)) : toma ? J.toma : debe !== null ? J.usa(laInglesa(debe)) : J.juega;
  const sub = !mio?.juega ? B.entras : !mia ? cronicaMesa(m.juego, x, yo.id, nombre)
    : toma ? (desde === null ? J.tomaSub : k > 1 ? J.teLlevasVarias(k, laInglesa(pozo[desde])) : J.teLlevas(laInglesa(pozo[desde])))
    : debe !== null ? J.usaSub : x?.quien === yo.id && x.que === 'robo' && nuevas.length ? J.teSalio(laInglesa(nuevas[0])) : x?.quien === yo.id && x.que === 'levanto' ? J.tomaste(x.n ?? 1) : J.juegaSub;

  return (
    <>
      <Titulo t={t} sub={sub} />
      <div className="pano ru-mesa">
        <div className="ru-juegos" data-vacia={!juegos.length || undefined} data-n={bajaron.length > 3 || juegos.length > 4 ? 'muchos' : undefined}>{bajaron.length ? bajaron.map(id => (
          <section key={id} className="ru-de" style={{ '--de': color(indice(id)) } as CSSProperties}>
            <h2><Cara i={indice(id)} /><span>{id === yo.id ? 'Tú' : nombre(id)}</span></h2>
            <div>{juegos.map((j, i) => (j.de[0] === id ? unJuego(j, i) : null))}</div>
          </section>
        )) : <p>{J.aquiSeBajan}</p>}</div>
        <div className="ru-abajo">
          <button type="button" className="ru-mazo mazo" data-suena="saca" data-llama={(toma && desde === null) || undefined} disabled={!toma || ocupado} aria-label={toma ? J.delMazo : J.mazoCon(m.monton)} onClick={() => hacer('robar')}><Dorso /><small>{m.monton}</small></button>
          <div className="ru-pozo" role="group" aria-label={J.pozo} data-toca={toma || undefined} data-n={pozo.length > 24 ? 'todas' : pozo.length > 11 ? 'muchas' : undefined}>{pozo.map((c, i) => (
            <button key={c} type="button" data-k={c} data-suena="escoge" data-sel={(desde !== null && i >= desde) || undefined} data-abre={(abren.has(i) && desde === null) || undefined} disabled={!toma || ocupado} aria-label={J.enElPozo(nombreIngles(c), pozo.length - i)} onClick={() => (desde === i ? void tomar(i) : setDesde(i))}><span data-c={`pozo ${i} ${c}`} data-de={x?.que === 'tiro' ? x.quien : undefined}><CartaInglesa n={c} /></span></button>
          ))}{!pozo.length && <small>{J.pozoVacio}</small>}</div>
        </div>
      </div>
      {mio?.juega && <div className="ru-yo"><small>{J.llevas_}</small><b>{conMenos(mio.fichas)}</b>{mio.ronda > 0 && <i>+{mio.ronda}</i>}<small>{J.deMeta(meta)}</small><button type="button" className="ru-junta" data-suena="escoge" aria-label={junta ? J.porPalo : J.porNumero} onClick={() => setJunta(!junta)}>{junta ? J.paloCorto : J.numeroCorto}</button></div>}
      {mia && <div className="mandos">{toma
        ? <><button type="button" className="boton oscuro" data-suena="saca" disabled={ocupado} onClick={() => hacer('robar')}>{J.delMazo}</button><button type="button" className="boton amarillo" data-suena="saca" disabled={ocupado || desde === null} onClick={() => void tomar(desde!)}>{k > 1 ? J.delPozo(k) : J.laDeArriba}</button></>
        : <><button type="button" className="boton oscuro" data-suena="lanza" disabled={ocupado || van.length !== 1} onClick={() => void tirar()}>{J.tirarla}</button><button type="button" className="boton amarillo" data-suena="lanza" disabled={ocupado || !van.length} onClick={() => void boton()}>{J.bajarlas}</button></>}</div>}
      {mio?.juega && <MiMano d={d} activa={juega} sirve={() => juega} luce={c => !sirven.size || sirven.has(c)} elegidas={van} orden={junta ? porNumero : undefined} de={x?.quien === yo.id && x.que === 'levanto' ? '.ru-pozo' : undefined}
        marca={c => (c === debe ? 'debe' : nuevas.includes(c) ? 'nueva' : undefined)} tocar={c => setVan(l => (l.includes(c) ? l.filter(y => y !== c) : [...l, c]))} />}
    </>
  );
}
