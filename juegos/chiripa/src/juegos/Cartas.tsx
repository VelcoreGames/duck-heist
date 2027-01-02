import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { aro, brinca, coloresDe, estalla, grita, sacude } from '../efectos';
import { PALOS, nombreNaipe, ordenar, paloDe, valorDe } from '../naipes';
import { CartaEspanola } from '../piezas/Baraja';
import { Hoja } from '../piezas/Hoja';
import { Dorso, Figura, Naipe } from '../piezas/Naipe';
import { PALOS_ES, nombreEspanol, paloEspanol } from '../baraja';
import { suena } from '../sonidos';
import { Mando, Mandos } from '../pantallas/Marco';
import { usePartida, type Juega } from '../partida';
import { pideJugada, useIa, useLuego } from '../piensa';
import { conAyuda } from '../ayuda';
import { finBrisca, leGana, nuevaBrisca, ponBrisca, recogeBrisca, valeBrisca, type Brisca } from '../reglas/brisca';
import { VUELTAS, bajaConquian, bajadas, nuevoConquian, pasaConquian, posibles, tiraConquian, type Bajada, type Conquian } from '../reglas/conquian';
import { cuentaEscoba, ganoEscoba, juegaEscoba, juntan, metaEscoba, nuevaEscoba, repartoEscoba, valeEscoba, type Escoba } from '../reglas/escoba';
import { nuevaUltima, pasaUltima, ponUltima, puedePoner, tomaUltima, type PoneUltima, type UltimaSolo } from '../reglas/ultima';
import { S } from '../textos';
import { Bando, Dice, useDice } from './Tablero';
import { useArrastre } from './arrastra';
import { useViajes } from './viajes';

/** Las cartas que trae otro: un abanico chiquito y cuántas son. */
export const Trae = ({ n }: { n: number }) => <span className="trae" role="img" aria-label={`${n} cartas`}><i data-n={Math.min(3, n)}><u /><u /><u /></i><strong>{n}</strong></span>;
export const Ayuda = ({ apagado, alTocar, children }: { apagado: boolean; alTocar: () => void; children?: ReactNode }) => <Mandos>{children}<Mando icono="foco" t={S.pista} apagado={apagado} alTocar={alTocar} /></Mandos>;

