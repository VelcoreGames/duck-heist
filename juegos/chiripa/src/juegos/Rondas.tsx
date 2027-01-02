import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { NUMEROS, PALOS_ES, letraInglesa, nombreEspanol, nombreIngles, numEspanol, numIngles } from '../baraja';
import { aro, brinca, chispas, coloresDe, estalla, grita, sacude } from '../efectos';
import { PALOS, nombreNaipe, ordenar, paloDe, valorDe } from '../naipes';
import { usePartida, type Juega } from '../partida';
import { pideJugada, useIa, useLuego } from '../piensa';
import { conAyuda } from '../ayuda';
import { Apuesta, CartaEspanola, CartaInglesa, Cuantas, Pila } from '../piezas/Baraja';
import { Dado } from '../piezas/Dado';
import { Hoja } from '../piezas/Hoja';
import { Icono } from '../piezas/Icono';
import { Dorso, Figura, Naipe } from '../piezas/Naipe';
import { masAlta, nuevoBurro, paloBurro, recogeBurro, sirvenBurro, tiraBurro, tomaBurro, type Burro } from '../reglas/burro';
import { CARAS_DUDO, cuantosDudo, dudaDudo, enJuego, nuevoDudo, otraDudo, pujaDudo, sube, type DiceDudo, type Dudo } from '../reglas/dudo';
import { DE_MENTIROSA, creeMentirosa, dichoMentirosa, dudaMentirosa, llevaMentirosa, nuevaMentirosa, numMentirosa, poneMentirosa, type Mentirosa } from '../reglas/mentirosa';
import { LIMITE, nuevaPiedad, ponePiedad, puedePiedad, quedan, tomaPiedad, type Piedad, type PonePiedad } from '../reglas/piedad';
import { MANOS as MANOS_P, alto, arribaP, ganoP, nuevoPresidente, opcionesP, otraP, pasaP, tiraP, type Presidente } from '../reglas/presidente';
import { MANOS, TOPE, acaboSiete, apuestaSiete, cierraSiete, dichoMedios, medios, nuevaSiete, otraSiete, pideSiete, plantaSiete, type Siete } from '../reglas/siete';
import { suena } from '../sonidos';
import { S } from '../textos';
import { Mando } from '../pantallas/Marco';
import { Ayuda, Trae } from './Cartas';
import { Bando, Dice, useDice } from './Tablero';
import { useArrastre } from './arrastra';
import { useViajes } from './viajes';

const nombreDe = (gente: number) => (j: number) => (j === 0 ? S.tu : gente === 2 ? S.ia : S.ia_n(j));
/** Los demás, arriba de la mesa. */
const Rivales = ({ n, toca, piensa, nombre, lleva }: { n: number; toca: number | null; piensa?: boolean; nombre: (j: number) => string; lleva: (j: number) => ReactNode }) => <div className="bandos" data-n={n - 1}>{Array.from({ length: n - 1 }, (_, i) => i + 1).map(j => <div key={j} data-j={j}><Bando d={j} nombre={nombre(j)} toca={toca === j} piensa={piensa && toca === j}>{lleva(j)}</Bando></div>)}</div>;
/** De cuántas en cuántas se acomoda la mano, según las que traigas. */
const ancho = (n: number) => (n > 30 ? 'monton' : n > 21 ? 'todas' : n > 14 ? 'muchas' : n > 12 || n === 7 ? 'varias' : undefined);

// ---- Siete y media
export function JSiete(p: Juega<Siete>) {
  const g = usePartida<Siete>(p, () => nuevaSiete(p.op.nivel)), { e } = g, raiz = useRef<HTMLDivElement>(null), [salen, setSalen] = useState(1);
  useViajes(raiz, `${e.mano} ${e.fase} ${e.mia.length} ${salen}`, { cada: 150 });
  const pon = (x: Siete, s: Parameters<typeof suena>[0]) => { suena(s); g.pon(x, true); };
  useLuego(e.fase === 'casa', 800, () => { const s = cierraSiete(e); setSalen(1); pon(s, 'voltea'); }, e);
  // La casa saca sus cartas de una en una.
  useLuego(e.fase === 'cierre' && salen < e.casa.length, 750, () => { suena('carta'); setSalen(salen + 1); }, salen);
  const visto = e.fase === 'cierre' && salen >= e.casa.length, va = e.gana ?? 0, fin = acaboSiete(e), v = medios(e.mia);
  useEffect(() => {
    if (!visto) return;
    suena(va > 0 ? 'bien' : va < 0 ? 'mal' : 'termina', { cuando: 0.3 }); const n = raiz.current?.querySelector('.v21-yo');
    if (va > 0) estalla(n, undefined, v === TOPE ? 30 : 18, 0.2); if (va) grita(n, `${va > 0 ? '+' : '−'}${Math.abs(va)}`, va > 0 ? 'feliz' : 'malo');
    if (fin) p.termina({ gano: e.fichas > 100, t: e.fichas > 100 ? '¡Le ganaste a la casa!' : e.fichas < 5 ? 'Te quedaste sin fichas' : e.fichas === 100 ? 'Quedaste como empezaste' : 'Ganó la casa', sub: e.fichas < 5 ? `En la mano ${e.mano}.` : 'Empezaste con 100.', marca: e.fichas }, 2200);
  }, [visto]);
  const casa = e.fase === 'cierre' ? e.casa.slice(0, salen) : e.casa, tapada = e.nivel !== 'facil' && e.fase !== 'cierre';
  const Dijo = ({ l }: { l: number[] }) => { const m = medios(l); return <b className="vale" data-tono={m > TOPE ? 'mal' : m === TOPE ? 'bien' : undefined}>{m > TOPE ? `${dichoMedios(m)} · se pasó` : m === TOPE ? '¡7½!' : dichoMedios(m)}</b>; };
  return <div ref={raiz} className="mesa-solo">
    <Bando d={0} nombre={`Mano ${e.mano} de ${MANOS}`} toca={false}><Cuantas n={e.fichas} /></Bando>
    {e.fase === 'apuesta' ? <div className="v21-apuesta pano-solo"><h2>¿Cuánto apuestas?</h2><Apuesta key={e.mano} tengo={e.fichas} puesta={0} listo={false} ocupado={false} apostar={n => { setSalen(1); pon(apuestaSiete(e, n), 'baraja'); }} /></div> : <>
      <div className="pano-solo v21-casa"><span className="pano-t">La casa {!tapada && <Dijo l={casa} />}</span><div className="cartas">{casa.map((n, i) => <span key={i} data-v={`c${e.mano}-${i}`} data-de=".mazo-solo .naipe"><CartaEspanola n={tapada ? -1 : n} /></span>)}</div><span className="mazo-solo suelto"><Dorso /></span></div>
      <div className="v21-manos" data-n="1"><div className="pano-solo v21-yo" data-va={e.fase === 'juega' || undefined} data-gana={(visto && va > 0) || undefined} data-pierde={(visto && va < 0) || undefined}>
        <span className="pano-t">{S.tu} {(p.op.nivel !== 'dificil' || e.fase !== 'juega') && <Dijo l={e.mia} />}</span><div className="cartas" data-n={e.mia.length}>{e.mia.map((n, i) => <span key={`${i} ${n}`} data-v={`y${e.mano}-${i}`} data-de=".mazo-solo .naipe"><CartaEspanola n={n} /></span>)}</div>
        <span className="bote"><Pila n={e.apuesta} /><b>{e.apuesta}</b><small>{visto ? (va > 0 ? `ganas ${va}` : va < 0 ? 'se la lleva la casa' : 'empate: te la regresan') : 'apostadas'}</small></span></div></div>
      <Dice t={e.fase === 'juega' ? conAyuda(p) ? `Te faltan ${dichoMedios(TOPE - v)}. ¿Pides otra?` : '¿Pides otra?' : visto ? '' : v > TOPE ? 'Te pasaste.' : 'Juega la casa…'} />
      {e.fase === 'juega' && <div className="v21-botones"><button type="button" className="boton verde" data-suena="" onClick={() => { const s = pideSiete(e); if (medios(s.mia) > TOPE) { chispas(raiz.current?.querySelector('.v21-yo'), 8); sacude(raiz.current?.querySelector('.v21-yo')); } pon(s, 'carta'); }}><Icono de="mas" />Otra</button><button type="button" className="boton rojo" data-suena="" onClick={() => pon(plantaSiete(e), 'ficha')}><Icono de="mano" />Me planto</button></div>}
      {visto && !fin && <div className="mandos-solo"><button type="button" className="boton amarillo" data-suena="baraja" onClick={() => g.pon(otraSiete(e), true)}>Siguiente mano</button></div>}
    </>}
  </div>;
}

