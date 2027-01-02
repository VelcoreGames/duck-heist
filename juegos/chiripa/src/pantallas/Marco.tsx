import { CASA, NOMBRE } from '../casa';
import { compartir } from '../compartir';
import { Component, Suspense, lazy, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ComponentType, type ReactNode } from 'react';
import { chorro, confeti, estalla, festeja, quieto, sirve, PAPEL } from '../efectos';
import { IconoJuego } from '../piezas/IconoJuego';
import { Hoja } from '../piezas/Hoja';
import { Icono, type NombreIcono } from '../piezas/Icono';
import { Atras, Renglon, Renglones } from '../piezas/Renglon';
import { Sonidos } from '../piezas/Sonidos';
import { TuColor } from '../piezas/TuColor';
import { Presume } from '../piezas/Presume';
import { presumeMarca } from '../presumir';
import { useDespierto } from '../reloj';
import { suena } from '../sonidos';
import { useOscuro } from '../oscuro';
import { cambiaGustos } from '../gustos';
import { cuantosLogros, revisaLogros, seAbrio, type Logro } from '../logros';
import { lugar } from '../lugar';
import { Ayudas, useAyudas } from '../ayuda';
import { avanzaReto, cumpleReto, guardaReto, misRetos, rachaRetos, retosDe, type Reto } from '../reto';
import { anota, historial, recuerda, claveDe, guardaPartida as enAparato, marcaDe, type Marca } from '../marcas';
import { sincroniza } from '../cuenta';
import type { Juega } from '../partida';
import { L, M, P, R } from '../textosApp';
import { Guia } from './Guia';
import { S, dichoOp, grupoDe, medida, menosEsMejor, reloj, type Id, type Juego } from '../textos';
import type { Op, Resultado } from '../tipos';

const de = (trae: () => Promise<Record<string, unknown>>, n: string) => lazy(async () => ({ default: (await trae())[n] as ComponentType<Juega<never>> }));
const tableros = () => import('../juegos/Tableros'), otros = () => import('../juegos/Mesas'), cartas = () => import('../juegos/Cartas'), casino = () => import('../juegos/Casino'), rondas = () => import('../juegos/Rondas'), rummy = () => import('../juegos/Rummy'), soli = () => import('../juegos/Solitarios'), numeros = () => import('../juegos/Numeros'), palabras = () => import('../juegos/Palabras'), mana = () => import('../juegos/Mana');
const S_ = de(soli, 'Solitarios');
const JUEGO: Record<Id, ComponentType<Juega<never>>> = {
  ajedrez: de(tableros, 'JAjedrez'), damas: de(tableros, 'JDamas'), chinas: de(tableros, 'JChinas'), reversi: de(tableros, 'JReversi'), cuatro: de(tableros, 'JCuatro'), gato: de(tableros, 'JGato'), cinco: de(tableros, 'JCinco'), molino: de(tableros, 'JMolino'),
  timbiriche: de(otros, 'JTimbiriche'), mancala: de(otros, 'JMancala'), naval: de(otros, 'JNaval'), backgammon: de(otros, 'JBackgammon'), domino: de(otros, 'JDomino'),
  ultima: de(cartas, 'JUltima'), conquian: de(cartas, 'JConquian'), brisca: de(cartas, 'JBrisca'), escoba: de(cartas, 'JEscoba'), poker: de(casino, 'JPoker'), veintiuna: de(casino, 'JVeintiuna'),
  rummy: de(rummy, 'JRummy'), siete: de(rondas, 'JSiete'), dudo: de(rondas, 'JDudo'), burro: de(rondas, 'JBurro'), mentirosa: de(rondas, 'JMentirosa'), presidente: de(rondas, 'JPresidente'), piedad: de(rondas, 'JPiedad'),
  solitario: S_, spider: S_, blanca: S_, trece: S_, picos: S_,
  sudoku: de(numeros, 'JSudoku'), minas: de(numeros, 'JMinas'), dosmil: de(numeros, 'JDosmil'), quince: de(numeros, 'JQuince'), hanoi: de(numeros, 'JHanoi'), senku: de(numeros, 'JSenku'),
  secreta: de(palabras, 'JSecreta'), adivina: de(palabras, 'JAdivina'), sopa: de(palabras, 'JSopa'),
  nono: de(mana, 'JNono'), bloques: de(mana, 'JBloques'), mahjong: de(mana, 'JMahjong'), tubos: de(mana, 'JTubos'), memoria: de(mana, 'JMemoria'), repite: de(mana, 'JRepite'),
};