// ---- Última carta
export function JUltima(p: Juega<UltimaSolo>) {
  const gente = Number(p.op.gente), g = usePartida<UltimaSolo>(p, () => nuevaUltima(gente)), { e } = g, raiz = useRef<HTMLDivElement>(null), [dice, di] = useDice();
  const [canta, setCanta] = useState(false), [pide, setPide] = useState<{ c: number; color: number | null } | null>(null), [pista, setPista] = useState<number | null>(null);
  const mano = useMemo(() => ordenar(e.manos[0]), [e]), mia = e.turno === 0 && e.gana === null, puedo = mia ? (e.tomo !== null ? [e.tomo] : e.manos[0]).filter(c => puedePoner(e, c)) : [], nombre = (j: number) => (j === 0 ? S.tu : gente === 2 ? S.ia : S.ia_n(j)), fac = conAyuda(p);
  useViajes(raiz, e);
  const pon = (x: UltimaSolo) => { setPide(null); setCanta(false); setPista(null); g.pon(x, true); };
  const haz = (q: PoneUltima) => {
    if (q.c === null) { suena(e.tomo !== null ? 'paso' : 'carta'); return pon(e.tomo !== null ? pasaUltima(e) : tomaUltima(e)); }
    suena(valorDe(q.c) > 9 ? 'lanza' : 'carta'); pon(ponUltima(e, q.c, q));
  };
  useIa<PoneUltima>(!mia && e.gana === null, 'ultima', e, p.op.nivel, haz, 850);
  const juega = (c: number, color: number | null = null, a: number | null = null) => {
    if (paloDe(c) === null && mano.length > 1 && color === null) return setPide({ c, color: null });
    if (valorDe(c) === 14 && gente > 2 && mano.length > 1 && a === null) return setPide({ c, color });
    haz({ c, color: color ?? undefined, a: a ?? undefined, dijo: canta });
  };
  const caja = (j: number) => raiz.current?.querySelector(`[data-j="${j}"]`);
  useArrastre(raiz, [{ de: '.manita button', a: '.ultima-mesa', si: mia, suelta: c => { if (puedo.includes(c)) juega(c); else { suena('error'); sacude(raiz.current?.querySelector('.descarte')); di('Esa no va: tiene que ser del mismo color o número.'); } } }, { de: '.monton', a: '.manita', si: mia && e.tomo === null, nueva: true, suelta: () => haz({ c: null }) }]);
  useEffect(() => {
    const u = e.ult;
    if (!u) return;
    const q = u.j === 0, pila = raiz.current?.querySelector('.descarte');
    if (u.que === 'pone') {
      const v = valorDe(u.c!), a = u.a !== undefined ? (u.a === 0 ? 'Tomas' : `${nombre(u.a)} toma`) : '';
      if (v > 9) { const t = setTimeout(() => { aro(pila, coloresDe(pila?.querySelector('.naipe') ?? null)[0], 120); sacude(raiz.current?.querySelector('.ultima-mesa'), 6); }, 260); void t; }
      if (v === 12 || v === 14) { grita(caja(u.a!), `+${u.cuantas}`, 'malo'); sacude(caja(u.a!)); }
      if (u.olvido) { grita(caja(u.j), '+2', 'malo'); }
      else if (e.manos[u.j].length === 1) { suena('verde', { cuando: 0.2 }); grita(caja(u.j), '¡Última carta!', 'feliz'); }
      di(u.olvido ? (q ? 'Se te olvidó avisar: tomas dos.' : `A ${nombre(u.j)} se le olvidó avisar: toma dos.`) : v === 10 ? (e.turno === 0 && !q ? 'Te volvió a tocar.' : `${q ? 'Saltaste' : 'Salta'} el turno.`) : v === 11 ? 'Cambió la dirección.' : v === 12 || v === 14 ? `${a} ${u.cuantas}${v === 14 ? '' : ' y pierde'}${v === 14 ? '.' : u.a === 0 ? 's tu turno.' : ' su turno.'}` : v === 13 ? `${q ? 'Pediste' : `${nombre(u.j)} pide`} ${PALOS[e.color].t.toLowerCase()}.` : '');
    } else if (!q) di(u.que === 'toma' ? `${nombre(u.j)} toma una.` : `${nombre(u.j)} se la queda.`);
  }, [e.ult]);
  useEffect(() => { if (e.gana !== null) p.termina({ gano: e.gana === 0, t: e.gana === 0 ? S.ganaste : gente > 2 ? S.ganaUno(nombre(e.gana)) : S.perdiste, sub: e.gana === 0 ? `Te quedaste sin cartas en ${e.n} jugadas.` : `Te quedaron ${e.manos[0].length}.` }, 1100); }, [e.gana]);
  const pila = e.mesa.slice(-4), nPila = mano.length > 21 ? 'todas' : mano.length > 14 ? 'muchas' : mano.length > 12 || mano.length === 7 ? 'varias' : undefined;
  return <div ref={raiz} className="mesa-solo">
    <div className="bandos" data-n={gente - 1}>{e.manos.slice(1).map((m, i) => <div key={i} data-j={i + 1}><Bando d={i + 1} nombre={nombre(i + 1)} toca={e.turno === i + 1 && e.gana === null} piensa={e.turno === i + 1 && e.gana === null}><Trae n={m.length} /></Bando></div>)}</div>
    <div className="ultima-mesa pano-solo">
      <button type="button" className="monton" data-suena="" data-llama={(fac && mia && !puedo.length && e.tomo === null) || undefined} disabled={!mia || e.tomo !== null} aria-label={`Tomar una. Quedan ${e.mazo.length}`} onClick={() => haz({ c: null })}><Dorso /><span className="monton-t">Tomar</span></button>
      <div className="descarte">{pila.map((c, i) => <span key={`${e.mesa.length - pila.length + i}`} data-lugar={pila.length - 1 - i}><span data-v={c} data-de={e.ult?.c === c ? `[data-j="${e.ult.j}"]` : undefined}><Naipe n={c} /></span></span>)}</div>
      <div className={`va-color f-${PALOS[e.color].color}`} role="img" aria-label={`Va ${PALOS[e.color].t}`}><Figura palo={e.color} /><b>{PALOS[e.color].t}</b><small data-al={e.sentido < 0 || undefined} className={gente > 2 ? 'sentido' : 'oculto'}>{e.sentido > 0 ? '→' : '←'}</small></div>
    </div>
    <Dice t={e.tomo !== null && mia ? `Te salió ${nombreNaipe(e.tomo)}: ¿la pones?` : fac && mia && !puedo.length ? 'No tienes de esas: toma una.' : dice || (mia ? S.tuTurno : '')} />
    <div data-j="0" className="manita" data-n={nPila} data-turno={(mia && fac) || undefined} data-mia={mia || undefined}>{mano.map((c, i) => <button key={c} type="button" data-suena="" data-k={c} data-sirve={(fac && puedo.includes(c)) || undefined} data-pista={pista === c || undefined} style={{ '--i': i } as never} aria-label={nombreNaipe(c)} onClick={ev => { if (!mia) return; if (puedo.includes(c)) juega(c); else { suena('error'); sacude(ev.currentTarget); } }}><span data-v={c} data-de=".monton .naipe"><Naipe n={c} /></span></button>)}</div>
    <Ayuda apagado={!mia || (fac && !puedo.length)} alTocar={() => void pideJugada<PoneUltima>('ultima', e, 'dificil').then(q => { if (g.va.current !== e) return; if (q.c === null) di('Mejor toma una.'); else { setPista(q.c); brinca(raiz.current?.querySelector(`[data-k="${q.c}"]`)); } })}>
      {e.tomo !== null && mia ? <button type="button" className="boton oscuro chico-solo" data-suena="" onClick={() => haz({ c: null })}>Quedármela</button>
        : <button type="button" className="boton amarillo chico-solo" data-suena="prende" data-llama={(fac && mia && mano.length === 2 && puedo.length > 0 && !canta) || undefined} aria-pressed={canta} disabled={!mia || mano.length !== 2} onClick={() => setCanta(!canta)}>{canta ? '¡Ya avisaste!' : '¡Última carta!'}</button>}
    </Ayuda>
    {pide && pide.color === null && paloDe(pide.c) === null && <Hoja titulo="¿Qué color pides?" alCerrar={() => setPide(null)}><div className="colores">{PALOS.map((q, k) => <button key={q.t} type="button" className={`f-${q.color}`} data-suena="escoge" onClick={() => juega(pide.c, k)}><Figura palo={k} />{q.t}</button>)}</div></Hoja>}
    {pide && pide.color !== null && <Hoja titulo="¿Quién toma las tres?" alCerrar={() => setPide(null)}><div className="columna">{e.manos.slice(1).map((m, i) => <button key={i} type="button" className="boton oscuro" data-suena="escoge" onClick={() => juega(pide.c, pide.color, i + 1)}>{nombre(i + 1)} · trae {m.length}</button>)}</div></Hoja>}
  </div>;
}

