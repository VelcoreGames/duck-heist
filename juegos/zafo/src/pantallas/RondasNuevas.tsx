import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { TARJETAS } from '../tarjetas';
import { DIBUJO_PAPEL } from '../dibujos';
import { brinca, estalla } from '../efectos';
import { Aro } from '../piezas/Aro';
import { IconoModo, Reverso, Trazos } from '../piezas/Trazos';
import { Filas } from '../piezas/Filas';
import { Hoja } from '../piezas/Hoja';
import { Icono } from '../piezas/Icono';
import { Hecho, Lienzo } from '../piezas/Lienzo';
import { NoGusta } from '../piezas/NoGusta';
import { Cara } from '../piezas/Persona';
import { tiembla, useCuenta } from '../reloj';
import type { Fila } from '../rondas';
import { vaConLetra } from '../rondasNuevas';
import { suena } from '../sonidos';
import { R, lista } from '../textos';
import { N, PAPEL, PAPELES } from '../textosNuevos';
import type { Estado, HojaCuaderno, Jugador, Papel, Ronda } from '../tipos';

export type QueRonda = 'responder' | 'votar' | 'seguir' | 'siguiente' | 'otra' | 'basta' | 'tachar' | 'juntar' | 'contar' | 'estrella' | 'pagina';
export interface DeRonda {
  estado: Estado; r: Ronda; mio: boolean; mia: string | null; gente: Jugador[]; ocupado: boolean; ahora: () => number;
  nombre: (id: string | null) => string;
  /** El nombre de alguien, o "tú". */
  tu: (id: string | null | undefined) => string;
  hacer: (que: QueRonda, valor?: string | null) => Promise<boolean>;
  boton: (valor: string, contenido: ReactNode, clase: string, apagado?: boolean) => ReactNode;
  personas: (ids?: Jugador[], extra?: (id: string) => ReactNode, apagado?: boolean) => ReactNode;
}
export interface Vista { titulo: string; sub?: string; cuerpo?: ReactNode; /** Lo que va antes del título. */ arriba?: ReactNode; /** No decir quién falta. */ callado?: boolean; }
/** Qué va escrito en la carta de la ronda. Null si no lleva carta. */
export interface EnTarjeta { arriba?: string; texto?: string; letra?: string; chica?: boolean; }

const leer = <V,>(clave: string, si: V): V => { try { return JSON.parse(sessionStorage.getItem(clave) ?? '') as V ?? si; } catch { return si; } };
const guardar = (clave: string, v: unknown) => { try { sessionStorage.setItem(clave, JSON.stringify(v)); } catch { /* sin permiso */ } };
/** Lo que se va escribiendo o dibujando se guarda, por si se recarga la página a la mitad. */
const claveDe = (p: DeRonda, que = p.r.clave) => `mdu_${p.r.juego}_${p.estado.sala.id}_${p.r.num}_${que}`;

/** Manda algo solo, una vez, cuando `ya`. Si no llega, lo intenta otra vez. */
function useManda(ya: boolean, mandar: () => Promise<boolean>) {
  const m = useRef(mandar);
  m.current = mandar;
  useEffect(() => {
    if (!ya) return;
    let vivo = true, t: ReturnType<typeof setTimeout>;
    const va = async (veces: number) => { if (vivo && !(await m.current()) && vivo && veces < 6) t = setTimeout(() => void va(veces + 1), 900); };
    void va(0);
    return () => { vivo = false; clearTimeout(t); };
  }, [ya]);
}

export function tarjetaNueva({ r, mio }: DeRonda): EnTarjeta | null {
  const texto = r.propia ?? (r.carta === null ? undefined : TARJETAS[r.carta]?.nombre), m = r.mas ?? {};
  switch (r.juego) {
    case 'basta': return { arriba: N.letra, letra: m.letra, chica: r.fase !== 'responder' };
    case 'paranoia': return texto && (mio || m.salio) ? { arriba: N.secreta, texto } : {};
    case 'fondo': return { arriba: N.etapas[(m.etapa ?? 1) - 1], texto };
    case 'dibujado': return r.fase === 'dibujar' && r.voy ? { arriba: N.dibuja, texto: m.llego ?? '', chica: true } : null;
    case 'lobo': return null;
    default: return { texto, chica: r.fase === 'revisar' };
  }
}