// ---- Dudo
const DE_DADO = ['', 'unos', 'doses', 'treses', 'cuatros', 'cincos', 'seises'], UN_DADO = ['', 'un uno', 'un dos', 'un tres', 'un cuatro', 'un cinco', 'un seis'];
const dichoDudo = (n: number, c: number) => (n === 1 ? UN_DADO[c] : `${n} ${DE_DADO[c]}`);
export function JDudo(p: Juega<Dudo>) {
  const gente = Number(p.op.gente), g = usePartida<Dudo>(p, () => nuevoDudo(gente)), { e } = g, raiz = useRef<HTMLDivElement>(null), nombre = nombreDe(gente);
  const mia = !e.cierre && e.gana === null && e.turno === 0, c = e.cierre, pu = e.puja, todos = enJuego(e), base = (): { n: number; c: number } => (!pu ? { n: 1, c: 2 } : pu.c < 6 ? { n: pu.n, c: pu.c + 1 } : { n: pu.n + 1, c: 2 }), [va, setVa] = useState(base), [pista, setPista] = useState<'duda' | 'sube' | null>(null);
  useEffect(() => { setVa(base()); setPista(null); }, [e]);
  const caja = (j: number) => raiz.current?.querySelector(`[data-j="${j}"]`);
  const haz = (q: DiceDudo) => { if (q) { suena(e.turno ? 'toque' : 'ficha'); g.pon(pujaDudo(e, q.n, q.c), true); } else { suena('lanza'); grita(caja(e.turno), '¡Dudo!', e.turno ? 'malo' : 'feliz'); sacude(raiz.current?.querySelector('.du-mesa'), 6); g.pon(dudaDudo(e), true); } };
  useIa<DiceDudo>(!mia && !c && e.gana === null, 'dudo', e, p.op.nivel, haz, 1150);
  // Si perdiste tu último dado, hasta ahí llegaste: no hace falta ver cómo acaban los demás.
  const fuera = !!c && c.pierde === 0 && e.dados[0].length === 1, solo = !!c && e.dados.filter((l, j) => l.length - (j === c.pierde ? 1 : 0) > 0).length === 1, gano = solo && c!.pierde !== 0;
  useEffect(() => {
    if (!c) return;
    const t = setTimeout(() => { suena(c.pierde ? 'bien' : 'mal'); grita(caja(c.pierde), '−1 dado', 'malo'); sacude(caja(c.pierde)); if (c.pierde && c.duda === 0) estalla(raiz.current?.querySelector('.du-mesa'), undefined, 16); }, 900);
    if (fuera || gano) p.termina({ gano, t: gano ? S.ganaste : 'Te quedaste sin dados', sub: gano ? `Con ${e.dados[0].length} ${e.dados[0].length === 1 ? 'dado' : 'dados'} todavía.` : `En la ronda ${e.ronda}.` }, 2600);
    return () => clearTimeout(t);
  }, [c]);
  const sirve = (d: number) => !!c && !!pu && (d === pu.c || d === 1), puede = mia && sube(pu, va.n, va.c), cambia = (n: number, k: number) => setVa({ n: Math.max(1, Math.min(todos, n)), c: k });
  return <div ref={raiz} className="mesa-solo">
    <div className="rivales">{e.dados.slice(1).map((l, i) => { const j = i + 1, dijo = e.dichas.filter(x => x.j === j).at(-1); return <div key={j} className="rival du-rival" data-j={j} data-d={j} data-toca={(!c && e.turno === j) || undefined} data-fuera={!l.length || undefined}>
      <span className="rival-n"><i className="bando-ficha" /><b>{nombre(j)}</b></span>
      <span className="du-tapa" data-abre={c ? '' : undefined} role="img" aria-label={`${l.length} dados`}>{c ? l.map((d, k) => <span key={k} data-va={sirve(d) || undefined}><Dado n={d} /></span>) : l.length > 0 && <><svg viewBox="0 0 60 50" aria-hidden="true"><path d="M14 5H46L55 43A25 6 0 0 1 5 43Z" className="du-vaso" /><path d="M9 31L7.500 37A25 6 0 0 0 52.500 37L51 31A23 5 0 0 1 9 31Z" className="du-franja" /><ellipse cx="30" cy="5.500" rx="16" ry="4" className="du-fondo" /></svg><strong>{l.length}</strong></>}</span>
      <small>{!l.length ? 'sin dados' : dijo ? dichoDudo(dijo.n, dijo.c) : ' '}</small></div>; })}</div>
    <div className="pano-solo du-mesa" data-toca={mia || undefined}>
      {pu ? <><small>{pu.j === 0 ? 'Dijiste que hay' : `${nombre(pu.j)} dice que hay`}</small><p className="du-puja" key={`${pu.n} ${pu.c}`}><b>{pu.n}</b><Dado n={pu.c} /></p></> : <><small>{`Ronda ${e.ronda}`}</small><h2>{e.turno === 0 ? 'Abres tú' : `Abre ${nombre(e.turno)}`}</h2></>}
      <p role="status">{c ? `Había ${dichoDudo(c.hay, pu!.c)}. ${c.pierde === 0 ? 'Pierdes un dado.' : `${nombre(c.pierde)} pierde un dado.`}` : mia ? (pu ? '¿Subes, o lo dudas?' : 'Di cuántos hay entre todos.') : `Le toca a ${nombre(e.turno)}`}</p>
      <small>{todos} dados en la mesa · los unos valen por cualquiera</small>
    </div>
    <div className="du-yo" data-j="0"><Bando d={0} nombre={S.tu} toca={mia} yo><small>{pu && !c && conAyuda(p) ? `tienes ${cuantosDudo(e.dados[0], pu.c)} de esos` : ''}</small></Bando><div className="du-mios">{e.dados[0].map((d, k) => <span key={`${e.ronda} ${k}`} data-va={sirve(d) || undefined}><Dado n={d} /></span>)}</div></div>
    {c ? !(fuera || gano) && <div className="mandos-solo"><button type="button" className="boton amarillo" data-suena="fichas" onClick={() => g.pon(otraDudo(e), true)}>Tirar otra vez</button></div> : <div className="du-dice" data-apagado={!mia || undefined}>
      <div className="du-cuantos"><button type="button" className="redondo" aria-label="Menos" disabled={!mia || va.n <= 1} onClick={() => cambia(va.n - 1, va.c)}>−</button><b aria-live="polite">{va.n}</b><button type="button" className="redondo" aria-label="Más" disabled={!mia || va.n >= todos} onClick={() => cambia(va.n + 1, va.c)}>+</button>
        <div>{CARAS_DUDO.map(k => <button key={k} type="button" data-suena="toque" disabled={!mia} aria-pressed={va.c === k} aria-label={DE_DADO[k]} onClick={() => cambia(va.n, k)}><Dado n={k} /></button>)}</div></div>
      <div className="dos-botones"><button type="button" className="boton rojo" data-suena="" data-pista={pista === 'duda' || undefined} disabled={!mia || !pu} onClick={() => haz(null)}>¡Dudo!</button><button type="button" className="boton amarillo" data-suena="" data-pista={pista === 'sube' || undefined} disabled={!puede} onClick={() => haz(va)}>{mia && !puede ? 'Tienes que subir' : `Digo ${dichoDudo(va.n, va.c)}`}</button></div>
      <Ayuda apagado={!mia} alTocar={() => void pideJugada<DiceDudo>('dudo', e, 'dificil').then(q => { if (g.va.current !== e) return; suena('prende'); if (q) setVa(q); setPista(q ? 'sube' : 'duda'); })} />
    </div>}
  </div>;
}