/** Un botón de los de abajo: icono y una palabra. Las pistas y deshacer se acaban según el nivel: traen cuántas quedan, y si no toca ninguna, el botón no sale. */
export function Mando({ icono, t, alTocar, apagado, puesto, sonido, chico }: { icono: NombreIcono; t: string; alTocar: () => void; apagado?: boolean; puesto?: boolean; sonido?: string; /** Solo el icono. */ chico?: boolean }) {
  const a = useContext(Ayudas), k = icono === 'foco' ? 'p' : icono === 'deshacer' ? 'd' : null, q = k ? a.quedan(k) : Infinity;
  if (k && !a.tope(k)) return null;
  return <button type="button" className={chico ? 'mando-solo solo-icono' : 'mando-solo'} data-suena={sonido} disabled={apagado || q <= 0} aria-pressed={puesto} aria-label={q < Infinity ? `${t}, ${q === 1 ? 'queda' : 'quedan'} ${q}` : chico ? t : undefined} onClick={() => { if (k) a.usa(k); alTocar(); }}><Icono de={icono} />{!chico && t}{q < Infinity && <em>{q}</em>}</button>;
}
export const Mandos = ({ children }: { children: ReactNode }) => <div className="mandos-solo">{children}</div>;

/** Si un juego falla o no se pudo bajar, se dice aquí y el resto sigue en pie. */
class Red extends Component<{ children: ReactNode; alReintentar: () => void }, { mal: boolean }> {
  state = { mal: false };
  static getDerivedStateFromError() { return { mal: true }; }
  render() { return this.state.mal ? <div className="columna centrado solo-falla"><p role="alert">{S.falla}</p><button type="button" className="boton amarillo" onClick={this.props.alReintentar}>{S.reintentar}</button></div> : this.props.children; }
}

/** Los datos de una cuenta: jugadas, ganadas, racha y la mejor marca. Los juegos que no se ganan ni se pierden solo llevan la mejor. */
export function Datos({ j, m }: { j: Juego; m: Marca }) {
  const l: [string, string][] = [[S.jugadas, `${m.j}`]];
  if (!['bloques', 'repite'].includes(j.id)) l.push([S.ganadas, `${m.g}`], m.r > 1 ? [S.racha, `${m.r}`] : [S.mejorRacha, `${m.mr}`]);
  if (j.mide && m.m !== undefined) l.push([S.mejor, j.mide === 'seg' ? reloj(m.m) : m.m.toLocaleString('es-MX')]);
  return <dl className="datos-solo">{l.map(([t, v]) => <div key={t}><dt>{t}</dt><dd>{v}</dd></div>)}</dl>;
}

/** Va junto al juego y se monta con él: en cuanto hay mesa, las piezas llegan. */
function Servida({ de }: { de: { current: HTMLElement | null } }) { useLayoutEffect(() => sirve(de.current), []); return null; }
/** El resultado cae letra por letra, sin partir las palabras. */
function Letras({ t }: { t: string }) { let n = 0; return <span aria-hidden="true">{t.split(' ').map((p, k) => <span key={k}>{k > 0 && ' '}<b>{[...p].map((c, i) => <i key={i} style={{ '--n': n++ } as CSSProperties}>{c}</i>)}</b></span>)}</span>; }