export function vistaNueva(p: DeRonda): Vista {
  const { r, mio, mia, nombre, tu, ocupado, hacer, boton, personas, gente } = p, m = r.mas ?? {}, yo = p.estado.yo.id, quien = nombre(r.quien);
  switch (r.juego) {
    case 'basta':
      if (r.fase === 'responder') return { titulo: N.bastaTu, cuerpo: <HojaBasta p={p} />, callado: true };
      if (r.fase === 'entregar') return { titulo: N.gritaron(tu(r.empieza)), sub: r.empieza === yo ? N.entregando : N.sinEntregar, cuerpo: r.faltan.includes(yo) && <Entrega p={p} />, callado: true };
      return { titulo: N.revisen, sub: N.revisenSub, cuerpo: <Revisa p={p} /> };
    case 'paranoia': {
      if (r.fase === 'preparar') return mio ? { titulo: N.aQuienNombras, sub: N.aQuienSub, cuerpo: <>{personas(gente.filter(j => j.id !== yo))}<Otra p={p} t={N.otraPregunta} /></> } : { titulo: N.escogiendo(quien), sub: N.escogiendoSub };
      const b = m.nombro ?? '';
      return b === yo ? { titulo: N.teNombraron(quien), sub: N.teNombraronSub, cuerpo: <div className="par">{boton('aguila', N.aguila, 'grandote')}{boton('sol', N.sol, 'grandote')}</div> }
        : { titulo: mio ? N.nombraste(nombre(b)) : N.nombraron(quien, nombre(b)), sub: N.nombraronSub(nombre(b)) };
    }
    case 'telepatia': case 'piensen':
      if (r.fase === 'revisar') return { titulo: N.sonIguales, sub: N.sonIgualesSub, cuerpo: <Junta p={p} />, callado: true };
      return { titulo: r.juego === 'telepatia' ? N.aLaVez : N.comoTodos, sub: r.juego === 'telepatia' ? N.aLaVezSub : N.comoTodosSub, cuerpo: <Escribe p={p} tope={30} etiqueta={N.tuRespuesta} listo={N.listo} /> };
    case 'tres':
      if (r.fase === 'preparar') return mio ? { titulo: N.di3, sub: N.di3Sub, cuerpo: <><div className="crece" /><button type="button" className="boton amarillo" disabled={ocupado} onClick={() => hacer('responder', 'ya')}>{N.empezar}</button></> } : { titulo: N.va3(quien), sub: N.va3Sub };
      if (r.fase === 'jugar') return { titulo: mio ? N.di3ya : N.va3(quien), cuerpo: <Cinco p={p} />, callado: true };
      return mio ? { titulo: N.yaDecide, sub: N.deciden } : { titulo: N.alcanzo(quien), cuerpo: <div className="par">{boton('si', N.siAlcanzo, 'grandote')}{boton('no', N.noAlcanzo, 'grandote')}</div> };
    case 'fondo': case 'ardientes': return {
      titulo: r.juego === 'ardientes' ? N.calientes : p.estado.sala.modo === 'pareja' ? N.platiquen : N.platiquenTodos, sub: r.juego === 'ardientes' ? N.calientesSub : N.platiquenSub,
      cuerpo: <><div className="crece" />{boton('si', mia === 'si' ? N.yaContestaste : N.yaPlaticamos, 'boton amarillo centro', ocupado)}<div className="enlaces">{boton('paso', N.paso, 'enlace', ocupado)}<Otra p={p} t={N.otra} />{r.juego === 'fondo' && r.carta && !r.propia && <NoGusta key={r.carta} de="tarjeta" num={r.carta} />}</div></>,
    };
    case 'antojos': return {
      titulo: N.antoja, sub: N.antojaSub,
      cuerpo: <><div className="tercia">{boton('no', N.no, 'grandote')}{boton('talvez', N.talvez, 'grandote')}{boton('si', N.si, 'grandote')}</div><div className="crece" /><div className="enlaces"><SuLista p={p} /><Otra p={p} t={N.otraIdea} /></div></>,
    };
    case 'dibujado': {
      if (r.fase === 'album') return { titulo: N.cuaderno(Number(r.clave.slice(5)) + 1, r.van.length), sub: N.daEstrella, cuerpo: <Cuaderno p={p} />, callado: true };
      if (r.fase === 'dibujar') return { titulo: '', cuerpo: <Dibuja p={p} /> };
      const describe = r.fase === 'describir';
      return {
        titulo: describe ? N.queEs : N.escribeIdea, sub: describe ? N.queEsSub : N.escribeIdeaSub, arriba: describe && <Hecho valor={m.llego ?? null} />,
        cuerpo: <Escribe p={p} tope={60} etiqueta={describe ? N.escribeQue : N.tuIdea} listo={N.listo} idea={!describe && m.idea ? TARJETAS[m.idea]?.nombre : undefined} />,
      };
    }
    case 'lobo': return delLobo(p);
    default: return { titulo: '' };
  }
}