// ---- Burro castigado
export function JBurro(p: Juega<Burro>) {
  const gente = Number(p.op.gente), g = usePartida<Burro>(p, () => nuevoBurro(gente)), { e } = g, raiz = useRef<HTMLDivElement>(null), [dice, di] = useDice(), [pista, setPista] = useState<number | null>(null), nombre = nombreDe(gente);
  const fin = e.burro !== null || e.salen.includes(0), va = !fin && !e.cierre, mia = va && e.turno === 0, puedo = va ? sirvenBurro(e) : [], pide = paloBurro(e), mano = useMemo(() => [...e.manos[0]].sort((a, b) => a - b), [e]), gana = e.cierre ? masAlta(e) : null, fac = conAyuda(p);
  useViajes(raiz, e, { fuera: v => (e.ult?.que === 'abre' && Number(v) >= 0 ? `[data-j="${e.ult.j}"]` : null) });
  useEffect(() => setPista(null), [e]);
  const pon = (x: Burro, s: Parameters<typeof suena>[0]) => { suena(s); g.pon(x, true); };
  const caja = (j: number) => raiz.current?.querySelector(`[data-j="${j}"]`), toma = () => { const s = tomaBurro(e); pon(s, e.mazo.length ? 'carta' : 'paso'); };
  useArrastre(raiz, [{ de: '.manita button', a: '.ro-mesa', si: mia, suelta: c => { if (puedo.includes(c)) pon(tiraBurro(e, c), 'carta'); else { suena('error'); sacude(raiz.current?.querySelector('.ro-vuelta')); di('Esa no va: tiene que ser del mismo palo.'); } } }, { de: '.monton', a: '.manita', si: mia && e.mazo.length > 0, nueva: true, suelta: toma }]);
  useIa<number | null>(va && !mia && puedo.length > 0, 'burro', e, p.op.nivel, c => c !== null && pon(tiraBurro(e, c), 'carta'), 800);
  // Quien no tiene del palo, toma de una en una hasta que le salga.
  useLuego(va && !mia && !puedo.length, 480, toma, e);
  useLuego(mia && !puedo.length && !e.mazo.length, 1300, toma, e);
  useLuego(e.cierre && !fin, 1400, () => { const s = recogeBurro(e); pon(s, 'saca'); if (s.burro === null) di(s.turno === 0 ? 'Abres tú: tira la que quieras.' : `Abre ${nombre(s.turno)}.`); }, e);
  useEffect(() => {
    const u = e.ult; if (!u) return;
    if (u.que === 'toma') { if (!sirvenBurro(e).length && u.n! % 3 === 0) sacude(caja(u.j)); if (sirvenBurro(e).length && u.n! > 1) grita(caja(u.j), `+${u.n}`, 'malo'); di(u.j ? `${nombre(u.j)} va tomando: ${u.n}.` : !fac ? `Tomaste ${u.n}.` : sirvenBurro(e).length ? '¡Por fin! Ya puedes tirar.' : `Llevas ${u.n}. Sigue tomando.`); }
    else if (u.que === 'pasa') di(u.j ? `${nombre(u.j)} no tiene y ya no hay montón: pasa.` : 'No tienes y ya no hay montón: pasas.');
    else if (u.que === 'tira' && !e.manos[u.j].length) { suena('verde', { cuando: 0.2 }); grita(caja(u.j), '¡Me salvé!', 'feliz'); }
  }, [e.ult]);
  useEffect(() => { if (fin) { const yo = e.salen.indexOf(0); p.termina(yo === 0 ? { gano: true, t: S.ganaste, sub: `Te quedaste sin cartas en ${e.n} tiradas.` } : yo > 0 ? { gano: null, t: 'Te salvaste', sub: 'No saliste primero, pero tampoco eres el burro.' } : { gano: false, t: '¡Eres el burro!', sub: `Te quedaste con ${e.manos[0].length} ${e.manos[0].length === 1 ? 'carta' : 'cartas'}.` }, 1300); } }, [fin]);
  return <div ref={raiz} className="mesa-solo">
    <Rivales n={gente} toca={va ? e.turno : null} piensa nombre={nombre} lleva={j => (e.manos[j].length ? <Trae n={e.manos[j].length} /> : <small>listo</small>)} />
    <div className="pano-solo ro-mesa">
      <button type="button" className="monton" data-suena="" data-llama={(fac && mia && !puedo.length && e.mazo.length > 0) || undefined} disabled={!mia || (puedo.length > 0 && (fac || pide === null || !e.mazo.length))} aria-label={`Tomar una. Quedan ${e.mazo.length}`} onClick={toma}>{e.mazo.length ? <Dorso /> : <i className="hueco" />}<span className="monton-t">{e.mazo.length ? 'Tomar' : 'Pasar'}</span><small>{e.mazo.length ? `Quedan ${e.mazo.length}` : 'Ya no hay'}</small></button>
      <div className="ro-vuelta" data-n={gente}>{e.mesa.map(x => <span key={x.c} data-gana={gana?.c === x.c || undefined} data-pierde={(gana && gana.c !== x.c) || undefined}><span data-v={x.c} data-de={x.j ? `[data-j="${x.j}"]` : undefined}><CartaEspanola n={x.c} /></span><small>{nombre(x.j)}</small></span>)}{!e.mesa.length && <p>{fin ? '' : mia ? 'Abres tú' : `Abre ${nombre(e.turno)}`}</p>}</div>
    </div>
    <Dice t={e.cierre ? `${gana!.j === 0 ? 'Ganas la vuelta' : `Gana ${nombre(gana!.j)}`} con ${NUMEROS[numEspanol(gana!.c)].toLowerCase()}.` : mia && !puedo.length && e.ult?.j !== 0 && (fac || !e.mazo.length) ? (e.mazo.length ? `No tienes ${PALOS_ES[pide!].t.toLowerCase()}: toma del montón.` : 'No tienes y ya no hay montón.') : dice || (mia ? (pide === null ? 'Tira la que quieras.' : `Van ${PALOS_ES[pide].t.toLowerCase()}.`) : '')} />
    <div data-j="0" className="manita" data-n={ancho(mano.length)} data-turno={(mia && fac) || undefined} data-mia={mia || undefined}>{mano.map((c, i) => <button key={c} type="button" data-suena="" data-k={c} data-sirve={(fac && mia && puedo.includes(c)) || undefined} data-pista={pista === c || undefined} style={{ '--i': i } as never} aria-label={nombreEspanol(c)} onClick={ev => { if (!mia) return; if (puedo.includes(c)) pon(tiraBurro(e, c), 'carta'); else { suena('error'); sacude(ev.currentTarget); } }}><span data-v={c} data-de=".monton .naipe"><CartaEspanola n={c} /></span></button>)}</div>
    <Ayuda apagado={!mia || (fac && !puedo.length)} alTocar={() => !puedo.length ? di('No traes de ese palo: toma una.') : void pideJugada<number | null>('burro', e, 'dificil').then(c => { if (g.va.current === e && c !== null) { suena('prende'); setPista(c); brinca(raiz.current?.querySelector(`[data-k="${c}"]`)); } })} />
  </div>;
}

