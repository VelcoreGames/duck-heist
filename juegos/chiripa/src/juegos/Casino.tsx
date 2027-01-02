import { useEffect, useRef, useState } from 'react';
import { manoDePoker, nombreIngles, vale } from '../baraja';
import { chispas, estalla, grita } from '../efectos';
import { Apuesta, CartaInglesa, Cuantas, Pila } from '../piezas/Baraja';
import { Icono } from '../piezas/Icono';
import { suena } from '../sonidos';
import { usePartida, type Juega } from '../partida';
import { useIa, useLuego } from '../piensa';
import { conAyuda } from '../ayuda';
import { bote, juegaPoker, mejorMano, nuevoPoker, otraManoPoker, paraIgualar, paraSubir, quedanPoker, type Apuesta as Apuesto, type Poker } from '../reglas/poker';
import { MANOS, apuesta, cierraCasa, dobla, nuevaVeintiuna, otra, otraVeintiuna, planto, puedeDoblar, puedeSeparar, seAcabo, separa, type Veintiuna } from '../reglas/veintiuna';
import { S } from '../textos';
import { Bando, Dice, useDice } from './Tablero';
import { useViajes } from './viajes';

const DIJO: Record<string, string> = { chica: 'ciega chica', grande: 'ciega grande', paso: 'pasa', igualo: 'iguala', subio: 'sube', todo: '¡va con todo!', fue: 'se fue' };
export function JPoker(p: Juega<Poker>) {
  const gente = Number(p.op.gente), g = usePartida<Poker>(p, () => nuevoPoker(gente)), { e } = g, raiz = useRef<HTMLDivElement>(null), [sube, setSube] = useState<number | null>(null);
  const mia = !e.cierre && e.turno === 0, yo = e.a[0], nombre = (j: number) => (j === 0 ? S.tu : gente === 2 ? S.ia : S.ia_n(j)), hay = bote(e), tope = paraSubir(e, 0), falta = paraIgualar(e, 0), solo = e.a.filter((x, j) => j && !x.fuera && x.fichas > 0).length === 0;
  useViajes(raiz, e, { cada: 130 });
  useEffect(() => setSube(null), [e]);
  const haz = (m: Apuesto) => { const s = juegaPoker(e, m); suena(m.que === 'irse' ? 'paso' : m.que === 'subir' ? 'fichas' : falta || e.turno ? 'ficha' : 'toque'); if (s.ronda > e.ronda || s.mesa.length > e.mesa.length) suena('carta', { cuando: 0.25 }); g.pon(s, true); };
  useIa<Apuesto>(!mia && !e.cierre, 'poker', e, p.op.nivel, haz, yo.fuera ? 450 : 950);
  // En cuanto alguien se queda sin fichas se acaba, y gana quien tenga más.
  const quedan = quedanPoker(e), fin = !!e.cierre && quedan.length < e.a.length, mas = Math.max(...e.a.map(x => x.fichas)), punta = e.a.flatMap((x, j) => (x.fichas === mas ? [j] : [])), truenan = e.a.flatMap((x, j) => (x.fichas ? [] : [j]));
  useEffect(() => {
    if (!e.cierre) return;
    const l = e.cierre.lleva.flatMap((n, j) => (n > 0 ? [j] : [])), t = setTimeout(() => { suena(l.includes(0) ? 'bien' : yo.fuera ? 'termina' : 'mal'); for (const j of l) { const c = raiz.current?.querySelector(`[data-j="${j}"]`); grita(c, `+${e.cierre!.lleva[j]}`, 'feliz'); if (!j) estalla(c, undefined, 16); } }, 500);
    if (fin) p.termina({ gano: punta.length > 1 && punta.includes(0) ? null : punta[0] === 0, t: !yo.fichas ? 'Te quedaste sin fichas' : punta.length > 1 && punta.includes(0) ? S.empate : punta[0] === 0 ? '¡Ganaste con más fichas!' : S.ganaUno(nombre(punta[0])), sub: `${yo.fichas ? `${truenan.map(nombre).join(' y ')} se quedó sin fichas. ` : ''}Duró ${e.mano} ${e.mano === 1 ? 'mano' : 'manos'}.` }, 2800);
    return () => clearTimeout(t);
  }, [e.cierre]);
  const c = e.cierre, ganan = c ? c.lleva.flatMap((n, j) => (n > 0 ? [j] : [])) : [], traigo = yo.cartas.length ? manoDePoker(mejorMano([...yo.cartas, ...e.mesa])) : '';
  const medio = Math.max(tope.min, Math.min(tope.max, e.alto + Math.round((hay + falta) / 2))), lleno = Math.max(tope.min, Math.min(tope.max, e.alto + hay + falta)), v = sube ?? tope.min, puedoSubir = tope.max > e.alto && !solo;
  return <div ref={raiz} className="mesa-solo">
    <div className="rivales">{e.a.slice(1).map((x, i) => { const j = i + 1, ve = !!c?.ensena && !x.fuera; return <div key={j} className="rival" data-j={j} data-d={j} data-toca={(!c && e.turno === j) || undefined} data-fuera={x.fuera || undefined} data-gana={ganan.includes(j) || undefined}>
      <span className="rival-n"><i className="bando-ficha" /><b>{nombre(j)}</b>{e.boton === j && <em title="Reparte">R</em>}</span>
      <span className="cartas rival-c">{(x.cartas.length ? x.cartas : [-1, -1]).map((n, k) => <span key={k}><CartaInglesa n={ve ? n : -1} chica /></span>)}</span>
      <Cuantas n={x.fichas} /><small>{ve ? manoDePoker(c!.jugada[j]!) : !x.fichas && x.fuera && !x.total ? 'sin fichas' : DIJO[x.dijo] ?? x.dijo}{x.puesto > 0 && !x.fuera && !c ? ` ${x.puesto}` : ''}</small></div>; })}</div>
    <div className="pano-solo pk-mesa">
      <span className="bote"><Pila n={hay} /><b>{hay}</b><small>en el bote</small></span>
      <div className="cartas poker-mesa">{Array.from({ length: 5 }, (_, i) => <span key={i}>{e.mesa[i] === undefined ? <i className="hueco" /> : <span className="pk-c" data-v={`m${e.mano}-${i}`} data-de=".bote"><CartaInglesa n={e.mesa[i]} /></span>}</span>)}</div>
      <p className="pk-dice" role="status">{c ? `${ganan.map(nombre).join(' y ')} ${ganan.length > 1 ? 'se reparten' : ganan[0] === 0 ? 'te llevas' : 'se lleva'} ${ganan.length > 1 ? 'el bote' : c.lleva[ganan[0]]}${c.ensena ? ` · ${manoDePoker(c.jugada[ganan[0]]!)}` : ''}` : mia ? (falta ? `Te cuesta ${falta} seguir` : 'Te toca: nadie ha subido') : `Le toca a ${nombre(e.turno)}`}</p>
      <small>Mano {e.mano} · ciegas {e.ciega / 2} y {e.ciega}</small>
    </div>
    <div className="pk-yo" data-j="0" data-fuera={yo.fuera || undefined} data-gana={ganan.includes(0) || undefined}><div className="cartas">{yo.cartas.map((n, k) => <span key={k} data-v={`y${e.mano}-${k}`} data-de=".bote" aria-label={nombreIngles(n)}><CartaInglesa n={n} /></span>)}</div>
      <div><b>{yo.fuera ? 'Te fuiste' : conAyuda(p) || c?.ensena ? traigo : 'Tus cartas'}</b><span className="pk-fichas"><Cuantas n={yo.fichas} /> tuyas{yo.puesto > 0 && !c ? ` · pusiste ${yo.puesto}` : ''}{e.boton === 0 ? ' · repartes' : ''}</span></div></div>
    {c ? !fin && <div className="mandos-solo"><button type="button" className="boton amarillo" data-suena="baraja" onClick={() => g.pon(otraManoPoker(e), true)}>Siguiente mano</button></div>
      : sube !== null && mia ? <div className="pk-sube"><div className="pk-cuanto"><button type="button" className="redondo" aria-label="Menos" onClick={() => setSube(Math.max(tope.min, v - e.ciega))}>−</button><b>{v === tope.max ? `Todo: ${v}` : `Hasta ${v}`}</b><button type="button" className="redondo" aria-label="Más" onClick={() => setSube(Math.min(tope.max, v + e.ciega))}>+</button></div>
        <input type="range" aria-label="Cuánto subir" min={tope.min} max={tope.max} value={v} onChange={ev => setSube(Number(ev.target.value))} />
        <div className="pk-atajos">{([['Mínimo', tope.min], ['½ bote', medio], ['Bote', lleno], ['Todo', tope.max]] as const).map(([t, n]) => <button key={t} type="button" data-suena="ficha" aria-pressed={v === n} onClick={() => setSube(n)}>{t}</button>)}</div>
        <div className="dos-botones"><button type="button" className="boton oscuro" onClick={() => setSube(null)}>{S.volver}</button><button type="button" className="boton amarillo" data-suena="" onClick={() => haz({ que: 'subir', a: v })}>Subir</button></div></div>
        : <div className="mandos-solo pk-botones"><button type="button" className="boton rojo" data-suena="" disabled={!mia} onClick={() => haz({ que: 'irse' })}>Me voy</button><button type="button" className="boton blanco" data-suena="" disabled={!mia} onClick={() => haz({ que: 'igualar' })}>{falta ? (falta === yo.fichas ? `Todo ${falta}` : `Igualo ${falta}`) : 'Paso'}</button><button type="button" className="boton amarillo" disabled={!mia || !puedoSubir} onClick={() => setSube(tope.min)}>Subir</button></div>}
  </div>;
}