/** Lo que va debajo de las filas cuando se revela. */
export function finNuevo(p: DeRonda): ReactNode {
  const { r } = p, m = r.mas ?? {};
  if (r.juego === 'antojos') return <Lista p={p} />;
  if (r.juego === 'lobo') { const v = votosDe(p); return v.length > 0 && <><h2 className="subtitulo">{N.votos}</h2><Filas filas={v} jugadores={p.estado.jugadores} /></>; }
  return m.moneda ? <Moneda cae={m.moneda} /> : null;
}

const Otra = ({ p, t }: { p: DeRonda; t: string }) => <button type="button" className="enlace" disabled={p.ocupado} onClick={() => p.hacer('otra')}>{t}</button>;

/** Un renglón para escribir. Se puede cambiar mientras falte alguien; al acabarse el tiempo, manda lo que haya. */
function Escribe({ p, tope, etiqueta, listo, idea }: { p: DeRonda; tope: number; etiqueta: string; listo: string; idea?: string }) {
  const clave = claveDe(p), [t, setT] = useState(() => leer(clave, '')), [cambia, setCambia] = useState(false);
  const { mia, r, ocupado } = p, limpio = t.trim(), minimo = r.juego === 'dibujado' ? 2 : 1;
  const mandar = (v: string) => { setCambia(false); return p.hacer('responder', v); };
  useManda(useYa(p) && mia === null && limpio.length >= minimo, () => mandar(limpio));
  if (mia !== null && !cambia) return <div className="escribiste"><p>{N.escribiste(mia)}</p><button type="button" className="chico" onClick={() => setCambia(true)}>{N.cambiar}</button></div>;
  const enviar = (e: FormEvent) => { e.preventDefault(); if (limpio.length >= minimo && !ocupado) void mandar(limpio); };
  return <form className="columna" onSubmit={enviar}>
    <input className="campo" aria-label={etiqueta} placeholder={etiqueta} value={t} maxLength={tope} autoComplete="off" enterKeyHint="send" onChange={e => { setT(e.target.value); guardar(clave, e.target.value); }} />
    <button type="submit" className="boton amarillo" disabled={ocupado || limpio.length < minimo}>{listo}</button>
    {idea && <button type="button" className="respuesta" disabled={ocupado} onClick={() => { setT(idea); guardar(clave, idea); }}><small>{N.usarIdea}</small>{idea}</button>}
  </form>;
}
/** Si ya se acabó el tiempo de esta fase. */
const useYa = ({ r, ahora }: DeRonda) => useCuenta(r.saltar ? new Date(r.saltar).getTime() - 1500 : ahora() + 1e6, ahora) === 0 && !!r.saltar;

// ---------------------------------------------------------------- ¡Basta!

