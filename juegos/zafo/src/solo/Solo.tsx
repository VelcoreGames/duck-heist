import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { quieto, recordarIcono } from '../efectos';
import { DIBUJO_SOLO } from '../dibujos/solo';
import { Trazos } from '../piezas/Carta';
import { Icono } from '../piezas/Icono';
import { Atras } from '../piezas/Renglon';
import { Como, Datos, Marco } from './Marco';
import { claveDe, guardaOpciones, guardaPartida, marcaDe, opcionesDe, partidaDe, type Guardada } from './marcas';
import { traeMarcas } from './nubeSolo';
import { GRUPOS_SOLO, JUEGOS_SOLO, S, dichoOp, juegoSolo, menosEsMejor, opDe, opLimpia, type IdSolo } from './textosSolo';
import type { Op } from './tipos';

/** Jugar solo: la lista de juegos, la portada de cada uno y la partida. */
export default function Solo({ juego, escoge, alVolver }: { juego: string | null; escoge: (id: string | null, reemplaza?: boolean) => void; alVolver: () => void }) {
  const j = juegoSolo(juego), [va, setVa] = useState<{ id: IdSolo; op: Op; g: Guardada | null } | null>(null);
  const [, otra] = useState(0);
  useEffect(() => { void traeMarcas().then(hubo => { if (hubo) otra(n => n + 1); }); }, []);
  useEffect(() => { window.scrollTo(0, 0); }, [juego, va]);
  useEffect(() => { if (va && va.id !== juego) setVa(null); }, [juego]);
  if (!j) return <Lista escoge={escoge} alVolver={alVolver} />;
  if (va && va.id === j.id) return <Marco key={j.id} j={j} op={va.op} inicial={va.g?.e ?? null} seg={va.g?.seg ?? 0} alSalir={() => setVa(null)} alMenu={() => { setVa(null); escoge(null, true); }} />;
  return <Portada key={j.id} id={j.id} empieza={(op, g) => setVa({ id: j.id, op, g })} alVolver={() => escoge(null, true)} />;
}

function Lista({ escoge, alVolver }: { escoge: (id: string) => void; alVolver: () => void }) {
  const secciones = useRef<HTMLDivElement>(null);
  const [siguen] = useState(() => JUEGOS_SOLO.flatMap(j => { const g = partidaDe(j.id); return g ? [{ j, g }] : []; }));
  let van = 0;
  const irA = (i: number) => secciones.current?.children[i]?.scrollIntoView({ behavior: quieto() ? 'auto' : 'smooth', block: 'start' });
  return (
    <main className="pantalla">
      <div className="columna crece cascada">
        <header className="barra-arriba"><Atras nombre={S.volver} alTocar={alVolver} /><h1 className="titulo">{S.titulo}</h1></header>
        <p className="suave">{S.lema}</p>
        {siguen.length > 0 && <section aria-label={S.siguen}><h2 className="subtitulo">{S.siguen}</h2><div className="siguen">{siguen.map(({ j, g }) => (
          <button key={j.id} type="button" className={`sigue f-${j.color}`} onClick={e => { recordarIcono(e.currentTarget.querySelector('svg')); escoge(j.id); }}><Trazos d={DIBUJO_SOLO[j.id]} /><span><b>{j.t}</b><small>{dichoOp(j, g.op) || S.hace}</small></span></button>
        ))}</div></section>}
        <nav className="grupos" aria-label={S.grupos}>{GRUPOS_SOLO.map((g, i) => <button key={g.t} type="button" className="chico" onClick={() => irA(i)}>{g.corto}</button>)}</nav>
        <div ref={secciones} className="columna">{GRUPOS_SOLO.map(g => (
          <section key={g.t} className="columna-corta grupo" aria-label={g.t}>
            <h2 className="subtitulo">{g.t}</h2>
            <div className="modos">{g.l.map(id => { const j = juegoSolo(id)!; return (
              <button key={id} type="button" className={`modo-juego f-${j.color}`} data-id={id} style={{ '--i': Math.min(van++, 9) } as CSSProperties} onClick={e => { recordarIcono(e.currentTarget.querySelector('svg')); escoge(id); }}>
                <span className="modo-juego-texto"><b>{j.t}</b><small>{j.sub}</small></span>
                <Trazos d={DIBUJO_SOLO[id]} />
              </button>
            ); })}</div>
          </section>
        ))}</div>
      </div>
    </main>
  );
}

/** Antes de empezar: qué nivel, contra quién, y cómo te ha ido. */
function Portada({ id, empieza, alVolver }: { id: IdSolo; empieza: (op: Op, g: Guardada | null) => void; alVolver: () => void }) {
  const j = juegoSolo(id)!, [g, setG] = useState(() => partidaDe(id)), [op, setOp] = useState(() => opDe(j, opcionesDe(id))), [como, setComo] = useState(false);
  const limpia = opLimpia(j, op), marca = marcaDe(claveDe(id, limpia), menosEsMejor(j.mide));
  const jugar = () => { guardaOpciones(id, op); setG(null); guardaPartida(id, null); empieza(limpia, null); };
  return (
    <main className={`pantalla solo-portada f-${j.color}`}>
      <div className="columna crece cascada">
        <header className="barra-arriba"><Atras nombre={S.volver} alTocar={alVolver} /><h1 className="titulo">{j.t}</h1></header>
        <div className="solo-cartel"><Trazos d={DIBUJO_SOLO[id]} /><p>{j.sub}</p></div>
        {g && <div className="panel"><div><strong className="panel-titulo">{S.siguen}</strong>{dichoOp(j, g.op) && <p className="suave">{dichoOp(j, g.op)}</p>}</div><button type="button" className="boton verde" onClick={() => empieza(g.op, g)}>{S.seguir}</button></div>}
        {j.ops.filter(o => !o.si || o.si(op)).map(o => (
          <fieldset key={o.k}><legend>{o.t}</legend><div className="opciones" data-muchas={o.l.length > 4 || undefined}>{o.l.map(([v, t]) => <button key={v} type="button" className="opcion" data-suena="toque" aria-pressed={op[o.k] === v} onClick={() => setOp({ ...op, [o.k]: v })}>{t}</button>)}</div></fieldset>
        ))}
        {op.con !== 'dos' && marca.j > 0 && <section aria-label={S.marcas}><h2 className="subtitulo">{S.marcas}</h2><Datos j={j} m={marca} /></section>}
        <button type="button" className="enlace con-icono" onClick={() => setComo(true)}><Icono de="libro" />{S.como}</button>
      </div>
      <div className="pie"><button type="button" className={`boton ${g ? 'blanco' : 'amarillo'}`} data-listo={!g || undefined} onClick={jugar}>{g ? S.nueva : S.jugar}</button></div>
      {como && <Como j={j} alCerrar={() => setComo(false)} />}
    </main>
  );
}