// ---- Conquián
const Juego = ({ l, v = true }: { l: number[]; v?: boolean }) => <span className="juego-baj">{l.map(c => <span key={c} data-v={v ? c : undefined} data-de={v ? '.cq-ia' : undefined}><CartaEspanola n={c} chica /></span>)}</span>;
export function JConquian(p: Juega<Conquian>) {
  const g = usePartida<Conquian>(p, () => nuevoConquian()), { e } = g, raiz = useRef<HTMLDivElement>(null), [dice, di] = useDice(), [pista, setPista] = useState<number | 'pasa' | null>(null), [van, setVan] = useState<number[]>([]), [en, setEn] = useState<number | null>(null), [vista, setVista] = useState('');
  const fac = conAyuda(p), mia = e.turno === 0 && e.fase !== 'fin', l = useMemo(() => (mia && e.fase === 'sirve' ? posibles(e, 0).sort((a, b) => b.con.length - a.con.length || Number(b.en !== null) - Number(a.en !== null)) : []), [e]), mano = useMemo(() => [...e.manos[0]].sort((a, b) => a - b), [e]);
  // La que te toca sacar del montón sigue tapada hasta que la destapas tú.
  const cual = `${e.mazo.length} ${e.vueltas} ${e.sale}`, tapada = mia && e.fase === 'sirve' && e.tiro === null && e.primero === 0 && vista !== cual, escoge = mia && e.fase === 'sirve' && !tapada;
  useViajes(raiz, `${cual} ${e.turno} ${e.fase} ${tapada} ${e.manos[0].length} ${e.manos[1].length}`);
  useEffect(() => { setPista(null); setVan([]); setEn(null); }, [e]);
  useEffect(() => p.mira?.({ ...e, tapada }), [e, tapada]);
  useEffect(() => { raiz.current?.querySelector('.cq-ops [data-pista]')?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); }, [pista]);
  const pon = (x: Conquian) => g.pon(x, true);
  const baja = (b: Bajada) => { suena('ficha'); if (!mia) di('La IA baja.'); pon(bajaConquian(e, b)); };
  const pasa = () => { suena('paso'); if (!mia) di(e.ult?.que === 'tira' ? 'No la quiso.' : 'La IA pasa.'); pon(pasaConquian(e)); };
  const tira = (c: number) => { suena('carta'); if (!mia) di('La IA tiró esa.'); pon(tiraConquian(e, c)); };
  useIa<Bajada | null | number>(!mia && e.fase !== 'fin', 'conquian', e, p.op.nivel, r => (typeof r === 'number' ? tira(r) : r ? baja(r) : pasa()), 650);
  const destapa = () => { suena('voltea'); setVista(cual); };
  const meti = (c: number) => { suena('escoge'); setVan(van.includes(c) ? van.filter(x => x !== c) : [...van, c]); };
  const intenta = (con = van, a = en) => { const b = l.find(x => x.en === a && x.con.length === con.length && x.con.every(c => con.includes(c))); if (b) return baja(b); suena('mal'); sacude(raiz.current?.querySelector('.cq-sale')); setVan([]); setEn(null); di('Con esas no se hace juego.'); };
  // Con el dedo: las de tu mano van a tus juegos, o la del centro baja con las que ya escogiste.
  const enJuego = (z: HTMLElement) => (z.matches('.cq-mio') ? Number(z.dataset.i) : null), falta = () => di('Escoge también las otras que hacen juego con la del centro.');
  useArrastre(raiz, [
    { de: '.mano-esp button', a: '.cq-centro', si: mia && e.fase === 'tira', suelta: c => tira(c) },
    { de: '.mano-esp button', a: '.cq-mio, .bajadas[data-d="0"], .cq-centro', si: escoge, lleva: c => [...van.filter(x => x !== c), c], suelta: (_, z, con) => { const a = enJuego(z) ?? en; if (con.length < 2 && a === null) { setVan(con); return falta(); } intenta(con, a); } },
    { de: '.cq-sale > span', a: '.cq-mio, .bajadas[data-d="0"]', si: escoge, suelta: (_, z) => { const a = enJuego(z) ?? en; if (!van.length && a === null) return falta(); intenta(van, a); } },
  ]);
  const paso = () => { if (fac && l.length) di('Esa sí te servía.'); pasa(); };
  useEffect(() => { if (e.fase === 'fin') p.termina({ gano: e.gana === null ? null : e.gana === 0, t: e.gana === null ? S.empate : e.gana === 0 ? S.ganaste : S.perdiste, sub: e.gana === null ? 'Se acabó el montón y nadie bajó nueve.' : `${bajadas(e, e.gana)} cartas bajadas contra ${bajadas(e, 1 - e.gana)}.` }, 1200); }, [e.fase]);
  const Mias = (j: number) => <div className="bajadas" data-d={j}>{e.bajas[j].map((b, i) => (!j && escoge ? <button key={i} type="button" className="cq-mio" data-i={i} data-suena="escoge" aria-label="Agregarle a este juego" aria-pressed={en === i} onClick={() => setEn(en === i ? null : i)}><Juego l={b} /></button> : <Juego key={i} l={b} />))}{!e.bajas[j].length && <small>{j ? 'La IA no ha bajado nada' : 'Aquí van tus juegos'}</small>}</div>;
  const junto = (b: Bajada) => [...(b.en === null ? [] : e.bajas[0][b.en]), ...b.con, e.sale!].sort((a, z) => a - z);
  return <div ref={raiz} className="mesa-solo">
    <div className="cq-ia"><Bando d={1} nombre={S.ia} toca={!mia && e.fase !== 'fin'} piensa={!mia && e.fase !== 'fin'} n={`${bajadas(e, 1)} de 9`}><Trae n={e.manos[1].length} /></Bando></div>
    {Mias(1)}
    <div className="pano-solo cq-centro"><button type="button" className="mazo-solo" data-suena="" data-llama={tapada || undefined} disabled={!tapada} aria-label={tapada ? 'Destapar una' : `Quedan ${e.mazo.length} en el montón`} onClick={destapa}><Dorso /><small>{e.mazo.length + Number(tapada)}{e.vueltas < VUELTAS ? '' : ' · última vuelta'}</small></button>
      <span className="cq-sale">{e.sale !== null && !tapada ? <span key={e.sale} data-v={e.sale} data-de={e.tiro === 1 ? '.cq-ia' : '.mazo-solo .naipe'}><CartaEspanola n={e.sale} /></span> : <i className="hueco" />}</span>
      <p>{tapada ? 'Destapa la tuya' : e.fase === 'tira' ? (mia ? 'Ahora tira una de tu mano' : 'Va a tirar una') : e.sale === null ? '' : e.tiro === 1 ? 'La tiró la IA' : e.tiro === 0 ? 'La tiraste tú' : e.primero ? 'La destapó la IA' : 'La destapaste tú'}</p></div>
    {Mias(0)}
    <Dice t={dice || (!mia ? '' : tapada ? 'Te toca: destapa una del montón.' : e.fase === 'tira' ? 'Escoge la que vas a tirar.' : van.length || en !== null ? 'Si hacen juego, bájalas.' : '¿Te sirve? Escoge con cuáles, o pasa.')} />
    {fac && !tapada && l.length > 0 && <div className="cq-ops"><div>{l.map((b, i) => <button key={i} type="button" data-suena="" data-pista={pista === i || undefined} onClick={() => baja(b)}><Juego l={junto(b)} v={false} /><b>{b.en === null ? 'Bajar' : 'Agregar'}</b></button>)}</div></div>}
    <div className="mano-esp" data-tira={(mia && e.fase === 'tira') || undefined} data-escoge={escoge || undefined}>{mano.map(c => <button key={c} type="button" data-suena="" data-k={c} data-pista={e.fase === 'tira' && pista === c ? true : undefined} data-sel={van.includes(c) || undefined} aria-pressed={escoge ? van.includes(c) : undefined} aria-label={nombreEspanol(c)} disabled={!mia || tapada} onClick={() => (escoge ? meti(c) : tira(c))}><span data-v={c}><CartaEspanola n={c} /></span></button>)}</div>
    <Bando d={0} nombre={S.tu} toca={mia} yo n={`${bajadas(e, 0)} de 9`} />
    <Ayuda apagado={!mia || tapada} alTocar={() => void pideJugada<Bajada | null | number>('conquian', e, 'dificil').then(r => { if (g.va.current !== e) return; suena('prende'); if (r && typeof r !== 'number') { setVan(r.con); setEn(r.en); } setPista(typeof r === 'number' ? r : r ? l.findIndex(b => b.en === r.en && b.con.join() === r.con.join()) : 'pasa'); })}><button type="button" className="boton oscuro chico-solo" data-suena="" data-pista={pista === 'pasa' || undefined} disabled={!escoge} onClick={paso}>Paso</button><button type="button" className="boton amarillo chico-solo" data-suena="" disabled={!escoge || (!van.length && en === null)} onClick={() => intenta()}>Bajar</button></Ayuda>
  </div>;
}