const CINCO = ['', '', '', '', ''];
function HojaBasta({ p }: { p: DeRonda }) {
  const { r, ocupado, hacer, ahora } = p, clave = claveDe(p, 'hoja'), letra = r.mas?.letra ?? '';
  const [hoja, setHoja] = useState(() => leer(clave, CINCO)), form = useRef<HTMLFormElement>(null);
  const faltan = hoja.filter(t => !t.trim()).length, tarde = !!r.saltar && new Date(r.saltar).getTime() <= ahora();
  const poner = (i: number, t: string) => { const l = hoja.map((v, k) => (k === i ? t : v)); setHoja(l); guardar(clave, l); };
  const gritar = () => { if (!ocupado && (!faltan || tarde)) void hacer('basta', JSON.stringify(hoja.map(t => t.trim()))); };
  const sigue = (e: FormEvent) => {
    e.preventDefault();
    const vacio = [...form.current!.querySelectorAll('input')].find(x => !x.value.trim());
    if (vacio) vacio.focus(); else gritar();
  };
  if (!r.voy) return null;
  return <form ref={form} className="basta" onSubmit={sigue}>
    {TARJETAS[r.carta!].opciones!.map((c, i) => {
      const mal = !!hoja[i].trim() && !vaConLetra(hoja[i], letra);
      return <label key={c} data-mal={mal || undefined}><span>{c}</span><input className="campo" value={hoja[i]} maxLength={30} autoComplete="off" autoCapitalize="sentences" enterKeyHint="next" aria-invalid={mal || undefined} onChange={e => poner(i, e.target.value)} />{mal && <small>{N.noVa(letra)}</small>}</label>;
    })}
    <button type="button" className="boton rojo grita" data-suena="cumplida" disabled={ocupado || (!!faltan && !tarde)} onClick={gritar}>{!faltan ? N.basta : tarde ? N.bastaYa : N.bastaFalta(faltan)}</button>
  </form>;
}
/** Alguien gritó: lo que lleve escrito se manda solo. */
function Entrega({ p }: { p: DeRonda }) {
  useManda(true, () => p.hacer('responder', JSON.stringify(leer(claveDe(p, 'hoja'), CINCO).map(t => t.trim()))));
  return null;
}
function Revisa({ p }: { p: DeRonda }) {
  const { r, mia, ocupado, hacer, estado: { jugadores, yo } } = p, { hojas = [], tachas = {}, mias = [] } = r.mas ?? {};
  return <>
    <div className="revisa">{TARJETAS[r.carta!].opciones!.map((c, i) => {
      const van = hojas.map(h => ({ id: h.jugador, ...h.palabras[i] })).filter(x => x.t);
      return <section key={c}><h2>{c}</h2>{van.length ? <div>{van.map(x => {
        const k = `${x.id}:${i + 1}`, n = tachas[k] ?? 0, j = jugadores.findIndex(y => y.id === x.id);
        return <button key={k} type="button" data-suena="paso" data-nada={!x.vale || undefined} aria-pressed={mias.includes(k)} disabled={x.id === yo.id || !r.voy || ocupado} onClick={() => hacer('tachar', k)}>
          <Cara i={j} /><b>{x.t}</b><small>{x.vale || (n ? N.tachas(n) : N.nada)}</small>
        </button>;
      })}</div> : <p className="suave">{N.nada}</p>}</section>;
    })}</div>
    {r.voy && <button type="button" className="boton amarillo pegado" data-suena="voto" disabled={ocupado || mia === 'ya'} onClick={() => hacer('responder', 'ya')}>{N.yaRevise}</button>}
  </>;
}

// ---------------------------------------------------------------- Paranoia, Telepatía, Piensen igual y Di 3

function Moneda({ cae }: { cae: 'aguila' | 'sol' }) {
  return <div className="volado" role="status"><span className="monedita" data-cae={cae} aria-hidden="true"><i><Trazos d={AGUILA} /></i><i><Trazos d={SOL} /></i></span><p>{N.cayo(cae === 'sol' ? N.sol.toLowerCase() : N.aguila.toLowerCase())}</p></div>;
}
const SOL = ['h o50 50 46', 'c o50 50 38', 'h s50 50 34 12 .7', 'c o50 50 19', 'n o43 47 3;o57 47 3', 'n3.5 M42 56 Q50 63 58 56'];
const AGUILA = ['h o50 50 46', 'c o50 50 38', 'n M50 40 C40 24 26 24 16 34 C22 36 22 40 20 44 C26 44 28 48 28 52 C34 50 38 54 40 58 L50 70 L60 58 C62 54 66 50 72 52 C72 48 74 44 80 44 C78 40 78 36 84 34 C74 24 60 24 50 40 Z', 'h M50 18 a9 9 0 0 1 8 13 L50 42 L42 31 a9 9 0 0 1 8 -13 Z', 'n o47 26 2', 'n p42 68 58 68 54 82 46 82'];

