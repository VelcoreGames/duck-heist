import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { adivinaron, alcanzo, arranca, cerca, conEquipos, creen, dice, escoge, explota, falta, otroTema, ponen, seAcabo, sigue, type PorTurno, type Sale } from '../celular';
import { EquiposCel, Personas, TablaCel, Tarjeta, arribaDe } from '../piezas/Celular';
import { Aro } from '../piezas/Aro';
import { Escala } from '../piezas/Escala';
import { Filas } from '../piezas/Filas';
import { NoGusta } from '../piezas/NoGusta';
import { Cara } from '../piezas/Persona';
import { estalla, sacude } from '../efectos';
import { leeCelular } from '../lectura';
import { Repite, seOye } from '../piezas/Voz';
import { tiembla, useCuenta } from '../reloj';
import type { Fila } from '../rondas';
import { suena } from '../sonidos';
import { R, lista } from '../textos';
import { F } from '../textosFamilia';
import { H } from '../textosNoche';
import { N } from '../textosNuevos';
import type { Jugador, Ronda } from '../tipos';
import { Bomba, Explica } from './MiTurno';

interface Props { p: PorTurno; va: Sale; poner: (p: PorTurno) => void; }
const ahora = () => Date.now(), SEGUNDOS = 5, PALABRAS = 30;