/** Lo que se ganó con esta partida: los logros y lo que se abrió con ellos. */
interface Gane { l: Logro[]; abre: ReturnType<typeof seAbrio>; }
function Nuevos({ l, abre }: Gane) {
  const [puesto, setPuesto] = useState('');
  if (!l.length) return null;
  return <div className="nuevos">{l.slice(0, 2).map(x => <p key={x.k}><span><Icono de={x.icono} /></span><b>{x.t}</b><small>{x.sub}</small></p>)}{l.length > 2 && <small>{L.yMas(l.length - 2)}</small>}
    {abre.slice(0, 1).map(a => <button key={a.v} type="button" className="enlace" disabled={puesto === a.v} onClick={() => { cambiaGustos({ [a.q]: a.v }); setPuesto(a.v); suena('verde'); }}><Icono de="pincel" />{puesto === a.v ? 'Puesto' : `${L.abriste(a.t, a.de)}. Ponerlo`}</button>)}</div>;
}
/** En la computadora, a un lado de la mesa: tus marcas y cómo te ha ido en este juego. */
function Lado({ j, op, alComo }: { j: Juego & { id: Id }; op: Op; alComo: () => void }) {
  const l = historial().filter(x => x.i === j.id).slice(0, 6);
  return <aside className="al-lado"><h2>{S.marcas}</h2><Datos j={j} m={marcaDe(claveDe(j.id, op), menosEsMejor(j.mide))} />
    {l.length > 0 && <><h2>{M.ultimas}</h2><ul>{l.map(x => <li key={x.c} data-g={x.g}><b>{x.g === 1 ? 'Ganaste' : x.g === 0 ? 'Perdiste' : j.mide ? 'Terminaste' : 'Empate'}</b><small>{dichoOp(j, x.o)}</small>{j.mide && x.m !== undefined && <span>{medida(j.mide, x.m)}</span>}</li>)}</ul></>}
    <h2>{S.como}</h2><p>{j.como[0]}</p><button type="button" className="enlace con-icono" onClick={alComo}><Icono de="libro" />Ver todo</button></aside>;
}