// ---- Mentirosa
export function JMentirosa(p: Juega<Mentirosa>) {
  const gente = Number(p.op.gente), g = usePartida<Mentirosa>(p, () => nuevaMentirosa(gente)), { e } = g, raiz = useRef<HTMLDivElement>(null), [dice, di] = useDice(), [van, setVan] = useState<number[]>([]), [pista, setPista] = useState<boolean | null>(null), nombre = nombreDe(gente);
  const mia = e.gana === null && e.turno === 0 && e.fase !== 've', pone = mia && e.fase === 'pone', duda = mia && e.fase === 'duda', pu = e.puesta, c = e.cierre, mano = useMemo(() => [...e.manos[0]].sort((a, b) => numMentirosa(a) - numMentirosa(b) || a - b), [e]), caja = (j: number) => raiz.current?.querySelector(`[data-j="${j}"]`);
  useViajes(raiz, `${e.n} ${e.fase} ${e.gana}`, { cada: 45, fuera: v => (/^p/.test(v) ? '.me-monton span' : null) });
  useEffect(() => { setVan([]); setPista(null); }, [e]);
  const haz = (q: number[] | boolean) => {
    if (Array.isArray(q)) { suena(q.length > 1 ? 'baraja' : 'carta'); return g.pon(poneMentirosa(e, q), true); }
    if (!q) { if (e.turno === 0) suena('paso'); return g.pon(creeMentirosa(e), true); }
    suena('lanza'); grita(caja(e.turno), '¡Mentirosa!', e.turno ? 'malo' : 'feliz'); sacude(raiz.current?.querySelector('.ro-mesa'), 6); g.pon(dudaMentirosa(e), true);
  };
  useIa<number[] | boolean>(!mia && e.gana === null && e.fase !== 've', 'mentirosa', e, p.op.nivel, haz, e.fase === 'pone' ? 850 : 620);
  useLuego(e.fase === 've' && e.gana === null, 2300, () => { suena('saca'); const n = e.monton.length; di(c!.lleva === 0 ? `Te llevas ${n} ${n === 1 ? 'carta' : 'cartas'}.` : `${nombre(c!.lleva)} se lleva ${n}.`); g.pon(llevaMentirosa(e), true); }, e);
  useEffect(() => { if (!c) return; const t = setTimeout(() => { suena(c.lleva ? 'bien' : 'mal'); grita(caja(c.lleva), `+${e.monton.length}`, 'malo'); if (c.lleva && (c.duda === 0 || pu!.j === 0)) estalla(raiz.current?.querySelector('.ro-mesa'), undefined, 16); }, 700); return () => clearTimeout(t); }, [c]);
  useEffect(() => { if (e.gana !== null) p.termina({ gano: e.gana === 0, t: e.gana === 0 ? S.ganaste : gente > 2 ? S.ganaUno(nombre(e.gana)) : S.perdiste, sub: e.gana === 0 ? 'Te quedaste sin cartas y nadie te cachó.' : `Te quedaron ${e.manos[0].length}.` }, 1100); }, [e.gana]);
  const toca = (x: number) => { if (!pone) return; if (!van.includes(x) && van.length === 4) { suena('error'); return di('Cuatro es lo más que puedes poner.'); } suena('escoge'); setVan(van.includes(x) ? van.filter(y => y !== x) : [...van, x]); }, miente = van.some(x => numMentirosa(x) !== e.toca);
  useArrastre(raiz, [{ de: '.manita button', a: '.me-mesa', si: pone, lleva: x => (van.includes(x) || van.length > 3 ? (van.includes(x) ? van : [x]) : [...van, x]), suelta: (_, _z, l) => haz(l) }]);
  return <div ref={raiz} className="mesa-solo">
    <Rivales n={gente} toca={e.gana === null && e.fase !== 've' ? e.turno : null} piensa nombre={nombre} lleva={j => <Trae n={e.manos[j].length} />} />
    <div className="pano-solo ro-mesa me-mesa">
      <div className="me-monton" role="img" aria-label={`En el montón hay ${e.monton.length}`}><span data-n={Math.min(3, e.monton.length)}>{e.monton.length ? <><Dorso /><Dorso /><Dorso /></> : <i className="hueco" />}</span><small>{e.monton.length ? `${e.monton.length} en el montón` : 'Montón vacío'}</small></div>
      <div className="me-dijo">{pu ? <><small>{pu.j === 0 ? 'Dijiste' : `${nombre(pu.j)} dice`}</small><b>{dichoMentirosa(pu.cartas.length, pu.dijo)}</b><div className="cartas">{pu.cartas.map((x, i) => <span key={`${e.n} ${i}`} data-ve={c ? (numMentirosa(x) === pu.dijo ? 'si' : 'no') : undefined}><span data-v={pu.j ? `p${e.n}-${i}` : x} data-de={pu.j ? `[data-j="${pu.j}"]` : undefined}>{c ? <CartaInglesa n={x} /> : <Dorso />}</span></span>)}</div></> : <><small>{pone ? 'Te toca poner' : `${nombre(e.turno)} pone`}</small><b className="me-toca">{DE_MENTIROSA[e.toca]}</b></>}</div>
    </div>
    <Dice t={c ? `${c.miente ? `¡Mentira! ${pu!.j === 0 ? 'Te cacharon' : `${nombre(pu!.j)} mentía`}` : `Era verdad: ${c.duda === 0 ? 'te equivocaste' : `${nombre(c.duda)} se equivocó`}`}.` : duda ? '¿Le crees?' : dice || (pone ? (van.length && conAyuda(p) ? (miente ? 'Vas a mentir. ¡Que no se note!' : 'Dices la verdad.') : `Escoge de una a cuatro. Las que pongas las dirás como ${DE_MENTIROSA[e.toca]}.`) : e.gana === null ? `Le toca a ${nombre(e.turno)}` : '')} />
    <div data-j="0" className="manita" data-n={ancho(mano.length)} data-escoge={pone || undefined}>{mano.map((x, i) => <button key={x} type="button" data-suena="" data-k={x} disabled={!pone} data-va={conAyuda(p) && numMentirosa(x) === e.toca && e.fase === 'pone' ? '' : undefined} data-sel={van.includes(x) || undefined} aria-pressed={van.includes(x)} style={{ '--i': i } as never} aria-label={nombreIngles(x)} onClick={() => toca(x)}><span data-v={x} data-de=".me-monton"><CartaInglesa n={x} chica={mano.length > 14} /></span></button>)}</div>
    {duda ? <div className="mandos-solo"><button type="button" className="boton oscuro" data-suena="" data-pista={pista === false || undefined} onClick={() => haz(false)}>Le creo</button><button type="button" className="boton rojo" data-suena="" data-pista={pista === true || undefined} onClick={() => haz(true)}>¡Mentirosa!</button><Mando chico icono="foco" t={S.pista} alTocar={() => void pideJugada<boolean>('mentirosa', e, 'dificil').then(q => { if (g.va.current === e) { suena('prende'); setPista(q); } })} /></div>
      : <Ayuda apagado={!pone} alTocar={() => void pideJugada<number[]>('mentirosa', e, 'dificil').then(q => { if (g.va.current === e) { suena('prende'); setVan(q); } })}><button type="button" className="boton amarillo chico-solo" data-suena="" disabled={!pone || !van.length} onClick={() => haz(van)}>{van.length ? `Poner ${dichoMentirosa(van.length, e.toca)}` : `Tocan ${DE_MENTIROSA[e.toca]}`}</button></Ayuda>}
  </div>;
}