/** ¿"Refri" y "refrigerador" son lo mismo? Se tocan dos y se vuelven una. */
function Junta({ p }: { p: DeRonda }) {
  const { r, ocupado, hacer, tu } = p, grupos = r.mas?.grupos ?? [], [una, setUna] = useState<string | null>(null);
  const primera = grupos.find(g => g.de[0] === una);
  const tocar = (id: string) => { if (!primera) return setUna(id); setUna(null); if (id !== una) void hacer('juntar', `${una}:${id}`); };
  return <>
    <div className="columna-corta">{grupos.map(g => <button key={g.de[0]} type="button" data-suena="escoge" className="respuesta con-n" aria-pressed={g.de[0] === una} disabled={!r.voy || ocupado} onClick={() => tocar(g.de[0])}><span>{g.t}<small>{lista(g.de.map(tu))}</small></span>{g.de.length > 1 && <b className="fila-n">{g.de.length}</b>}</button>)}</div>
    {primera && <p className="suave centrado" role="status">{N.juntaCon(primera.t)}</p>}
    <div className="crece" />
    {r.voy && <button type="button" className="boton amarillo" disabled={ocupado} onClick={() => hacer('contar')}>{N.nadaIgual}</button>}
  </>;
}

const SEGUNDOS = 5;
/** Los cinco segundos de quien dice tres cosas. En su pantalla suena el reloj, y al acabarse pasa solo a la votación. */
function Cinco({ p }: { p: DeRonda }) {
  const { r, mio, ahora, hacer, ocupado } = p, hasta = new Date(r.desde).getTime() + SEGUNDOS * 1000, n = useCuenta(hasta, ahora), antes = useRef(n);
  useEffect(() => {
    if (antes.current === n) return;
    antes.current = n;
    if (n) suena('tic', { db: mio ? 2 : -4 }); else if (mio) { suena('vencida'); tiembla([160, 60, 160]); }
  }, [n, mio]);
  useManda(mio && n === 0, () => hacer('responder', 'ya'));
  return <><div className="crece" /><Aro hasta={hasta} dura={SEGUNDOS} ahora={ahora} poco={2} /><div className="crece" />{mio && <button type="button" className="boton verde" disabled={ocupado} onClick={() => hacer('responder', 'ya')}>{N.yaDije}</button>}</>;
}

// ---------------------------------------------------------------- Antojos

function Lista({ p }: { p: DeRonda }) {
  const van = p.r.mas?.lista ?? [];
  return <section className="su-lista"><h2 className="subtitulo">{N.suLista}</h2>
    {van.length ? <ul className="filas">{van.map(x => <li key={x.carta}><span className="fila-texto"><b>{TARJETAS[x.carta].nombre}</b><small>{x.como === 2 ? N.losDosSi : N.conTalvez}</small></span></li>)}</ul> : <p className="suave">{N.listaVacia}</p>}
    <p className="suave chiquito">{N.reglaNo}</p></section>;
}
function SuLista({ p }: { p: DeRonda }) {
  const [ver, setVer] = useState(false), n = p.r.mas?.lista?.length ?? 0;
  return <>{n > 0 && <button type="button" className="enlace" onClick={() => setVer(true)}>{N.paraVer(n)}</button>}{ver && <Hoja titulo={N.suLista} alCerrar={() => setVer(false)}><p className="suave">{N.suListaSub}</p><Lista p={p} /></Hoja>}</>;
}

// ---------------------------------------------------------------- Teléfono dibujado