/** Los de un solo celular que van por turnos: a quien le toca lo agarra, y al terminar se ve cómo van. */
export function PorTurnos({ p, va, poner }: Props) {
  const gente = useMemo(() => p.gente.map((q, i) => ({ id: String(i), nombre: q.nombre, activo: true }) as Jugador), [p.gente]), q = p.gente[p.turno], palabras = conEquipos(p.juego);
  // Lo que se ve va a la par de lo que se oye.
  useEffect(() => {
    if (p.fase !== 'resultado') return;
    const bien = p.juego === 'bomba' ? null : p.sumo.some(n => n > 0);
    if (bien === null) return;
    suena(bien ? 'bien' : 'mal', { cuando: 0.3 });
    const t = setTimeout(() => { const h = document.querySelector('.ronda-titulo h1'); if (bien) estalla(h, undefined, 26); else sacude(h, 8); }, 400);
    return () => clearTimeout(t);
  }, [p.fase]);

  if (p.fase === 'corre' && p.juego !== 'tres') {
    const cartas = p.mazo.slice(0, PALABRAS).map(s => Number(s.clave));
    const ronda = { num: p.va, juego: p.juego, cartas: palabras ? cartas : null, carta: palabras ? null : cartas[0], desde: new Date(p.desde).toISOString(), dato: p.dato, equipos: p.equipos ? { de: [[], []], lleva: [0, 0] } : null } as unknown as Ronda;
    const enviar = async (v: string) => { poner(palabras ? adivinaron(p, v.split(',').map(x => (x === '' ? -1 : p.equipos ? 99 : Number(x)))) : explota(p, Number(v))); return true; };
    return palabras ? <Explica sala={`cel${p.desde}`} ronda={ronda} yo={String(p.turno)} gente={gente} todos={gente} ahora={ahora} ocupado={false} enviar={enviar} /> : <Bomba sala="cel" ronda={ronda} yo="" gente={gente} todos={gente} ahora={ahora} ocupado={false} enviar={enviar} />;
  }
  const quien = (sub?: string) => <div key={`${p.va} ${p.fase}`} className="turno-quien entra" aria-live="polite"><Cara i={p.turno} grande /><div><h1>{H.pasalo(q.nombre)}</h1>{sub && <p className="suave">{sub}</p>}</div></div>;
  const titulo = (t: string, sub?: string) => <div key={`t${p.va} ${p.fase}`} className="ronda-titulo entra" aria-live="polite"><h1>{t}</h1>{sub && <p className="suave">{sub}</p>}</div>;
  const otro = <button type="button" className="enlace" data-suena="carta" onClick={() => poner(otroTema(p))}>{R.otroTema}</button>;
  const carta = (mas: Partial<Parameters<typeof Tarjeta>[0]> = {}) => <Tarjeta key={`c${va.clave}`} juego={p.juego} arriba={arribaDe(p.juego, va)} lee={leeCelular(p, va)} {...mas}>{'children' in mas ? mas.children : va.texto}</Tarjeta>;
  const empezar = (t: string) => <button type="button" className="boton amarillo" data-suena="empieza" onClick={() => poner(arranca(p, Date.now()))}>{t}</button>;
  const marco = (c: ReactNode) => <section className={`ronda f-${p.juego}`}>{c}</section>;
  /** Cómo quedó el turno: lo suyo, la tabla y el botón del que sigue. */
  const fin = (arriba: ReactNode) => marco(<>
    {arriba}
    <TablaCel p={p} sumo={p.sumo} />
    <div className="crece" />
    {!palabras && <NoGusta key={va.clave} de="tarjeta" num={Number(va.clave)} />}
    <button type="button" className="boton amarillo pegado" data-suena="carta" onClick={() => poner(sigue(p))}>{p.va < p.de ? H.siguienteTurno : H.verGanador}</button>
  </>);
  const nombres = (l: number[]) => lista(l.map(i => p.gente[i].nombre));

  switch (p.juego) {
    case 'mimica': case 'prohibida': {
      const actua = p.juego === 'mimica';
      if (p.fase === 'listo') return marco(<>
        {quien()}{carta({ children: undefined })}{titulo('', `${actua ? R.actuaTu : R.explicaTu}${p.equipos ? ` ${F.soloTuEquipo}` : ''}`)}
        <div className="crece" />{p.equipos && <EquiposCel p={p} va={p.equipos[p.turno]} />}{empezar(R.minuto)}
      </>);
      const son = p.lista.filter(x => x >= 0), filas: Fila[] = p.lista.map((a, i) => ({ id: p.mazo[i].clave, cara: gente[a], titulo: p.mazo[i].texto, detalle: a < 0 ? R.nadieAtino : p.equipos ? F.laAtinaron : R.leAtinoA(p.gente[a].nombre), n: 0, marca: a >= 0 }));
      return fin(<>{titulo(R.adivinaron(son.length), (actua ? R.actuo : R.explico)(q.nombre))}<Filas filas={filas} jugadores={gente} /></>);
    }
    case 'bomba':
      if (p.fase === 'listo') return marco(<>{quien(R.bombaTu)}{carta()}<div className="crece" />{empezar(R.prender)}{otro}</>);
      return fin(<>{titulo(R.leExploto(p.gente[p.lista[0]].nombre), R.demasGanan)}<div className="pum" aria-hidden="true"><span>{R.bum}</span></div></>);
    case 'tres':
      if (p.fase === 'listo') return marco(<>{quien()}{carta({ children: undefined })}{titulo('', N.di3Sub)}<div className="crece" />{empezar(N.empezar)}</>);
      if (p.fase === 'corre') return marco(<>{carta()}{titulo(N.di3ya)}<Cinco key={p.desde} p={p} ya={() => poner(seAcabo(p))} /></>);
      return marco(<>{carta()}{titulo(N.alcanzo(q.nombre))}<div className="par">{[true, false].map(si => <button key={String(si)} type="button" className="grandote" data-suena="" onClick={e => { suena(si ? 'bien' : 'mal'); if (si) estalla(e.currentTarget); poner(alcanzo(p, si)); }}>{si ? N.siAlcanzo : N.noAlcanzo}</button>)}</div><div className="crece" /><NoGusta key={va.clave} de="tarjeta" num={Number(va.clave)} /></>);
    case 'cuento':
      if (p.fase === 'listo') return marco(<>{quien()}{carta()}{titulo(R.quePasa, H.cuentaElige)}<div className="par">{[1, 0].map(n => <button key={n} type="button" className="grandote" data-suena="escoge" onClick={() => poner(escoge(p, n))}>{n ? R.seraVerdad : R.seraCuento}</button>)}</div><div className="crece" />{otro}</>);
      if (p.fase === 'contestan') return marco(<>{carta()}<Creen p={p} titulo={titulo(H.cuenta(q.nombre), H.cuentaSub)} poner={poner} /></>);
      return fin(<>{carta({ chica: true, sello: <b className="sello-chico" data-va={p.eligio === 1 || undefined} data-t={p.eligio === 1 ? R.selloVerdad : R.selloCuento} aria-hidden="true" /> })}{titulo(p.eligio === 1 ? R.eraVerdad : R.eraCuento, R.engano(q.nombre, p.sumo[p.turno]))}</>);
    case 'conoces': {
      const o = va.opciones ?? [], opciones = (tocar: (i: number) => void) => <div key={`o${falta(p)} ${p.fase}`} className="columna-corta">{o.map((t, i) => <button key={i} type="button" className="respuesta" data-suena="voto" onClick={() => tocar(i)}>{t}</button>)}</div>;
      if (p.fase === 'listo') return marco(<>{quien(H.teContestaSub)}{carta()}{opciones(i => poner(escoge(p, i)))}<div className="crece" />{otro}</>);
      if (p.fase === 'contestan') { const i = falta(p); return marco(<>{carta()}<div key={i} className="turno-quien entra" aria-live="polite"><Cara i={i} grande /><div><h1>{H.diQue(p.gente[i].nombre)}</h1><p className="suave">{H.diQueSub(q.nombre)}</p></div></div>{opciones(n => poner(dice(p, n)))}</>); }
      const filas: Fila[] = o.map((t, i) => { const v = p.lista.flatMap((x, k) => (x === i && k !== p.turno ? [k] : [])); return { id: String(i), titulo: t, detalle: nombres(v), n: v.length, marca: i === p.eligio }; });
      return fin(<>{carta({ chica: true })}{titulo(H.contesto(q.nombre))}<Filas filas={filas} jugadores={gente} /></>);
    }
    default: return <Sintonia key={p.va} p={p} va={va} poner={poner} quien={quien} titulo={titulo} otro={otro} marco={marco} fin={fin} />;
  }
}