// ---- Presidente
const VALOR_P = (c: number) => ({ A: 'ases', J: 'jotas', Q: 'reinas', K: 'reyes' })[letraInglesa(c)] ?? ['doses', 'treses', 'cuatros', 'cincos', 'seises', 'sietes', 'ochos', 'nueves', 'dieces'][numIngles(c)];
const PUESTO = (k: number, n: number) => (k === 0 ? 'Presidente' : k === n - 1 ? 'Al último' : k === 1 ? 'Vicepresidente' : 'En medio');
export function JPresidente(p: Juega<Presidente>) {
  const gente = Number(p.op.gente), g = usePartida<Presidente>(p, () => nuevoPresidente(gente)), { e } = g, raiz = useRef<HTMLDivElement>(null), [dice, di] = useDice(), [van, setVan] = useState<number[]>([]), [pista, setPista] = useState(false), nombre = nombreDe(gente);
  const mia = !e.cierre && e.turno === 0, ops = useMemo(() => (mia ? opcionesP(e) : []), [e]), sirven = new Set(ops.map(l => alto(l[0]))), arriba = arribaP(e), fin = ganoP(e), fuera = e.salen.includes(0), mano = e.manos[0], caja = (j: number) => raiz.current?.querySelector(`[data-j="${j}"]`);
  useViajes(raiz, e, { cada: 50 });
  useEffect(() => { setVan([]); setPista(false); }, [e]);
  const haz = (l: number[] | null) => { suena(!l ? 'paso' : alto(l[0]) === 12 ? 'lanza' : 'carta'); g.pon(l ? tiraP(e, l) : pasaP(e), true); };
  useIa<number[] | null>(!mia && !e.cierre, 'presidente', e, p.op.nivel, haz, fuera ? 380 : 850);
  // Fuera de fácil nadie te avisa que no tienes con qué: tú pasas.
  const fac = conAyuda(p), nada = fac && mia && !ops.length;
  useLuego(nada, 1100, () => haz(null), e);
  const tirar = (van: number[]) => { if (ops.some(l => l.length === van.length && alto(l[0]) === alto(van[0]))) return haz(van); suena('mal'); sacude(raiz.current?.querySelector('.ro-mesa')); setVan([]); di(arriba && van.length !== arriba.length ? `Van de ${arriba.length} en ${arriba.length}.` : 'Tiene que ser más alta.'); };
  useEffect(() => {
    const u = e.ult; if (!u) return;
    if (u.l && !e.manos[u.j].length) { suena('verde', { cuando: 0.2 }); grita(caja(u.j), e.salen[0] === u.j ? '¡Presidente!' : '¡Listo!', 'feliz'); }
    if (u.que === 'limpia') { aro(raiz.current?.querySelector('.ro-mesa'), '#f2b632', 130); di(u.j ? `${nombre(u.j)} limpió la mesa con ${u.l!.length > 1 ? 'doses' : 'un dos'}.` : '¡Limpiaste la mesa!'); }
    else if (u.que === 'pasa') { if (u.j) di(`${nombre(u.j)} pasa.`); else if (nada || !e.mesa.length) di('Pasaste.'); }
  }, [e.ult]);
  useEffect(() => { if (!e.cierre) return; suena(e.salen[0] === 0 ? 'bien' : e.salen.at(-1) === 0 ? 'mal' : 'termina', { cuando: 0.4 }); if (fin !== null) p.termina({ gano: fin === 0, t: fin === 0 ? '¡Presidente!' : S.ganaUno(nombre(fin)), sub: `Juntaste ${e.puntos[0]} ${e.puntos[0] === 1 ? 'punto' : 'puntos'} en ${MANOS_P} manos.` }, 2600); }, [e.cierre]);
  const toca = (c: number) => {
    const v = alto(c), de = mano.filter(x => alto(x) === v), n = van.length && alto(van[0]) === v ? van.length : 0;
    if (mia && !fac) { suena('escoge'); return setVan(!van.length || alto(van[0]) !== v ? [c] : van.includes(c) ? van.filter(x => x !== c) : [...van, c]); }
    if (!mia || !sirven.has(v)) { if (mia) { suena('error'); sacude(raiz.current?.querySelector(`[data-k="${c}"]`)); } return; }
    suena('escoge'); setVan(arriba ? (n ? [] : de.slice(0, arriba.length)) : n ? de.slice(0, n - 1) : de);
  };
  // Se lleva las que ya escogiste. En fácil, además, se junta con sus iguales si la mesa las pide.
  useArrastre(raiz, [{ de: '.manita button', a: '.ro-mesa', si: mia, lleva: c => { const v = alto(c), ya = van.length && alto(van[0]) === v ? [...van.filter(x => x !== c), c] : [c], faltan = (arriba?.length ?? 1) - ya.length; return fac && faltan > 0 ? [...ya, ...mano.filter(x => alto(x) === v && !ya.includes(x)).slice(0, faltan)] : ya; }, suelta: (_, _z, l) => tirar(l) }]);
  const ca = e.cambio, n0 = (l: number[]) => l.map(letraInglesa).join(' y '), trato = ca && !e.n ? (ca.jefe === 0 ? `Por ser Presidente te dieron ${n0(ca.sube)}, y diste ${n0(ca.baja)}.` : ca.cola === 0 ? `Quedaste al último: diste ${n0(ca.sube)} y te dieron ${n0(ca.baja)}.` : '') : '', limpia = !e.mesa.length && e.ult?.que === 'limpia' ? e.ult.l! : null;
  return <div ref={raiz} className="mesa-solo">
    <Rivales n={gente} toca={e.cierre ? null : e.turno} piensa nombre={nombre} lleva={j => (!e.salen.includes(j) ? e.pasaron[j] && !e.cierre ? <small>pasó · {e.manos[j].length}</small> : <Trae n={e.manos[j].length} /> : <small>{e.salen.indexOf(j) + 1}.º</small>)} />
    <div className="pano-solo ro-mesa pr-mesa">
      {e.cierre ? <div className="es-cuenta"><h2>Mano {e.mano} de {MANOS_P}</h2><table><tbody>{e.salen.map((j, k) => <tr key={j} data-yo={j === 0 || undefined}><th scope="row">{nombre(j)}</th><td>{PUESTO(k, gente)}</td><td data-gana={e.puntos[j] === Math.max(...e.puntos) || undefined}>{e.puntos[j]} pts</td></tr>)}</tbody></table></div>
        : arriba || limpia ? <><div className="pr-abajo" aria-hidden="true">{e.mesa.slice(-3, -1).map((l, i) => <span key={i} className="cartas">{l.map(c => <span key={c}><span data-v={c}><CartaInglesa n={c} chica /></span></span>)}</span>)}</div>
          <div className="cartas pr-arriba" data-va={limpia ? 'no' : undefined}>{(arriba ?? limpia)!.map(c => <span key={c}><span data-v={c} data-de={e.ult?.j ? `[data-j="${e.ult.j}"]` : undefined}><CartaInglesa n={c} /></span></span>)}</div><small>{arriba ? `${arriba.length > 1 ? 'Las' : 'La'} ${e.de === 0 ? 'tiraste tú' : `tiró ${nombre(e.de!)}`}` : 'La mesa quedó limpia'}</small></>
          : <p className="pr-abre">{mia ? 'Abres tú' : `Abre ${nombre(e.turno)}`}</p>}
    </div>
    <Dice t={trato || (e.cierre ? '' : nada ? 'No tienes con qué: pasas.' : pista && !van.length ? 'Mejor pasa: guárdalas.' : dice || (mia ? (arriba ? `${arriba.length > 1 ? `Van de ${arriba.length} en ${arriba.length}. ` : ''}Tira más alto que ${VALOR_P(arriba[0])}, o pasa.` : 'Tira una, o varias iguales.') : fuera ? 'Ya acabaste. Falta ver cómo quedan los demás.' : e.pasaron[0] ? 'Esperas a que se limpie la mesa.' : ''))} />
    <div data-j="0" className="manita" data-n={ancho(mano.length)} data-turno={(mia && fac) || undefined} data-mia={mia || undefined}>{mano.map((c, i) => <button key={c} type="button" data-suena="" data-k={c} data-sirve={(fac && mia && sirven.has(alto(c))) || undefined} data-sel={van.includes(c) || undefined} aria-pressed={van.includes(c)} style={{ '--i': i } as never} aria-label={nombreIngles(c)} onClick={() => toca(c)}><span data-v={c} data-de=".ro-mesa"><CartaInglesa n={c} /></span></button>)}</div>
    {e.cierre ? fin === null && <div className="mandos-solo"><button type="button" className="boton amarillo" data-suena="baraja" onClick={() => g.pon(otraP(e), true)}>Siguiente mano</button></div>
      : <Ayuda apagado={!mia || nada} alTocar={() => void pideJugada<number[] | null>('presidente', e, 'dificil').then(l => { if (g.va.current === e) { suena('prende'); setVan(l ?? []); setPista(true); } })}><button type="button" className="boton oscuro chico-solo" data-suena="" data-pista={(pista && !van.length) || undefined} disabled={!mia || !arriba} onClick={() => haz(null)}>Paso</button><button type="button" className="boton amarillo chico-solo" data-suena="" disabled={!van.length} onClick={() => tirar(van)}>{van.length > 1 ? `Tirar ${van.length}` : 'Tirar'}</button></Ayuda>}
  </div>;
}