function Dibuja({ p }: { p: DeRonda }) {
  const { mia, ocupado, r } = p, clave = claveDe(p), [v, setV] = useState(() => leer(clave, '')), [otra, setOtra] = useState(false), n = useCuenta(new Date(r.saltar ?? r.desde).getTime(), p.ahora);
  const mandar = (x: string) => { setOtra(false); return p.hacer('responder', x); };
  useManda(useYa(p) && mia === null && !!v, () => mandar(v));
  if (mia !== null && !otra) return <><Hecho valor={mia} /><div className="escribiste"><p>{N.esperen}</p><button type="button" className="chico" onClick={() => setOtra(true)}>{N.cambiar}</button></div></>;
  return <>
    <Lienzo empieza={v} apagado={ocupado} cambia={x => { setV(x); guardar(clave, x); }} />
    {n > 0 && n <= 30 && <p className="centrado suave" role="timer">{R.segundos(n)}</p>}
    <button type="button" className="boton amarillo" data-suena="va" disabled={ocupado || !v} onClick={() => mandar(v)}>{N.listoDibujo}</button>
  </>;
}
/** Un cuaderno abierto: cómo fue cambiando de mano en mano. */
function Cuaderno({ p }: { p: DeRonda }) {
  const { r, mia, tu, nombre, ocupado, hacer, estado: { yo } } = p, hojas = (r.mas?.hojas ?? []) as unknown as HojaCuaderno[], ultimo = Number(r.clave.slice(5)) + 1 >= r.van.length;
  return <>
    <ol className="cuaderno">{hojas.map((h, i) => (
      <li key={i} style={{ animationDelay: `${0.45 * i}s` }}>
        <p className="cuaderno-de"><b>{(i === 0 ? N.escribio : i % 2 ? N.dibujo : N.creyo)(tu(h.de))}</b>
          {h.de !== yo.id && r.voy && <button type="button" className="estrella" data-suena="puntos" aria-pressed={mia === String(i)} aria-label={N.estrella(nombre(h.de))} disabled={ocupado || !h.valor} onClick={e => { estalla(e.currentTarget, ['#ffc42e', '#fff'], 10); void hacer('estrella', String(i)); }}><Trazos d={ESTRELLA} />{h.n > 0 && <span>{h.n}</span>}</button>}
          {h.de === yo.id && h.n > 0 && <span className="estrella"><Trazos d={ESTRELLA} /><span>{h.n}</span></span>}</p>
        {i % 2 ? <Hecho valor={h.valor} de={N.dibujo(nombre(h.de))} /> : <p className="cuaderno-texto">{h.valor ?? N.enBlanco}</p>}
      </li>
    ))}</ol>
    <button type="button" className="boton amarillo pegado" disabled={ocupado} onClick={() => hacer('pagina')}>{ultimo ? N.verPuntos : N.otroCuaderno}</button>
  </>;
}
const ESTRELLA = ['c s50 54 48 5 .48'];

// ---------------------------------------------------------------- El lobo

const deQuienes = (p: DeRonda, ids: string[]) => p.estado.jugadores.filter(j => ids.includes(j.id));
/** Quién votó por quién, el último día. */
function votosDe({ r, tu, estado: { jugadores, yo } }: DeRonda): Fila[] {
  const votos = Object.entries(r.mas?.votos ?? {}), por = [...new Set(votos.map(v => v[1]))].map(a => ({ a, de: votos.filter(v => v[1] === a).map(v => v[0]) })).sort((x, y) => y.de.length - x.de.length);
  return por.map(({ a, de }) => ({ id: a, cara: jugadores.find(j => j.id === a), titulo: a === 'nadie' ? N.porNadie : a === yo.id ? 'Tú' : tu(a), detalle: lista(de.map(tu)), n: de.length, marca: false }));
}
const Cielo = ({ dia }: { dia: boolean }) => <div className="cielo" data-dia={dia || undefined} aria-hidden="true"><i /><Trazos d={dia ? CASAS_DIA : CASAS} /></div>;
const CASAS = ['h p0 74 22 52 44 74;p52 78 76 48 100 78', 'n r4 72 36 30 0;r57 76 38 26 0;p-30 100 -30 86 6 90 6 100;p94 100 94 88 130 84 130 100', 'c r14 80 7 8 1;r26 80 7 8 1;r66 84 7 8 1'];
const CASAS_DIA = ['h p0 74 22 52 44 74;p52 78 76 48 100 78', 'c r4 72 36 30 0;r57 76 38 26 0', 'n r14 80 7 8 1;r26 80 7 8 1;r66 84 7 8 1;r78 84 10 18 1'];

