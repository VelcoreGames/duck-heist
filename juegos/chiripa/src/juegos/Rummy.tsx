import { useEffect, useMemo, useRef, useState } from 'react';
import { conAyuda } from '../ayuda';
import { letraInglesa, nombreIngles, numIngles } from '../baraja';
import { brinca, estalla, grita, sacude } from '../efectos';
import { usePartida, type Juega } from '../partida';
import { pideJugada, useIa } from '../piensa';
import { CartaInglesa } from '../piezas/Baraja';
import { Dorso } from '../piezas/Naipe';
import { bajaRummy, bajadasCon, bajado, cabe, ganoRummy, hacen, nuevoRummy, ordenaR, otraRummy, pega, puedeBajar, puedeTomar, suma, tiraRummy, tomaMazo, tomaPozo, totales, type JugadaR, type Rummy } from '../reglas/rummy';
import { suena } from '../sonidos';
import { S } from '../textos';
import { Ayuda, Trae } from './Cartas';
import { Bando, Dice, useDice } from './Tablero';
import { useArrastre } from './arrastra';
import { useViajes } from './viajes';

/** Con el menos largo, que se lee mejor. */
const pts = (n: number) => (n < 0 ? `−${-n}` : `${n}`);
const PALO = ['♠', '♥', '♣', '♦'], corta = (c: number) => `${letraInglesa(c)}${PALO[Math.floor(c / 13)]}`, dichas = (l: number[]) => (l.length > 4 ? `${l.length} cartas` : l.map(corta).join(' '));
const ancho = (n: number) => (n > 30 ? 'monton' : n > 24 ? 'todas' : n > 14 ? 'muchas' : n > 7 ? 'varias' : undefined);