// ---- Sin piedad
export function JPiedad(p: Juega<Piedad>) {
  const gente = Number(p.op.gente), g = usePartida<Piedad>(p, () => nuevaPiedad(gente)), { e } = g, raiz = useRef<HTMLDivElement>(null), [dice, di] = useDice(), nombre = nombreDe(gente);
  const [canta, setCanta] = useState(false), [pide, setPide] = useState<number | null>(null), [pista, setPista] = useState<number | null>(null);
  const fac = conAyuda(p), fin = e.gana !== null || e.fuera[0], mano = useMemo(() => ordenar(e.manos[0]), [e]), mia = !fin && e.turno === 0, puedo = mia ? (e.tomo !== null ? [e.tomo] : e.manos[0]).filter(c => puedePiedad(e, c)) : [], caja = (j: number) => raiz.current?.querySelector(`[data-j="${j}"]`);
  useViajes(raiz, e, { cada: 45 });
  const pon = (x: Piedad) => { setPide(null); setCanta(false); setPista(null); g.pon(x, true); };
  const haz = (q: PonePiedad) => { if (q.c === null) { suena(e.junto ? 'fichas' : 'carta'); return pon(tomaPiedad(e)); } suena(valorDe(q.c) > 9 || !valorDe(q.c) ? 'lanza' : 'carta'); pon(ponePiedad(e, q.c, q)); };
  useIa<PonePiedad>(!mia && !fin, 'piedad', e, p.op.nivel, haz, 900);
  const vivos = quedan(e), juega = (c: number, color?: number, a?: number) => {
    const ultima = mano.length === 1;
    if (!ultima && ((paloDe(c) === null && color === undefined) || (valorDe(c) === 7 && vivos > 2 && a === undefined))) return setPide(c);
    haz({ c, color, a, dijo: canta || valorDe(c) === 15 });
  };
  useArrastre(raiz, [{ de: '.manita button', a: '.ultima-mesa', si: mia, suelta: c => { if (puedo.includes(c)) juega(c); else { suena('error'); sacude(raiz.current?.querySelector('.descarte')); di(e.junto ? 'Con esa no contestas.' : 'Esa no va: tiene que ser del mismo color o número.'); } } }, { de: '.monton', a: '.manita', si: mia && e.tomo === null, nueva: true, suelta: () => haz({ c: null }) }]);
  useEffect(() => {
    const u = e.ult; if (!u) return;
    const yo = u.j === 0, n = nombre(u.j), pila = raiz.current?.querySelector('.descarte');
    for (const j of u.saca ?? []) { suena('bum', { cuando: 0.2 }); grita(caja(j), '¡Fuera!', 'malo'); chispas(caja(j), 14); sacude(caja(j)); }
    if (u.que === 'pone') {
      const v = valorDe(u.c!);
      if (v > 9 || !v) setTimeout(() => { aro(pila, coloresDe(pila?.querySelector('[data-lugar="0"] .naipe') ?? null)[0], 120); sacude(raiz.current?.querySelector('.ultima-mesa'), v > 16 ? 10 : 6); }, 260);
      if (e.junto) grita(pila, `+${e.junto}`, 'malo');
      if (u.olvido) grita(caja(u.j), '+2', 'malo'); else if (e.gana === null && u.con === undefined && v && e.manos[u.j].length === 1) { suena('verde', { cuando: 0.2 }); grita(caja(u.j), '¡Última carta!', 'feliz'); }
      di(u.olvido ? (yo ? 'Se te olvidó avisar: tomas dos.' : `A ${n} se le olvidó avisar: toma dos.`) : u.con !== undefined ? (yo ? `Cambiaste tu mano con ${nombre(u.con)}.` : u.con === 0 ? `¡${n} cambió su mano por la tuya!` : `${n} y ${nombre(u.con)} cambiaron de mano.`) : v === 0 ? '¡Todas las manos pasan a quien sigue!' : v === 15 ? `${yo ? 'Tiraste' : `${n} tira`} ${u.tiro! + 1} de ${PALOS[e.color].t.toLowerCase()}.` : v === 16 ? (yo ? 'Saltaste a todos: te toca otra vez.' : `${n} salta a todos y repite.`) : v === 10 ? (e.turno === 0 && !yo ? 'Te volvió a tocar.' : `${yo ? 'Saltaste' : 'Salta'} el turno.`) : v === 11 ? 'Cambió la dirección.' : v === 13 || v > 17 ? `${yo ? 'Pediste' : `${n} pide`} ${PALOS[e.color].t.toLowerCase()}.` : '');
    } else {
      if (u.cuantas! > 1) grita(caja(u.j), `+${u.cuantas}`, 'malo'); if (u.que === 'traga') sacude(caja(u.j));
      di(u.saca?.length ? (yo ? '' : `${n} juntó ${LIMITE} cartas y queda fuera.`) : u.que === 'traga' ? `${yo ? 'Te llevas' : `${n} se lleva`} ${u.cuantas} y ${yo ? 'pierdes tu' : 'pierde su'} turno.` : yo ? '' : `${n} tomó ${u.cuantas} hasta que le salió una.`);
    }
  }, [e.ult]);
  useEffect(() => { if (fin) { const bien = e.gana === 0; p.termina({ gano: bien, t: bien ? S.ganaste : e.fuera[0] ? 'Quedaste fuera' : gente > 2 ? S.ganaUno(nombre(e.gana!)) : S.perdiste, sub: bien ? (e.manos[0].length ? 'Sacaste a todos los demás.' : `Te quedaste sin cartas en ${e.n} jugadas.`) : e.fuera[0] ? `Juntaste ${LIMITE} cartas.` : `Te quedaron ${e.manos[0].length}.` }, 1200); } }, [fin]);
  const pila = e.mesa.slice(-4), base = e.mesa.length - pila.length;
  return <div ref={raiz} className="mesa-solo">
    <Rivales n={gente} toca={fin ? null : e.turno} piensa nombre={nombre} lleva={j => (e.fuera[j] ? <small>fuera</small> : <span className="pi-trae" data-peligro={e.manos[j].length > 17 || undefined}><Trae n={e.manos[j].length} /></span>)} />
    <div className="ultima-mesa pano-solo" data-junto={e.junto > 0 || undefined}>
      <button type="button" className="monton" data-suena="" data-llama={(fac && mia && !puedo.length) || undefined} disabled={!mia || e.tomo !== null || (fac && !e.junto && puedo.length > 0)} aria-label={e.junto ? `Tomar ${e.junto}` : 'Tomar hasta que te salga una'} onClick={() => haz({ c: null })}><Dorso /><span className="monton-t">{e.junto ? `Tomar ${e.junto}` : 'Tomar'}</span></button>
      <div className="descarte">{pila.map((c, i) => <span key={`${base + i}`} data-lugar={pila.length - 1 - i}><span data-v={c} data-de={e.ult?.c === c && e.ult.j ? `[data-j="${e.ult.j}"]` : undefined}><Naipe n={c} /></span></span>)}</div>
      <div className={`va-color f-${PALOS[e.color].color}`} role="img" aria-label={`Va ${PALOS[e.color].t}`}><Figura palo={e.color} /><b>{PALOS[e.color].t}</b><small className={gente > 2 ? 'sentido' : 'oculto'}>{e.sentido > 0 ? '→' : '←'}</small></div>
    </div>
    <Dice t={e.tomo !== null && mia ? `Te salió ${nombreNaipe(e.tomo)}: ponla.` : mia && e.junto ? (!fac ? `Contesta, o tomas ${e.junto}.` : puedo.length ? `Contesta con una igual o más fuerte, o tomas ${e.junto}.` : `No tienes con qué contestar: toma ${e.junto}.`) : fac && mia && !puedo.length ? 'Toma hasta que te salga una que sirva.' : dice || (mia ? S.tuTurno : '')} />
    <div data-j="0" className="manita" data-n={ancho(mano.length)} data-turno={(mia && fac) || undefined} data-mia={mia || undefined}>{mano.map((c, i) => <button key={c} type="button" data-suena="" data-k={c} data-sirve={(fac && puedo.includes(c)) || undefined} data-pista={pista === c || undefined} style={{ '--i': i } as never} aria-label={nombreNaipe(c)} onClick={ev => { if (!mia) return; if (puedo.includes(c)) juega(c); else { suena('error'); sacude(ev.currentTarget); } }}><span data-v={c} data-de=".monton .naipe"><Naipe n={c} /></span></button>)}</div>
    <Ayuda apagado={!mia || (fac && !puedo.length)} alTocar={() => void pideJugada<PonePiedad>('piedad', e, 'dificil').then(q => { if (g.va.current !== e) return; if (q.c === null) di('Mejor toma.'); else { suena('prende'); setPista(q.c); brinca(raiz.current?.querySelector(`[data-k="${q.c}"]`)); } })}>
      <span className="pi-cuenta" data-peligro={mano.length > 17 || undefined}><b>{mano.length}</b> de {LIMITE}</span>
      <button type="button" className="boton amarillo chico-solo" data-suena="prende" data-llama={(fac && mia && mano.length === 2 && puedo.length > 0 && !canta) || undefined} aria-pressed={canta} disabled={!mia || mano.length !== 2} onClick={() => setCanta(!canta)}>{canta ? '¡Ya avisaste!' : '¡Última carta!'}</button>
    </Ayuda>
    {pide !== null && paloDe(pide) === null && <Hoja titulo="¿Qué color pides?" alCerrar={() => setPide(null)}><div className="colores">{PALOS.map((q, k) => <button key={q.t} type="button" className={`f-${q.color}`} data-suena="escoge" onClick={() => juega(pide, k)}><Figura palo={k} />{q.t}</button>)}</div></Hoja>}
    {pide !== null && paloDe(pide) !== null && <Hoja titulo="¿Con quién cambias tu mano?" alCerrar={() => setPide(null)}><div className="columna">{e.manos.map((m, j) => j > 0 && !e.fuera[j] && <button key={j} type="button" className="boton oscuro" data-suena="escoge" onClick={() => juega(pide, undefined, j)}>{nombre(j)} · trae {m.length}</button>)}</div></Hoja>}
  </div>;
}