/** Mi papel: tapado, y se ve al tocarlo. */
function PapelSecreto({ papel, alVer }: { papel: Papel; alVer?: () => void }) {
  const [vista, setVista] = useState(false);
  return <button type="button" className="escena secreta" data-suena="voltea" aria-pressed={vista} aria-label={vista ? `${PAPELES[papel].t}. ${N.tapar}` : N.verPapel} onClick={() => { setVista(v => !v); alVer?.(); }}>
    <span className="tapete"><span className="voltea" data-abajo={!vista || undefined}>
      <span className="cara-carta tarjeta alta"><span className="tarjeta-marco papel-lobo">
        {vista && <><Trazos d={DIBUJO_PAPEL[papel]} /><span className="tarjeta-texto">{PAPELES[papel].t}</span><span className="tarjeta-sub">{PAPELES[papel].d}</span></>}
      </span></span>
      <span className="cara-reverso"><Reverso /></span>
    </span></span>
  </button>;
}
function VerPapel({ p }: { p: DeRonda }) {
  const [ver, setVer] = useState(false), papel = p.r.mas?.papel, manada = p.r.mas?.manada ?? [];
  if (!papel) return null;
  return <><button type="button" className="chico con-icono al-centro" onClick={() => setVer(true)}><Icono de="escudo" tam={17} />{N.miPapel}</button>
    {ver && <Hoja titulo={PAPELES[papel].t} alCerrar={() => setVer(false)}><div className="papel-hoja f-lobo"><Trazos d={DIBUJO_PAPEL[papel]} /></div><p>{PAPELES[papel].d}</p>{papel === 'lobo' && <p><b>{manada.length ? N.tuManada(lista(manada.map(p.nombre))) : N.loboSolo}</b></p>}<Vistos p={p} /></Hoja>}</>;
}
function Vistos({ p }: { p: DeRonda }) {
  const van = Object.entries(p.r.mas?.vistos ?? {});
  return van.length > 0 && <div className="vistos"><h2 className="subtitulo">{N.vistos}</h2><ul>{van.map(([id, lobo]) => <li key={id} data-lobo={lobo || undefined}><b>{p.nombre(id)}</b> {lobo ? N.esLobo : N.noEsLobo}</li>)}</ul></div>;
}
function Primero({ p }: { p: DeRonda }) {
  const [ya, setYa] = useState(false), { r, mia, ocupado, hacer, nombre } = p, { papel, manada = [], cuantos = 1, bruja = false } = r.mas ?? {};
  return <>
    <PapelSecreto papel={papel!} alVer={() => setYa(true)} />
    <p className="suave centrado">{ya && papel === 'lobo' ? (manada?.length ? N.tuManada(lista(manada.map(nombre))) : N.loboSolo) : N.hayLobos(cuantos, bruja)}</p>
    <button type="button" className="boton amarillo" data-suena="voto" disabled={ocupado || mia !== null || !ya} onClick={() => hacer('responder', 'ya')}>{N.yaVi}</button>
  </>;
}
const Cayeron = ({ p, ids }: { p: DeRonda; ids: string[] }) => {
  const ref = useRef<HTMLUListElement>(null), van = (p.r.mas?.muertos ?? []).filter(m => ids.includes(m.id));
  useLayoutEffect(() => { for (const [i, e] of [...ref.current?.children ?? []].entries()) brinca(e, 1.12, 500 + 300 * i); }, []);
  return van.length ? <ul ref={ref} className="cayeron">{van.map(m => <li key={m.id} data-lobo={m.papel === 'lobo' || undefined}><Trazos d={DIBUJO_PAPEL[m.papel]} /><span><b>{m.id === p.estado.yo.id ? 'Tú' : p.nombre(m.id)}</b>{PAPEL[m.papel]}</span></li>)}</ul> : null;
};