// ---- Brisca
export function JBrisca(p: Juega<Brisca>) {
  const g = usePartida<Brisca>(p, () => nuevaBrisca()), { e } = g, raiz = useRef<HTMLDivElement>(null), [dice, di] = useDice(), [pista, setPista] = useState<number | null>(null);
  const fin = finBrisca(e), llena = e.mesa.length === 2, mia = !fin && !llena && e.turno === 0;
  useViajes(raiz, e, { fuera: () => (e.ult ? (e.ult.gano ? '.br-ia' : '.br-yo') : null) });
  useEffect(() => setPista(null), [e]);
  const pon = (c: number) => { suena('carta'); g.pon(ponBrisca(e, c), true); };
  useArrastre(raiz, [{ de: '.mano-esp button', a: '.br-mesa', si: mia, suelta: c => pon(c) }]);
  useIa<number>(!fin && !llena && e.turno === 1, 'brisca', e, p.op.nivel, pon, 800);
  const gano = llena ? (leGana(e.manda, e.mesa[0].c, e.mesa[1].c) ? e.mesa[1].j : e.mesa[0].j) : null;
  useLuego(llena, 1250, () => { const s = recogeBrisca(e); suena(s.ult!.lleva ? (s.ult!.gano ? 'saca' : 'puntos') : 'paso'); di(s.ult!.gano ? (s.ult!.lleva ? `La IA se lleva ${s.ult!.lleva}.` : '') : s.ult!.lleva ? `¡Te llevas ${s.ult!.lleva}!` : 'Son tuyas.'); g.pon(s, true); }, e);
  useEffect(() => { if (fin) { const [a, b] = e.puntos; p.termina({ gano: a === b ? null : a > b, t: a === b ? S.empate : a > b ? S.ganaste : S.perdiste, sub: `${Math.max(a, b)} puntos a ${Math.min(a, b)}.` }, 1000); } }, [fin]);
  return <div ref={raiz} className="mesa-solo">
    <div className="br-ia"><Bando d={1} nombre={S.ia} toca={!fin && !llena && e.turno === 1} piensa={!fin && !llena && e.turno === 1} n={p.op.nivel === 'dificil' && !fin ? undefined : e.puntos[1]}><Trae n={e.manos[1].length} /></Bando></div>
    <div className="pano-solo br-mesa">
      <div className="br-manda"><span className="br-mazo">{e.mazo.length > 0 && <span className="br-vira"><CartaEspanola n={e.manda} /></span>}{e.mazo.length > 1 && <span className="br-tapa"><Dorso /></span>}</span><small>{e.mazo.length ? `Quedan ${e.mazo.length}` : 'Ya no hay'}</small><b>Mandan {PALOS_ES[paloEspanol(e.manda)].t.toLowerCase()}</b></div>
      <div className="br-dos">{[0, 1].map(k => { const m = e.mesa[k]; return <span key={k} data-gana={m && gano === m.j ? true : undefined} data-pierde={m && gano !== null && gano !== m.j ? true : undefined}>{m ? <span data-v={m.c} data-de={m.j ? '.br-ia' : undefined}><CartaEspanola n={m.c} /></span> : <i className="hueco" />}<small>{m ? (m.j ? S.ia : S.tu) : ''}</small></span>; })}</div>
    </div>
    <Dice t={dice || (mia ? (e.mesa.length ? (conAyuda(p) ? `Contesta: en la mesa hay ${valeBrisca(e.mesa[0].c)} puntos.` : 'Contesta.') : 'Sales tú.') : '')} />
    <div className="mano-esp grande" data-tira={mia || undefined}>{e.manos[0].map(c => <button key={c} type="button" data-suena="" data-k={c} data-pista={pista === c || undefined} disabled={!mia} onClick={() => pon(c)}><span data-v={c} data-de=".br-tapa"><CartaEspanola n={c} /></span>{conAyuda(p) && <small>{valeBrisca(c) ? `vale ${valeBrisca(c)}` : 'no vale'}</small>}</button>)}</div>
    <div className="br-yo"><Bando d={0} nombre={S.tu} toca={mia} yo n={p.op.nivel === 'dificil' && !fin ? undefined : e.puntos[0]} /></div>
    <Ayuda apagado={!mia} alTocar={() => void pideJugada<number>('brisca', e, 'dificil').then(c => { if (g.va.current === e) { suena('prende'); setPista(c); } })} />
  </div>;
}

