import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { TARJETAS } from '../tarjetas';
import { Falla } from '../piezas/Falla';
import { Cara } from '../piezas/Persona';
import { IconoModo } from '../piezas/Trazos';
import { POR_LA_DERECHA, POR_LA_IZQUIERDA, brinca, bum, chispas, despide, estalla, sacude } from '../efectos';
import { tiembla, useCuenta, useDespierto } from '../reloj';
import { suena } from '../sonidos';
import type { Jugador, Ronda } from '../tipos';
import { R, T } from '../textos';
import { F } from '../textosFamilia';
import { useLee } from '../piezas/Voz';

/** Lo que dura un turno de Palabra prohibida o de Mímica. */
export const MINUTO = 60;
const desdeDe = (r: Ronda) => new Date(r.desde).getTime();

interface Props {
  sala: string; ronda: Ronda; yo: string; gente: Jugador[]; todos: Jugador[]; ahora: () => number; ocupado: boolean;
  /** Manda el resultado del turno. Dice si llegó. */
  enviar: (valor: string) => Promise<boolean>;
}
const Persona = ({ j, yo, todos, alTocar, apagado = false, suenaA = 'voto' }: { j: Jugador; yo: string; todos: Jugador[]; alTocar: () => void; apagado?: boolean; suenaA?: string }) => (
  <button type="button" className="persona" data-suena={suenaA} disabled={apagado} onClick={alTocar}><Cara i={todos.indexOf(j)} /><span className="nombre">{j.id === yo ? T.tu(j.nombre) : j.nombre}</span></button>
);

interface Avance { lista: string[]; cerrado: boolean; }
/** Lo que va del turno se guarda en el celular, por si se recarga la página a la mitad. */
const leer = (clave: string): Avance => { try { const a = JSON.parse(sessionStorage.getItem(clave) ?? '') as Avance; return Array.isArray(a.lista) ? a : { lista: [], cerrado: false }; } catch { return { lista: [], cerrado: false }; } };
const guardar = (clave: string, a: Avance) => { try { sessionStorage.setItem(clave, JSON.stringify(a)); } catch { /* sin permiso */ } };

/** El celular de quien explica o actúa: una palabra a la vez, durante un minuto. */
export function Explica({ sala, ronda: r, yo, gente, todos, ahora, ocupado, enviar }: Props) {
  useDespierto();
  const cartas = r.cartas ?? [], clave = `mdu_turno_${sala}_${cartas.join()}`;
  const [avance, setAvance] = useState(() => leer(clave));
  const [fallo, setFallo] = useState(false);
  const quedan = useCuenta(desdeDe(r) + MINUTO * 1000, ahora), acabo = quedan === 0;
  const { lista, cerrado } = avance, actua = r.juego === 'mimica';
  const otros = gente.filter(j => j.id !== yo), palabra = TARJETAS[cartas[lista.length]];
  const adivinadas = lista.filter(Boolean).length;

  const mandar = async (l: string[]) => { setFallo(false); setFallo(!(await enviar(l.join(',')))); };
  const poner = (a: Avance) => { guardar(clave, a); setAvance(a); };
  const papel = useRef<HTMLDivElement>(null), van = useRef<HTMLSpanElement>(null);
  const [lleva] = useState(() => (ahora() - desdeDe(r)) / 1000);
  useLayoutEffect(() => { if (adivinadas) brinca(van.current); }, [adivinadas]);
  const anotar = (quien: string) => {
    // La que atinaron se va por la derecha con fiesta; la que pasaron, por la izquierda.
    if (quien) estalla(papel.current, ['#36cc80', '#fff', '#ffc42e'], 16);
    despide(papel.current, quien ? POR_LA_DERECHA : POR_LA_IZQUIERDA, 280);
    const l = [...lista, quien], fin = acabo || l.length >= cartas.length;
    poner({ lista: l, cerrado: fin });
    if (fin) void mandar(l);
  };
  // Si se recargó justo al cerrar, se manda otra vez.
  useEffect(() => { if (cerrado) void mandar(lista); }, []);
  const antes = useRef(quedan);
  useEffect(() => {
    if (quedan === antes.current) return;
    antes.current = quedan;
    if (quedan === 0) { suena('vencida'); tiembla([200, 80, 200]); sacude(papel.current, 10); } else if (quedan <= 10) suena('tic', { db: quedan <= 3 ? 2 : -2 });
  }, [quedan]);

  if (cerrado || !palabra) return <section className={`ronda mi-turno f-${r.juego}`}><div className="crece" /><h1 className="titulo centrado" role="status">{R.contando}</h1>{fallo && <Falla>{T.sinConexion}</Falla>}<div className="crece" />{fallo && <button type="button" className="boton amarillo" disabled={ocupado} onClick={() => mandar(lista)}>{R.otraVezEnviar}</button>}</section>;
  return (
    <section className={`ronda mi-turno f-${r.juego}`} aria-label={T.juego}>
      <div className="mecha" aria-hidden="true"><i style={{ animationDuration: `${MINUTO}s`, animationDelay: `${-lleva}s` }} /></div>
      <div className="mi-turno-arriba">
        <span className="cuenta" role="timer" aria-label={R.segundos(quedan)} data-poco={quedan <= 10 || undefined}><span key={quedan <= 10 ? quedan : 'va'} className={quedan <= 10 ? 'pulso' : undefined}>{quedan}</span></span>
        <span ref={van} className="mi-turno-van" aria-live="polite">{R.llevas(adivinadas)}</span>
        <button type="button" className="chico" style={lista.length ? undefined : { visibility: 'hidden' }} onClick={() => poner({ lista: lista.slice(0, -1), cerrado: false })}>{R.deshacer}</button>
      </div>
      <div key={lista.length} ref={papel} className="tarjeta palabra" data-acabo={acabo || undefined}><div className="tarjeta-marco">
        <div className="tarjeta-arriba"><span>{actua ? palabra.grupo : R.sinDecir}</span><IconoModo tipo={r.juego} /></div>
        <p className="palabra-grande" data-larga={palabra.nombre.length > 16 || undefined}>{palabra.nombre}</p>
        {palabra.opciones && <ul className="prohibidas">{palabra.opciones.map(p => <li key={p}>{p}</li>)}</ul>}
      </div></div>
      <div className="ronda-titulo" aria-live="polite">{acabo ? <><h1>{R.seAcabo}</h1><p className="suave">{R.laUltima(palabra.nombre)}</p></> : r.equipos ? <p className="suave">{F.soloTuEquipo}</p> : otros.length > 1 && <p className="suave">{R.quienAtino}</p>}</div>
      <div className="crece" />
      {r.equipos || otros.length === 1
        ? <button type="button" data-suena="puntos" className="boton verde" onClick={() => anotar(r.equipos ? 'si' : otros[0].id)}>{acabo ? R.laUltimaSi : r.equipos ? F.atinaron : R.leAtino}</button>
        : <div className="personas" data-muchas={otros.length > 4 || undefined}>{otros.map(j => <Persona key={j.id} j={j} yo={yo} todos={todos} suenaA="puntos" alTocar={() => anotar(j.id)} />)}</div>}
      <button type="button" data-suena="paso" className="enlace" onClick={() => anotar('')}>{acabo ? R.laUltimaNo : R.pasar}</button>
    </section>
  );
}