function delLobo(p: DeRonda): Vista {
  const { r, tu, nombre, personas, boton, hacer, mia, ocupado } = p, m = r.mas ?? {}, yo = p.estado.yo.id, vivos = m.vivos ?? [], vivo = vivos.includes(yo), papel = m.papel, noche = m.noche ?? 1;
  const otros = deQuienes(p, vivos.filter(id => id !== yo && !(r.fase === 'noche' && m.manada?.includes(id))));
  const Tu = (id: string) => (id === yo ? 'Tú' : nombre(id));
  if (!papel) return { titulo: N.noche(noche), sub: R.entrasLuego, callado: true };
  if (r.fase === 'papel') return { titulo: N.verPapel, sub: N.verPapelSub, cuerpo: <Primero p={p} /> };
  if (r.fase === 'noche') {
    const arriba = <Cielo dia={false} />;
    if (!vivo) return { titulo: N.noche(noche), sub: N.fuera, arriba, callado: true };
    const elige = (id: string) => { const l = Object.entries(m.eligen ?? {}).filter(([de, a]) => de !== yo && a === id).map(([de]) => nombre(de)); return l.length > 0 && <small>{N.escogio(lista(l))}</small>; };
    return {
      titulo: papel === 'lobo' ? N.nocheLobo : papel === 'vidente' ? N.nocheVidente : N.nochePueblo, sub: papel === 'lobo' ? (m.manada?.length ? N.nocheLoboSub : N.verPapelSub) : papel === 'vidente' ? N.nocheVidenteSub : N.nochePuebloSub, arriba,
      cuerpo: <>{personas(otros, elige, papel === 'vidente' && mia !== null)}{papel === 'vidente' && <Vistos p={p} />}<VerPapel p={p} /></>,
    };
  }
  if (r.fase === 'bruja') {
    const arriba = <Cielo dia={false} />;
    if (papel !== 'bruja' || !vivo) return { titulo: N.bruja, sub: vivo ? N.duermen : N.fuera, arriba, callado: true };
    return {
      titulo: N.brujaTu, sub: m.victima ? N.brujaVictima(tu(m.victima)) : m.cura ? N.brujaNadie : N.brujaSinVictima, arriba,
      cuerpo: <>{m.victima && m.cura && <button type="button" className="boton verde" data-suena="verde" disabled={ocupado} onClick={() => hacer('responder', 'salvar')}>{N.salvar(tu(m.victima))}</button>}
        {m.veneno && <><p className="suave centrado">{N.envenenar}</p>{personas(otros)}</>}{boton('nada', N.noUsar, 'boton oscuro', ocupado)}</>,
    };
  }
  const murio = m.murio ?? [];
  if (r.fase === 'dia') return {
    titulo: N.murio(murio.map(Tu)), sub: vivo ? N.platiquenDia : N.fuera, arriba: <Cielo dia />,
    cuerpo: <><Cayeron p={p} ids={murio} />{vivo && <>{personas(otros)}{boton('nadie', N.nadie, 'respuesta nadie')}<VerPapel p={p} /></>}</>,
  };
  return {
    titulo: murio.length ? N.salioDia(Tu(murio[0])) : N.nadieDia, sub: murio.length ? undefined : N.nadieDiaSub, arriba: <Cielo dia />, callado: true,
    cuerpo: <><Cayeron p={p} ids={murio} /><h2 className="subtitulo">{N.votos}</h2><Filas filas={votosDe(p)} jugadores={p.estado.jugadores} /><div className="crece" /><button type="button" className="boton amarillo" disabled={ocupado} onClick={() => hacer('siguiente')}>{N.aDormir}</button></>,
  };
}

/** El dibujo que va en la carta cuando no se puede enseñar qué dice. */
export const Tapada = ({ juego }: { juego: Ronda['juego'] }) => <div className="tarjeta-dibujo"><IconoModo tipo={juego} /></div>;
