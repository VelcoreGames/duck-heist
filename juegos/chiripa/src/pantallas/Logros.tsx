import { useState, type CSSProperties } from 'react';
import { ESTILOS, cambiaGustos, gustos, type Que } from '../gustos';
import { TODOS, cuantosLogros, cuenta, misLogros, revisaLogros } from '../logros';
import { Icono } from '../piezas/Icono';
import { Dorso } from '../piezas/Naipe';
import { Atras } from '../piezas/Renglon';
import { suena } from '../sonidos';
import { L, T } from '../textosApp';

/** Todas las metas: primero las que ya salieron y luego las que van más cerca. */
export function PantallaLogros({ alVolver, alPersonalizar }: { alVolver: () => void; alPersonalizar: () => void }) {
  const [{ l, n }] = useState(() => { revisaLogros(); const c = cuenta(), ya = misLogros(); return { n: cuantosLogros(), l: TODOS.map(x => ({ x, ya: ya[x.k] ?? 0, va: Math.min(x.meta, x.va(c)) })).sort((a, b) => b.ya - a.ya || b.va / b.x.meta - a.va / a.x.meta) }; });
  return (
    <main className="pantalla clara perfil logros">
      <header className="barra-arriba"><Atras nombre={T.volver} alTocar={alVolver} /><h1 className="titulo">{L.titulo}</h1></header>
      <div className="logros-van"><p><b>{n}</b> {L.de(TODOS.length)}</p><span role="img" aria-label={`${n} ${L.de(TODOS.length)}`}>{TODOS.map((x, i) => <i key={x.k} data-ya={i < n || undefined} />)}</span><button type="button" className="boton blanco con-icono" onClick={alPersonalizar}><Icono de="pincel" />{L.personaliza}</button></div>
      <ul className="logros-l">{l.map(({ x, ya, va }) => <li key={x.k} data-ya={ya > 0 || undefined}><span><Icono de={x.icono} tam={26} /></span><p><b>{x.t}</b><small>{x.sub}</small>{!ya && x.meta > 1 && <i className="barrita" style={{ '--va': va / x.meta } as CSSProperties}><em>{va} de {x.meta}</em></i>}</p>{ya > 0 && <Icono de="listo" tam={24} />}</li>)}</ul>
    </main>
  );
}

const Muestra = ({ q, v }: { q: Que; v: string }) => (q === 'dorso' ? <span className="muestra m-dorso" data-dorso={v || undefined}><Dorso /></span>
  : q === 'fichas' ? <span className="muestra m-fichas solo" data-fichas={v || 'amarillo'}><i className="disco" data-d="0" /></span>
    : <span className="muestra m-tablero" data-tablero={v || undefined}><i className="ajedrez"><i className="cuadricula" /></i></span>);
/** Dorso, fichas y tablero. Lo cerrado dice con cuántos logros se abre. */
export function Personaliza({ alVolver, alLogros }: { alVolver: () => void; alLogros: () => void }) {
  const [g, setG] = useState(gustos), [n] = useState(() => { revisaLogros(); return cuantosLogros(); });
  const pon = (q: Que, v: string) => { cambiaGustos({ [q]: v || undefined }); setG(gustos()); suena(q === 'dorso' ? 'voltea' : 'ficha'); };
  return (
    <main className="pantalla clara perfil personaliza">
      <header className="barra-arriba"><Atras nombre={T.volver} alTocar={alVolver} /><h1 className="titulo">{L.personaliza}</h1></header>
      <p>{L.comoAbre(n)} <button type="button" className="enlace" onClick={alLogros}>{L.ve}</button></p>
      {(Object.keys(ESTILOS) as Que[]).map(q => <fieldset key={q} className="estilos"><legend><b>{ESTILOS[q].t}</b><small>{ESTILOS[q].sub}</small></legend><div>{ESTILOS[q].l.map(([v, t, pide]) => { const cerrado = n < pide; return (
        <button key={v} type="button" data-suena="" disabled={cerrado} aria-pressed={(g[q] ?? '') === v} onClick={() => pon(q, v)}><Muestra q={q} v={v} /><b>{t}</b>{cerrado && <small><Icono de="candado" tam={14} />{L.con(pide)}</small>}</button>); })}</div></fieldset>)}
    </main>
  );
}