/** El celular que va de mano en mano: hace tic, tac cada vez más rápido hasta que explota. */
export function Bomba({ ronda: r, yo, gente, todos, ahora, ocupado, enviar }: Props) {
  useDespierto();
  const empezo = desdeDe(r), dura = (r.dato ?? 30) * 1000;
  const exploto = useCuenta(empezo + dura, ahora) === 0;
  const [yaEstaba] = useState(exploto);
  const [late, setLate] = useState({ n: 0, va: 0 });
  const bomba = useRef<HTMLDivElement>(null), todo = useRef<HTMLElement>(null);
  /** La punta de la mecha, donde salen las chispas. */
  const punta = () => { const c = bomba.current?.querySelector('svg')?.getBoundingClientRect(); return c && { x: c.left + c.width * 0.91, y: c.top + c.height * 0.26 }; };
  useLee(exploto || r.carta === null ? '' : TARJETAS[r.carta].nombre);
  // Un ratito sin botones después del pum: quien la trae puede estar tocando la pantalla.
  const [listo, setListo] = useState(yaEstaba);

  useEffect(() => {
    if (exploto) return;
    let t: ReturnType<typeof setTimeout>;
    const tic = () => {
      const va = Math.min(1, Math.max(0, (ahora() - empezo) / dura));
      suena('tic', { db: 5 * va }); setLate(l => ({ n: l.n + 1, va })); chispas(punta(), 3 + Math.round(9 * va));
      if (va > 0.7) sacude(bomba.current, 10 * va, 160);
      t = setTimeout(tic, 900 - 740 * va ** 1.4);
    };
    tic();
    const mecha = setInterval(() => chispas(punta(), 2), 130);
    return () => { clearTimeout(t); clearInterval(mecha); };
  }, [exploto, empezo, dura, ahora]);
  useEffect(() => {
    if (!exploto || yaEstaba) return;
    suena('bum'); tiembla([400, 60, 250]);
    bum(todo.current?.querySelector('.pum')); sacude(todo.current, 18, 620);
    const t = setTimeout(() => setListo(true), 1300);
    return () => clearTimeout(t);
  }, [exploto, yaEstaba]);

  return (
    <section ref={todo} className="ronda mi-turno f-bomba" aria-label={T.juego}>
      <div className="tarjeta" data-chica={exploto || undefined}><div className="tarjeta-marco"><p className="tarjeta-texto">{r.carta === null ? '' : TARJETAS[r.carta].nombre}</p></div></div>
      {exploto ? <>
        <div key="pum" className={yaEstaba ? 'pum' : 'pum estalla'} aria-hidden="true"><span>{R.bum}</span></div>
        <div className="ronda-titulo" role="status"><h1>{R.aQuienExploto}</h1></div>
        <div className="crece" />
        <div className="personas" data-muchas={gente.length > 6 || undefined} data-espera={!listo || undefined}>{gente.map(j => <Persona key={j.id} j={j} yo={yo} todos={todos} apagado={!listo || ocupado} alTocar={() => void enviar(j.id)} />)}</div>
      </> : <>
        <div ref={bomba} className="bomba-viva" style={{ '--va': late.va } as CSSProperties}><div className="bomba-crece"><div key={late.n} className="late"><IconoModo tipo="bomba" /></div></div></div>
        <div className="ronda-titulo"><h1>{R.diYPasa}</h1><p className="suave">{R.sinRepetir}</p></div>
      </>}
    </section>
  );
}