export function JRummy(p: Juega<Rummy>) {
  const gente = Number(p.op.gente), g = usePartida<Rummy>(p, () => nuevoRummy(gente, Number(p.op.meta))), { e } = g, raiz = useRef<HTMLDivElement>(null), [dice, di] = useDice();
  const [van, setVan] = useState<number[]>([]), [desde, setDesde] = useState<number | null>(null), [pista, setPista] = useState<'mazo' | null>(null), [en, setEn] = useState<number | null>(null), [porNum, setPorNum] = useState(false);
  const fac = conAyuda(p), mia = !e.cierre && e.turno === 0, toma = mia && e.fase === 'toma', baja = mia && e.fase === 'baja', fin = ganoRummy(e), hay = bajado(e), tot = totales(e), nombre = (j: number) => (j === 0 ? S.tu : gente === 2 ? S.ia : S.ia_n(j)), caja = (j: number) => raiz.current?.querySelector(`[data-j="${j}"]`);
  const mano = useMemo(() => (porNum ? [...e.manos[0]].sort((a, b) => numIngles(a) - numIngles(b) || a - b) : ordenaR(e.manos[0])), [e.manos, porNum]);
  // Solo en fácil se marcan las que ya hacen juego y desde dónde conviene el pozo.
  const sirven = useMemo(() => new Set(fac && baja ? (e.debe !== null ? bajadasCon(mano, e.mesa, e.debe) : mano.flatMap(c => bajadasCon(mano, e.mesa, c))).flatMap(b => b.c) : []), [e, fac, baja]), abren = useMemo(() => new Set(fac && toma ? e.pozo.flatMap((c, i) => (bajadasCon([...e.manos[0], ...e.pozo.slice(i)], e.mesa, c).length ? [i] : [])) : []), [e, fac, toma]);
  const nuevas = mia && e.ult?.j === 0 && (e.ult.que === 'mazo' || e.ult.que === 'pozo') ? e.ult.c : [];
  useViajes(raiz, `${e.mano} ${e.n} ${porNum}`, { cada: 55 });
  useEffect(() => { setVan([]); setDesde(null); setPista(null); setEn(null); }, [e]);
  const pon = (x: Rummy, s: Parameters<typeof suena>[0]) => { suena(s); g.pon(x, true); }, mal = (t: string, q = '.manita') => { suena('mal'); sacude(raiz.current?.querySelector(q)); di(t); };

  useIa<JugadaR>(!mia && !e.cierre, 'rummy', e, p.op.nivel, q => {
    if (q.que === 'mazo') pon(tomaMazo(e), 'carta'); else if (q.que === 'pozo') pon(tomaPozo(e, q.i), 'verde');
    else if (q.que === 'baja') pon(bajaRummy(e, q.b), 'verde'); else pon(tiraRummy(e, q.c), 'carta');
  }, e.fase === 'toma' ? 700 : 450);
  useEffect(() => {
    const u = e.ult; if (!u) return;
    if (u.que === 'baja') raiz.current?.querySelector(`.ru-juego[data-i="${u.en}"]`)?.scrollIntoView({ block: 'nearest' });
    if (u.que === 'baja') { grita(u.j ? caja(u.j) : raiz.current?.querySelector('.ru-yo'), `+${suma(u.c)}`, 'feliz'); brinca(raiz.current?.querySelector(`.ru-juego[data-i="${u.en}"]`)); if (!u.j) estalla(raiz.current?.querySelector(`.ru-juego[data-i="${u.en}"]`), undefined, 10); }
    if (u.j) di(u.que === 'mazo' ? `${nombre(u.j)} tomó del mazo.` : u.que === 'pozo' ? `${nombre(u.j)} tomó del pozo: ${dichas(u.c)}.` : u.que === 'baja' ? `${nombre(u.j)} ${u.c.length > 2 ? 'bajó' : 'pegó'} ${dichas(u.c)}.` : `${nombre(u.j)} tiró ${corta(u.c[0])}.`);
    else if (u.que === 'mazo') di(`Te salió ${corta(u.c[0])}.`);
  }, [e.ult]);
  useEffect(() => {
    if (!e.cierre) return;
    const m = e.cierre.baja.map((b, j) => b - e.cierre!.resta[j]), bien = m[0] === Math.max(...m); suena(bien ? 'bien' : 'mal', { cuando: 0.4 });
    if (fin !== null) p.termina({ gano: fin === 0, t: fin === 0 ? '¡Ganaste el Rummy!' : S.ganaUno(nombre(fin)), sub: `Quedaste con ${pts(tot[0])} puntos en ${e.mano} ${e.mano === 1 ? 'mano' : 'manos'}.` }, 3200);
  }, [e.cierre]);

  const toca = (c: number) => { if (!baja) return; suena('escoge'); setPista(null); setVan(van.includes(c) ? van.filter(x => x !== c) : [...van, c]); };
  const debe = () => mal(`Primero usa ${nombreIngles(e.debe!)}: por esa tomaste del pozo.`);
  const bajar = (a: number | null, l = van) => {
    const b = { c: l, en: a };
    if (e.debe !== null && !l.includes(e.debe)) return debe();
    if (puedeBajar(e, b)) return pon(bajaRummy(e, b), 'verde');
    mal(a === null ? 'Eso no hace juego: tres o cuatro iguales, o tres o más seguidas del mismo palo.' : 'Ahí no queda.', a === null ? '.manita' : `.ru-juego[data-i="${a}"]`);
  };
  // Con tres o más que hacen juego, es uno nuevo. Si no, se pega donde quepa; si cabe en dos lados, tú dices en cuál.
  const boton = (q = van) => { if (hacen(q)) return bajar(null, q); const l = e.mesa.flatMap((m, i) => (pega(m, q) ? [i] : [])); if (en !== null && l.includes(en)) return bajar(en, q); if (l.length > 1) return di('Cabe en dos lugares: toca el juego donde la quieres.'); bajar(l[0] ?? null, q); };
  const tirar = (c = van[0]) => { if (e.debe !== null) return debe(); pon(tiraRummy(e, c), 'carta'); };
  const tomar = (i: number) => { if (!puedeTomar(e, i)) { mal(`${nombreIngles(e.pozo[i])} no te sirve ahorita. De en medio solo se toma la que vas a usar.`, '.ru-pozo'); return setDesde(null); } pon(tomaPozo(e, i), 'verde'); };
  const pide = () => void pideJugada<JugadaR>('rummy', e, 'dificil').then(q => { if (g.va.current !== e) return; suena('prende'); if (q.que === 'mazo') { setPista('mazo'); di('Mejor saca del mazo.'); } else if (q.que === 'pozo') setDesde(q.i); else if (q.que === 'baja') { setVan(q.b.c); setEn(q.b.en); } else { setVan([q.c]); di('De tirar, esa es la que menos falta te hace.'); } });
  useArrastre(raiz, [
    { de: '.ru-mazo', a: '.manita', si: toma, nueva: true, suelta: () => pon(tomaMazo(e), 'carta') },
    { de: '.ru-pozo button', a: '.manita', si: toma, lleva: c => e.pozo.slice(e.pozo.indexOf(c)), alza: c => { setPista(null); setDesde(e.pozo.indexOf(c)); }, suelta: c => tomar(e.pozo.indexOf(c)) },
    { de: '.manita button', a: '.ru-juego, .ru-juegos, .ru-pozo', si: baja, lleva: c => (van.includes(c) ? van : [c]), suelta: (c, z, l) => {
      if (z.matches('.ru-juego')) return bajar(Number(z.dataset.i), l);
      if (z.matches('.ru-pozo')) { if (l.length > 1) { suena('error'); return di('Al pozo se tira solo una.'); } return tirar(c); }
      // Una o dos que todavía no son juego se quedan escogidas, para juntarles las que faltan.
      if (l.length < 3 && !e.mesa.some(m => pega(m, l))) { setVan(l); return di('Un juego lleva tres o más: escoge las otras y llévalas juntas.'); }
      boton(l);
    } },
  ]);
  const k = desde === null ? 0 : e.pozo.length - desde, caben = fac && van.length === 1 ? cabe(e, van[0]) : [];

  return <div ref={raiz} className="mesa-solo rummy">
    <div className="bandos" data-n={gente - 1}>{e.manos.slice(1).map((m, i) => <div key={i} data-j={i + 1}><Bando d={i + 1} nombre={nombre(i + 1)} toca={!e.cierre && e.turno === i + 1} piensa={!e.cierre && e.turno === i + 1}><Trae n={m.length} /><span className="ru-pts"><b>{pts(e.puntos[i + 1])}</b>{!e.cierre && hay[i + 1] > 0 && <i>+{hay[i + 1]}</i>}</span></Bando></div>)}</div>
    <div className="pano-solo ru-mesa">
      {e.cierre ? <div className="es-cuenta"><h2>{e.cierre.gano === null ? 'Se acabó el mazo' : e.cierre.gano === 0 ? '¡Cerraste!' : `Cerró ${nombre(e.cierre.gano).replace(/^La /, 'la ')}`}</h2><table><thead><tr><th scope="col"><span className="sr">Quién</span></th><th scope="col">Bajó</th><th scope="col">Le quedó</th><th scope="col">Lleva</th></tr></thead><tbody>{tot.map((t, j) => <tr key={j} data-yo={j === 0 || undefined}><th scope="row">{nombre(j)}</th><td>{e.cierre!.baja[j] ? `+${e.cierre!.baja[j]}` : '0'}</td><td>{e.cierre!.resta[j] ? `−${e.cierre!.resta[j]}` : '0'}</td><td data-gana={t === Math.max(...tot) || undefined}>{pts(t)}</td></tr>)}</tbody></table><p>Gana quien llegue a {e.meta}.</p></div> : <>
        <div className="ru-juegos" data-vacia={!e.mesa.length || undefined}>{e.mesa.length ? e.manos.map((_, j) => j).filter(j => e.mesa.some(m => m.de[0] === j)).map(j => <section key={j} className="ru-de" data-d={j}><h3>{j ? nombre(j) : 'Tus juegos'}</h3><div>{e.mesa.map((m, i) => m.de[0] === j && <button key={i} type="button" data-suena="" className="ru-juego" data-i={i} data-cabe={caben.includes(i) || en === i || undefined} disabled={!baja || !van.length} onClick={() => bajar(i)}>{m.c.map((c, x) => <span key={c} data-v={c} data-d={m.de[x]} data-de={`[data-j="${m.de[x]}"]`}><CartaInglesa n={c} chica /></span>)}</button>)}</div></section>) : <p>Aquí se bajan los juegos</p>}</div>
        <div className="ru-abajo">
          <button type="button" data-suena="" className="mazo-solo ru-mazo" disabled={!toma} data-llama={pista === 'mazo' || undefined} aria-label={`Sacar del mazo. Quedan ${e.mazo.length}`} onClick={() => pon(tomaMazo(e), 'carta')}><Dorso /><small>{e.mazo.length}</small></button>
          <div className="ru-pozo" data-toca={toma || undefined}>{e.pozo.map((c, i) => <button key={c} type="button" data-suena="" data-k={c} data-sel={(desde !== null && i >= desde) || undefined} data-abre={(abren.has(i) && desde === null) || undefined} disabled={!toma} aria-label={`${nombreIngles(c)}, en el pozo. Tomar ${e.pozo.length - i}`} onClick={() => { if (desde === i) return tomar(i); suena('escoge'); setPista(null); setDesde(i); }}><span data-v={c} data-de={e.ult?.que === 'tira' ? `[data-j="${e.ult.j}"]` : undefined}><CartaInglesa n={c} /></span></button>)}{!e.pozo.length && <small>El pozo está vacío</small>}</div>
        </div></>}
    </div>
    <Dice t={e.cierre ? '' : toma ? (desde !== null ? (k > 1 ? `Te llevas ${k} y usas ${corta(e.pozo[desde])} en este turno.` : `Te llevas ${corta(e.pozo[desde])}.`) : dice || 'Saca del mazo, o toca una del pozo.') : baja ? (e.debe !== null && !van.length ? `Baja ${nombreIngles(e.debe)} antes que nada.` : dice || (van.length ? '' : 'Baja lo que tengas y tira una para acabar.')) : dice} />
    {!e.cierre && <div className="ru-yo"><b>{pts(e.puntos[0])}</b>{!e.cierre && hay[0] > 0 && <i>+{hay[0]}</i>}<small>de {e.meta}</small><button type="button" className="enlace" data-suena="escoge" onClick={() => setPorNum(!porNum)}>{porNum ? 'Juntar por palo' : 'Juntar por número'}</button></div>}
    <div data-j="0" className="manita" data-n={ancho(mano.length)} data-turno={(fac && baja && sirven.size > 0) || undefined} data-mia={baja || undefined}>{mano.map((c, i) => <button key={c} type="button" data-suena="" data-k={c} data-sirve={sirven.has(c) || undefined} data-nueva={nuevas.includes(c) || undefined} data-debe={e.debe === c || undefined} data-sel={van.includes(c) || undefined} aria-pressed={van.includes(c)} aria-label={nombreIngles(c)} style={{ '--i': i } as never} onClick={() => toca(c)}><span data-v={c} data-de=".ru-mazo"><CartaInglesa n={c} /></span></button>)}</div>
    {e.cierre ? fin === null && <div className="mandos-solo"><button type="button" className="boton amarillo" data-suena="baraja" onClick={() => g.pon(otraRummy(e), true)}>Siguiente mano</button></div>
      : <Ayuda apagado={!mia} alTocar={pide}>{baja || !mia ? <><button type="button" className="boton oscuro chico-solo" data-suena="" disabled={!baja || van.length !== 1} onClick={() => tirar()}>Tirar</button><button type="button" className="boton amarillo chico-solo" data-suena="" disabled={!baja || !van.length} onClick={() => boton()}>Bajar</button></>
        : <button type="button" className="boton amarillo chico-solo" data-suena="" data-pista={pista === 'mazo' || undefined} onClick={() => (desde === null ? pon(tomaMazo(e), 'carta') : tomar(desde))}>{desde === null ? 'Sacar del mazo' : k > 1 ? `Tomar ${k} del pozo` : 'Tomar del pozo'}</button>}</Ayuda>}
  </div>;
}