export function Marco({ j, op: op0, inicial, seg: seg00, reto, guia: guia0 = false, alSalir, alMenu, alReto }: { j: Juego & { id: Id }; op: Op; inicial: unknown; seg: number; /** Si es uno de los tres del día. */ reto?: { dia: string; r: Reto }; guia?: boolean; alSalir: () => void; alMenu: () => void; alReto?: (dia: string, r: Reto) => void }) {
  // En el reto, el tiempo sigue desde el primer intento aunque se haya empezado de nuevo.
  const [seg0] = useState(() => (reto ? Math.max(seg00, -(misRetos()[reto.dia]?.[reto.r.n] ?? 0)) : seg00)), [guia, setGuia] = useState(guia0), [mirada, setMirada] = useState<unknown>(null), [gane, setGane] = useState<Gane>({ l: [], abre: [] });
  const guardaPartida = (id: string, g: { op: Op; e: unknown; seg: number } | null) => { if (!reto) return enAparato(id, g); guardaReto(reto.dia, reto.r.n, g); if (corre.current) avanzaReto(reto.dia, reto.r.n, seg.current); };
  const [op, setOp] = useState(op0), opYa = useRef(op0), guiaYa = useRef(guia0), [aviso, setAviso] = useState(''); opYa.current = op; guiaYa.current = guia;
  const [vuelta, setVuelta] = useState(0), [trae, setTrae] = useState(inicial);
  const [fin, setFin] = useState<{ r: Resultado; marca: Marca; mejor: boolean } | null>(null), [acabo, setAcabo] = useState(false);
  const [hoja, setHoja] = useState<'menu' | 'como' | 'nueva' | null>(null), [pinta, setPinta] = useState(seg0), [presume, setPresume] = useState(false);
  const seg = useRef(seg0), corre = useRef(true), panel = useRef<HTMLDivElement>(null), ultimo = useRef<unknown>(inicial), mesa = useRef<HTMLElement>(null);
  const conReloj = j.mide === 'seg' || !!reto, Juego = JUEGO[j.id], ayudas = useAyudas(j.id, op.nivel, { sigue: !!inicial, libre: guia0, reto: reto?.r.n });
  useDespierto();
  useOscuro(grupoDe(j.id));
  useEffect(() => {
    const t = setInterval(() => { if (!document.hidden && corre.current) { seg.current++; if (conReloj) setPinta(seg.current); } }, 1000);
    // Al salir o dejar la app se guarda también cuánto tiempo llevaba.
    const guarda = () => { if (ultimo.current && corre.current) guardaPartida(j.id, { op: opYa.current, e: ultimo.current, seg: seg.current }); };
    document.addEventListener('visibilitychange', guarda);
    return () => { clearInterval(t); guarda(); document.removeEventListener('visibilitychange', guarda); };
  }, []);
  const guarda = useCallback((e: unknown) => { ultimo.current = e; if (corre.current) guardaPartida(j.id, e ? { op: opYa.current, e, seg: seg.current } : null); }, []);
  const termina = useCallback((r: Resultado, espera = 900) => {
    if (!corre.current) return;
    corre.current = false; ultimo.current = null; guardaPartida(j.id, null); setAcabo(true);
    const ya = opYa.current, a = anota(claveDe(j.id, ya), r, menosEsMejor(j.mide));
    recuerda(j.id, ya, r);
    if (reto) (r.gano ? cumpleReto : avanzaReto)(reto.dia, reto.r.n, seg.current);
    const antes = cuantosLogros(), nuevos = revisaLogros([...(r.perfecto ? [j.id] : []), ...(guiaYa.current ? ['guia'] : [])]); setGane({ l: nuevos, abre: seAbrio(antes, antes + nuevos.length) });
    void sincroniza();
    if (r.gano) festeja(mesa.current);
    setTimeout(() => {
      setFin({ r, marca: a.marca, mejor: a.mejor });
      const bien = r.gano === true || (r.gano === null && a.mejor);
      suena(bien ? 'gana' : r.gano === false ? 'mal' : 'termina');
      if (bien && !quieto()) { const racha = !!r.gano && a.marca.r > 2; confeti(racha ? 130 : 80); estalla(panel.current, undefined, 18, 0.15); if (racha || a.mejor) chorro(new DOMRect(0, -30, innerWidth, 10), { cuantos: 46, colores: PAPEL, formas: ['papel', 'papel', 'abre', 'cierra'], fuerza: [20, 120], hacia: 90, abre: 80, g: 210, roce: 0.9, tam: [9, 17], dura: [2.6, 3.8], espera: 0.5, tarda: 1.6, ancho: true }); }
      requestAnimationFrame(() => panel.current?.scrollIntoView({ block: 'nearest', behavior: quieto() ? 'auto' : 'smooth' }));
    }, espera);
  }, []);
  const otra = (con?: Op) => { if (con) { opYa.current = con; setOp(con); } ayudas.limpia(); setAviso(''); setHoja(null); setFin(null); setAcabo(false); setTrae(null); setMirada(null); if (!reto) { seg.current = 0; setPinta(0); } corre.current = true; ultimo.current = null; guardaPartida(j.id, null); setVuelta(v => v + 1); window.scrollTo(0, 0); suena('baraja'); };
  const props = useMemo(() => ({ id: j.id, op, inicial: trae as never, guarda, termina, acabo, cambia: otra, seg: () => seg.current, semilla: reto?.r.semilla, mira: guia0 ? setMirada : undefined }), [trae, vuelta, acabo, op]);
  const manda = async (t: string) => { const r = await compartir(t, `${location.origin}${CASA}?juego=${j.id}`); setAviso(r === 'copiado' ? 'Copiado. Pégalo donde quieras.' : r === 'fallo' ? 'No se pudo compartir.' : ''); };
  const dicho = reto ? `${R.titulo} · ${dichoOp(j, op)}` : dichoOp(j, op), cumplido = !!reto && fin?.r.gano === true, sigue = cumplido ? retosDe(reto.dia).find(r => (misRetos()[reto.dia]?.[r.n] ?? 0) <= 0) : undefined;
  return (
    <main ref={mesa} className="pantalla solo" data-fin={fin ? (fin.r.gano === false ? 'mal' : 'bien') : undefined} data-grupo={grupoDe(j.id)} data-juego={j.id} data-guia={(guia && !fin) || undefined}>
      <header className="solo-arriba">
        <Atras nombre={S.volver} alTocar={alSalir} />
        <span className={`modo-icono g-${grupoDe(j.id)}`}><IconoJuego de={j.id} /></span>
        <div><h1>{j.t}</h1>{dicho && <small>{dicho}</small>}</div>
        {conReloj && <span className="solo-reloj" role="timer" aria-label={S.tiempo(pinta)}>{reloj(pinta)}</span>}
        <button type="button" className="redondo" aria-label={S.menu} onClick={() => setHoja('menu')}><Icono de="menu" /></button>
      </header>
      <Red key={vuelta} alReintentar={() => location.reload()}>
        <Suspense fallback={<p className="suave centrado solo-carga" role="status">{S.pausado}</p>}><Ayudas.Provider value={ayudas.valor}><Juego {...props} /></Ayudas.Provider><Servida de={mesa} /></Suspense>
      </Red>
      {/* Van después del juego, aunque se vean antes: los estilos de cada mesa cuentan con ser lo primero bajo el título. */}
      {guia && !fin && <Guia key={`g${vuelta}`} id={j.id} e={mirada} mesa={mesa} alCerrar={() => setGuia(false)} />}
      {lugar === 'pc' && !(guia && !fin) && <Lado key={`${vuelta}${acabo}`} j={j} op={op} alComo={() => setHoja('como')} />}
      {fin && (
        <div ref={panel} className="solo-fin" role="status" data-bien={fin.r.gano === true || fin.mejor || undefined}>
          <h2 aria-label={fin.r.t}><Letras t={fin.r.t} /></h2>
          {fin.r.sub && <p>{fin.r.sub}</p>}
          {cumplido && <p className="solo-mejor"><Icono de="llama" />{R.cumplido} · {reloj(seg.current)}</p>}
          {cumplido && <p>{R.racha(rachaRetos())}</p>}
          {fin.mejor && !reto && <p className="solo-mejor"><Icono de="copa" />{S.nuevaMarca}</p>}
          {j.mide && fin.r.marca !== undefined && <p className="solo-marca">{medida(j.mide, fin.r.marca)}</p>}
          <Nuevos {...gane} />
          {!reto && <Datos j={j} m={fin.marca} />}
          {fin.r.comparte && <button type="button" className="boton verde con-icono" onClick={() => void manda(fin.r.comparte!)}><Icono de="compartir" />Compartir</button>}
          {(fin.r.gano === true || fin.mejor) && <button type="button" className="boton blanco con-icono" onClick={() => setPresume(true)}><Icono de="copa" />{P.presume}</button>}
          {aviso && <p role="status">{aviso}</p>}
          {reto ? <div className="opciones"><button type="button" className="boton amarillo" onClick={() => (!cumplido ? otra() : sigue ? alReto!(reto.dia, sigue) : alSalir())}>{!cumplido ? R.intenta : sigue ? R.siguiente : R.volver}</button>{(!cumplido || sigue) && <button type="button" className="boton oscuro" onClick={alSalir}>{R.volver}</button>}</div> : <div className="opciones"><button type="button" className="boton amarillo" onClick={() => otra(fin.r.sigue?.op)}>{fin.r.sigue?.t ?? S.otraVez}</button><button type="button" className="boton oscuro" onClick={alSalir}>{S.cambiar}</button></div>}
        </div>
      )}
      {presume && fin && <Presume haz={() => presumeMarca({ id: j.id, titulo: cumplido ? '¡Reto cumplido!' : fin.mejor && j.mide ? '¡Nueva marca!' : '¡Gané!', dato: cumplido ? reloj(seg.current) : j.mide && fin.r.marca !== undefined ? medida(j.mide, fin.r.marca) : fin.marca.r > 1 ? `${fin.marca.r} seguidas` : undefined, nivel: dichoOp(j, op) })} texto={`${j.t} en ${NOMBRE} · velcoregames.com/chiripa`} alCerrar={() => setPresume(false)} />}
      {hoja === 'menu' && <Hoja titulo={j.t} alCerrar={() => setHoja(null)}>
        <Renglones>
          <Renglon icono="libro" t={S.como} alTocar={() => setHoja('como')} />
          <Renglon icono="cambiar" t={S.rendirse} alTocar={() => (ultimo.current ? setHoja('nueva') : otra(fin?.r.sigue?.op))} />
          <Sonidos />
          <TuColor />
          <Renglon icono="cartas" t={reto ? R.salir : S.otroJuego} sub={fin ? undefined : 'Esta partida se queda guardada.'} alTocar={alMenu} />
        </Renglones>
        <h3 className="subtitulo">{S.marcas}</h3><Datos j={j} m={marcaDe(claveDe(j.id, op), menosEsMejor(j.mide))} />
      </Hoja>}
      {hoja === 'como' && <Como j={j} alCerrar={() => setHoja(null)} />}
      {hoja === 'nueva' && <Hoja titulo={S.seguroNueva} alCerrar={() => setHoja(null)}><p className="suave">{S.seguroSub}</p><button type="button" className="boton amarillo" onClick={() => otra()}>{S.siNueva}</button><button type="button" className="enlace" onClick={() => setHoja(null)}>{S.no}</button></Hoja>}
    </main>
  );
}
export const Como = ({ j, alCerrar }: { j: Juego; alCerrar: () => void }) => <Hoja titulo={S.como} alCerrar={alCerrar}><ol className="como-solo">{j.como.map(t => <li key={t}>{t}</li>)}</ol><button type="button" className="boton amarillo" onClick={alCerrar}>{S.listo}</button></Hoja>;