// ---- Escoba
const suma = (c: number, l: number[]) => valeEscoba(c) + l.reduce((a, x) => a + valeEscoba(x), 0);
export function JEscoba(p: Juega<Escoba>) {
  const g = usePartida<Escoba>(p, () => nuevaEscoba()), { e } = g, raiz = useRef<HTMLDivElement>(null), [dice, di] = useDice();
  const [c, setC] = useState<number | null>(null), [van, setVan] = useState<number[]>([]), [ve, setVe] = useState<{ c: number; lleva: number[] } | null>(null);
  const gano = ganoEscoba(e), fac = conAyuda(p), mia = !e.cierre && e.turno === 0;
  useViajes(raiz, e, { fuera: () => (e.ult?.lleva.length ? (e.ult.j ? '.br-ia' : '.br-yo') : null) });
  useEffect(() => { setC(null); setVan([]); setVe(null); }, [e]);
  const pon = (q: { c: number; lleva: number[] }) => {
    const s = juegaEscoba(e, q.c, q.lleva), j = e.turno;
    suena(s.ult!.escoba ? 'verde' : q.lleva.length ? 'puntos' : 'carta');
    if (s.ult!.escoba) { di(j ? '¡Escoba de la IA!' : '¡Escoba!'); estalla(raiz.current?.querySelector('.es-mesa'), undefined, j ? 8 : 26); } else if (q.lleva.length) di(j ? `La IA se lleva ${q.lleva.length + 1}.` : `Te llevas ${q.lleva.length + 1}.`); else if (j) di('La IA la deja en la mesa.');
    g.pon(s, true);
  };
  // Antes de llevárselas, la IA enseña con cuál carta y cuáles junta.
  useIa<{ c: number; lleva: number[] }>(!e.cierre && e.turno === 1 && !ve, 'escoba', e, p.op.nivel, q => { if (q.lleva.length) { suena('voltea'); setVe(q); } else pon(q); }, 850);
  useLuego(!!ve && e.turno === 1, 1150, () => ve && pon(ve), ve);
  useEffect(() => { if (e.cierre && gano !== null) p.termina({ gano: gano === 0, t: gano === 0 ? S.ganaste : S.perdiste, sub: `${e.puntos[gano]} a ${e.puntos[1 - gano]}.` }, 3400); }, [e.cierre]);
  const s = c === null ? 0 : suma(c, van), toca = (x: number) => { if (!mia) return; if (c === null) return di('Primero escoge una de tus cartas.'); suena('toque'); setVan(van.includes(x) ? van.filter(y => y !== x) : [...van, x]); };
  const echa = (c: number, van: number[]) => {
    if (van.length && suma(c, van) !== 15) { suena('mal'); sacude(raiz.current?.querySelector('.es-mesa')); setVan([]); return di('Esas no juntan quince.'); }
    if (fac && !van.length && juntan(e.mesa, c).length) di('Con esa sí juntabas quince.');
    pon({ c, lleva: van });
  };
  // Soltarla sobre otra la junta; en el pano vacío, se queda en la mesa o se lleva las que ya escogiste.
  useArrastre(raiz, [{ de: '.mano-esp button', a: '.es-cartas button, .es-mesa', si: mia, suelta: (x, z) => {
    const ya = c === x ? van : []; if (z.matches('.es-mesa')) return echa(x, ya);
    const t = Number(z.dataset.t), con = ya.includes(t) ? ya : [...ya, t]; if (suma(x, con) === 15) return echa(x, con);
    suena('toque'); setC(x); setVan(con); if (!fac) di('Junta otra más, o cambia.');
  } }]);
  const cierre = e.cierre && cuentaEscoba(e), R = (t: string, f: (k: 0 | 1) => number, gana: (k: 0 | 1) => boolean) => <tr><th scope="row">{t}</th>{([0, 1] as const).map(k => <td key={k} data-gana={gana(k) || undefined}>{f(k)}</td>)}</tr>, mas = (k: 'cartas' | 'oros' | 'sietes') => (j: 0 | 1) => cierre![j][k] > cierre![j ? 0 : 1][k];
  return <div ref={raiz} className="mesa-solo">
    <div className="br-ia"><Bando d={1} nombre={S.ia} toca={!e.cierre && !mia} piensa={!e.cierre && !mia} n={e.puntos[1]}><small>lleva {e.juntas[1].length}{e.escobas[1] ? ` · ${e.escobas[1]} ${e.escobas[1] > 1 ? 'escobas' : 'escoba'}` : ''}</small><Trae n={e.manos[1].length} /></Bando></div>
    <div className="pano-solo es-mesa">
      {cierre ? <div className="es-cuenta"><h2>Mano {e.mano}</h2><table><thead><tr><td /><th scope="col">{S.tu}</th><th scope="col">{S.ia}</th></tr></thead><tbody>{R('Cartas', k => cierre[k].cartas, mas('cartas'))}{R('Oros', k => cierre[k].oros, mas('oros'))}{R('Sietes', k => cierre[k].sietes, mas('sietes'))}{R('Siete de oros', k => Number(cierre[k].velo), k => cierre[k].velo)}{R('Escobas', k => cierre[k].escobas, k => cierre[k].escobas > 0)}</tbody><tfoot>{R('Puntos', k => cierre[k].gana, () => false)}</tfoot></table></div>
        : <>{ve && <div className="es-ve"><span data-v={ve.c} data-de=".br-ia"><CartaEspanola n={ve.c} /></span></div>}<div className="es-cartas" data-n={e.mesa.length > 8 ? 'muchas' : e.mesa.length > 4 ? 'varias' : undefined}>{e.mesa.map(x => <button key={x} type="button" data-suena="" data-t={x} disabled={!mia} data-va={(ve ? ve.lleva : van).includes(x) || undefined} aria-pressed={van.includes(x)} onClick={() => toca(x)}><span data-v={x} data-de={e.ult?.c === x && e.ult.j ? '.br-ia' : undefined}><CartaEspanola n={x} /></span>{fac && <small>{valeEscoba(x)}</small>}</button>)}{!e.mesa.length && <p>La mesa está limpia</p>}</div><small className="es-quedan">Quedan {e.mazo.length} por repartir · a {metaEscoba} puntos</small></>}
    </div>
    <Dice t={fac && c !== null && !dice ? `${valeEscoba(c)}${van.map(x => ` + ${valeEscoba(x)}`).join('')} = ${s}${s === 15 ? '. ¡Quince!' : s > 15 ? '. Te pasaste de quince.' : '. Faltan ' + (15 - s) + '.'}` : dice || (mia ? 'Escoge una carta y júntale quince.' : '')} />
    {!e.cierre && <div className="mano-esp grande" data-tira={mia || undefined}>{e.manos[0].map(x => <button key={x} type="button" data-suena="escoge" data-k={x} data-sel={c === x || undefined} aria-pressed={c === x} disabled={!mia} onClick={() => { setVan([]); setC(c === x ? null : x); }}><span data-v={x}><CartaEspanola n={x} /></span>{fac && <small>{valeEscoba(x)}</small>}</button>)}</div>}
    <div className="br-yo"><Bando d={0} nombre={S.tu} toca={mia} n={e.puntos[0]}><small>llevas {e.juntas[0].length}{e.escobas[0] ? ` · ${e.escobas[0]} ${e.escobas[0] > 1 ? 'escobas' : 'escoba'}` : ''}</small></Bando></div>
    {e.cierre ? gano === null && <div className="mandos-solo"><button type="button" className="boton amarillo" data-suena="baraja" onClick={() => g.pon(repartoEscoba(e.puntos, 1 - e.empieza, e.mano + 1), true)}>Siguiente mano</button></div>
      : <Ayuda apagado={!mia} alTocar={() => void pideJugada<{ c: number; lleva: number[] }>('escoba', e, 'dificil').then(q => { if (g.va.current === e) { suena('prende'); setC(q.c); setVan(q.lleva); if (!q.lleva.length) di('Esa es la que menos le sirve a la IA.'); } })}><button type="button" className={`boton chico-solo ${c !== null && (s === 15 || (!fac && van.length > 0)) ? 'amarillo' : 'oscuro'}`} data-suena="" disabled={!mia || c === null || (fac && van.length > 0 && s !== 15)} onClick={() => { if (c !== null) echa(c, van); }}>{van.length ? 'Me las llevo' : 'Dejarla en la mesa'}</button></Ayuda>}
  </div>;
}