/** Los cinco segundos de Di 3. */
function Cinco({ p, ya }: { p: PorTurno; ya: () => void }) {
  const hasta = p.desde + SEGUNDOS * 1000, n = useCuenta(hasta, ahora), antes = useRef(n);
  useEffect(() => {
    if (n && antes.current !== n) suena('tic', { db: 2 });
    antes.current = n;
    if (!n) { suena('vencida'); tiembla([160, 60, 160]); ya(); }
  }, [n]);
  return <><div className="crece" /><Aro hasta={hasta} dura={SEGUNDOS} ahora={ahora} poco={2} /><div className="crece" /><button type="button" className="boton verde" onClick={ya}>{N.yaDije}</button></>;
}

function Creen({ p, titulo, poner }: { p: PorTurno; titulo: ReactNode; poner: (p: PorTurno) => void }) {
  const [si, setSi] = useState<number[]>([]);
  return <>
    {titulo}
    <Personas gente={p.gente} sin={p.turno} van={si} grandes={p.gente.length < 5} tocar={i => setSi(l => (l.includes(i) ? l.filter(x => x !== i) : [...l, i]))} />
    <div className="crece" />
    <button type="button" className="boton amarillo pegado" onClick={() => poner(creen(p, si))}>{si.length ? H.yaCreen : H.nadieCree}</button>
  </>;
}

/** La marca secreta solo se ve mientras se mantiene apretado el botón. */
function Sintonia({ p, va, poner, quien, titulo, otro, marco, fin }: Props & { quien: (sub?: string) => ReactNode; titulo: (t: string, sub?: string) => ReactNode; otro: ReactNode; marco: (c: ReactNode) => ReactNode; fin: (c: ReactNode) => ReactNode }) {
  const [ve, setVe] = useState(false), [vio, setVio] = useState(false), [donde, setDonde] = useState(50), extremos = va.opciones ?? [], q = p.gente[p.turno];
  const abre = (e: PointerEvent | KeyboardEvent) => { if ('key' in e ? e.repeat || (e.key !== ' ' && e.key !== 'Enter') : e.button) return; e.preventDefault(); if (!ve) suena('voltea'); setVe(true); }, tapa = () => { if (ve) { setVe(false); setVio(true); } };
  const carta = (cuerpo: ReactNode) => <div className="tarjeta"><div className="tarjeta-marco"><div className="tarjeta-arriba"><span>{arribaDe('sintonia', va)}</span>{seOye(leeCelular(p, va)) && <Repite texto={leeCelular(p, va)} />}</div>{cuerpo}</div></div>;
  if (p.fase === 'listo') return marco(<>
    {quien()}{carta(<Escala extremos={extremos} meta={ve ? p.dato : null} />)}
    {titulo(vio && !ve ? H.daPista : '', vio && !ve ? H.daPistaSub : ve ? H.marcaSuelta : H.teToca)}
    <div className="crece" />
    <button type="button" className="boton oscuro apretar" data-suena="" onPointerDown={abre} onPointerUp={tapa} onPointerCancel={tapa} onPointerLeave={tapa} onKeyDown={abre} onKeyUp={tapa} onBlur={tapa} onContextMenu={e => e.preventDefault()}>{H.marca}</button>
    <button type="button" className="boton amarillo" disabled={!vio || ve} onClick={() => poner(escoge(p, null))}>{H.yaDiPista}</button>{otro}
  </>);
  if (p.fase === 'contestan') return marco(<>{carta(<Escala extremos={extremos} valor={donde} mover={setDonde} />)}{titulo(H.muevan(q.nombre), H.muevanSub)}<div className="crece" /><button type="button" className="boton amarillo" data-suena="voto" onClick={() => poner(ponen(p, donde))}>{R.aqui}</button></>);
  const lejos = Math.abs((p.eligio ?? 50) - p.dato);
  return fin(<>{carta(<Escala extremos={extremos} meta={p.dato} marcas={[{ id: 'u', nombre: H.ustedes, valor: p.eligio ?? 50, color: '#fff' }]} />)}{titulo(R.sintoniaDe(cerca(lejos)), R.lejos(lejos))}</>);
}