const V = (l: number[]) => vale(l);
export function JVeintiuna(p: Juega<Veintiuna>) {
  const g = usePartida<Veintiuna>(p, () => nuevaVeintiuna(p.op.nivel)), { e } = g, raiz = useRef<HTMLDivElement>(null), [dice, di] = useDice(), [salen, setSalen] = useState(2);
  useViajes(raiz, `${e.mano} ${e.fase} ${e.manos.map(m => m.cartas.length).join()} ${salen}`, { cada: 150 });
  const pon = (x: Veintiuna, s: Parameters<typeof suena>[0]) => { suena(s); g.pon(x, true); };
  useLuego(e.fase === 'casa', 750, () => { const s = cierraCasa(e); setSalen(2); pon(s, 'voltea'); }, e);
  // La casa saca sus cartas de una en una.
  useLuego(e.fase === 'cierre' && salen < e.casa.length, 700, () => { suena('carta'); setSalen(salen + 1); }, salen);
  const visto = e.fase === 'cierre' && salen >= e.casa.length, va = e.manos.reduce((a, m) => a + (m.gana ?? 0), 0), fin = seAcabo(e);
  useEffect(() => {
    if (!visto) return;
    suena(va > 0 ? 'bien' : va < 0 ? 'mal' : 'termina', { cuando: 0.3 }); const n = raiz.current?.querySelector('.v21-yo');
    if (va > 0) estalla(n, undefined, 18, 0.2); if (va) grita(n, `${va > 0 ? '+' : '−'}${Math.abs(va)}`, va > 0 ? 'feliz' : 'malo');
    if (fin) p.termina({ gano: e.fichas > 100, t: e.fichas > 100 ? '¡Le ganaste a la casa!' : e.fichas < 5 ? 'Te quedaste sin fichas' : e.fichas === 100 ? 'Quedaste como empezaste' : 'Ganó la casa', sub: e.fichas < 5 ? `En la mano ${e.mano}.` : 'Empezaste con 100.', marca: e.fichas }, 2200);
  }, [visto]);
  const casa = e.fase === 'cierre' ? e.casa.slice(0, salen) : e.casa, tapada = e.nivel !== 'facil' && (e.fase === 'juega' || e.fase === 'casa'), m = e.manos[e.cual];
  const Dijo = ({ l, chico }: { l: number[]; chico?: boolean }) => { const v = V(l); return <b className="vale" data-tono={v > 21 ? 'mal' : v === 21 ? 'bien' : undefined} data-chico={chico}>{v > 21 ? `${v} · se pasó` : l.length === 2 && v === 21 ? '¡21!' : v}</b>; };
  return <div ref={raiz} className="mesa-solo">
    <Bando d={0} nombre={`Mano ${e.mano} de ${MANOS}`} toca={false}><Cuantas n={e.fichas} /></Bando>
    {e.fase === 'apuesta' ? <div className="v21-apuesta pano-solo"><h2>¿Cuánto apuestas?</h2><Apuesta key={e.mano} tengo={e.fichas} puesta={0} listo={false} ocupado={false} apostar={n => { setSalen(2); pon(apuesta(e, n), 'baraja'); }} /></div> : <>
      <div className="pano-solo v21-casa"><span className="pano-t">La casa {!tapada && <Dijo l={casa} />}</span><div className="cartas">{casa.map((n, i) => <span key={i} data-v={`c${e.mano}-${i}`} data-de=".mazo-solo .naipe"><CartaInglesa n={tapada && !i ? -1 : n} /></span>)}</div><span className="mazo-solo suelto"><CartaInglesa n={-1} /></span></div>
      <div className="v21-manos" data-n={e.manos.length}>{e.manos.map((x, k) => <div key={k} className="pano-solo v21-yo" data-va={(e.fase === 'juega' && k === e.cual) || undefined} data-gana={visto && x.gana! > 0 ? true : undefined} data-pierde={visto && x.gana! < 0 ? true : undefined}>
        <span className="pano-t">{e.manos.length > 1 ? `Mano ${k + 1}` : S.tu} {(p.op.nivel !== 'dificil' || e.fase !== 'juega') && <Dijo l={x.cartas} />}</span><div className="cartas" data-n={x.cartas.length}>{x.cartas.map((n, i) => <span key={`${i} ${n}`} data-v={`y${e.mano}-${k}-${i}-${n}`} data-de=".mazo-solo .naipe"><CartaInglesa n={n} /></span>)}</div>
        <span className="bote"><Pila n={x.apuesta} /><b>{x.apuesta}</b><small>{visto ? (x.gana! > 0 ? `ganas ${x.gana}` : x.gana! < 0 ? 'se la lleva la casa' : 'empate: te la regresan') : 'apostadas'}</small></span></div>)}</div>
      <Dice t={dice || (e.fase === 'juega' ? '¿Qué haces?' : visto ? '' : 'Juega la casa…')} />
      {e.fase === 'juega' && m && <div className="v21-botones"><button type="button" className="boton verde" data-suena="" onClick={() => { const s = otra(e); if (V([...m.cartas, e.mazo[0]]) > 21) { di('Te pasaste.'); chispas(raiz.current?.querySelector('.v21-yo[data-va]'), 8); } pon(s, 'carta'); }}><Icono de="mas" />Otra</button><button type="button" className="boton rojo" data-suena="" onClick={() => pon(planto(e), 'ficha')}><Icono de="mano" />Me planto</button><button type="button" className="boton oscuro" data-suena="" disabled={!puedeDoblar(e)} onClick={() => pon(dobla(e), 'fichas')}>Doblar</button><button type="button" className="boton oscuro" data-suena="" disabled={!puedeSeparar(e)} onClick={() => pon(separa(e), 'voltea')}>Separar</button></div>}
      {visto && !fin && <div className="mandos-solo"><button type="button" className="boton amarillo" data-suena="baraja" onClick={() => g.pon(otraVeintiuna(e), true)}>Siguiente mano</button></div>}
    </>}
  </div>;
}
