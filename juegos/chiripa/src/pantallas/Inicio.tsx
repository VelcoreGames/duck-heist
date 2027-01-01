import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { LEMA, NOMBRE } from '../casa';
import { invita, useCuenta } from '../cuenta';
import { DIBUJO } from '../dibujos/juegos';
import { quieto, recordarIcono } from '../efectos';
import { partidaDe } from '../marcas';
import { Icono } from '../piezas/Icono';
import { Instalar } from '../piezas/Instalar';
import { Marca, Nombre } from '../piezas/Marca';
import { Renglones } from '../piezas/Renglon';
import { Sonidos } from '../piezas/Sonidos';
import { Trazos } from '../piezas/Trazos';
import { Version } from '../piezas/Version';
import { GRUPOS, JUEGOS, dichoOp, grupoDe, juegoDe } from '../textos';
import { T } from '../textosApp';
import { azar } from '../tipos';

/** Cuántos mosaicos ocupa el título de un grupo para que el piso quede completo, con `col` mosaicos por renglón. */
const ocupa = (n: number, col: number) => col - (n % col);
/** El piso va en damero: un mosaico fuerte y uno claro. Como el título corre a los demás, se cuenta desde él. */
const tono = (k: number, n: number, col: number) => { const c = k + ocupa(n, col); return (Math.floor(c / col) + (c % col)) % 2; };

let entro = false;
/** El menú: un piso de mosaicos, uno por juego. */
export function Inicio({ escoge, alPerfil }: { escoge: (id: string) => void; alPerfil: () => void }) {
  const secciones = useRef<HTMLDivElement>(null), cuenta = useCuenta();
  const [siguen] = useState(() => JUEGOS.flatMap(j => { const g = partidaDe(j.id); return g ? [{ j, g }] : []; }));
  const [entra] = useState(() => !entro); // los mosaicos llegan en ola solo al abrir la app
  useEffect(() => { entro = true; void invita(); }, []);
  const abre = (id: string, n: Element | null) => { recordarIcono(n?.querySelector('svg') ?? null); escoge(id); };
  const irA = (i: number) => secciones.current?.children[i]?.scrollIntoView({ behavior: quieto() ? 'auto' : 'smooth', block: 'start' });
  const suerte = () => { const id = JUEGOS[azar(JUEGOS.length)].id; abre(id, secciones.current?.querySelector(`[data-id="${id}"]`) ?? null); };
  return (
    <main className="pantalla clara inicio">
      <header className="inicio-arriba">
        <Marca />
        <div><Nombre de={NOMBRE} /><p>{LEMA}</p></div>
        <button type="button" className="mi-ficha" data-dentro={cuenta.quien ? '' : undefined} aria-label={cuenta.quien ? T.abrePerfil(cuenta.nombre) : T.entrar} onClick={alPerfil}>{cuenta.quien ? <i aria-hidden="true">{cuenta.nombre.slice(0, 1).toUpperCase()}</i> : <Icono de="gente" tam={20} />}<span>{cuenta.quien ? cuenta.nombre : T.entrar}</span></button>
      </header>
      {siguen.length > 0 && <section className="siguen" aria-label={T.siguen}><h2>{T.siguen}</h2><div>{siguen.map(({ j, g }) => (
        <button key={j.id} type="button" className={`sigue g-${grupoDe(j.id)}`} onClick={e => abre(j.id, e.currentTarget)}><Trazos d={DIBUJO[j.id]} /><span><b>{j.t}</b><small>{dichoOp(j, g.op) || T.hace}</small></span></button>
      ))}</div></section>}
      <nav className="grupos" aria-label={T.grupos}>{GRUPOS.map((g, i) => <button key={g.g} type="button" className={`g-${g.g}`} onClick={() => irA(i)}>{g.corto}</button>)}<button type="button" className="suerte" onClick={suerte}><Icono de="revolver" tam={18} />{T.alAzar}</button></nav>
      <div ref={secciones} className="piso" data-entra={entra || undefined}>{GRUPOS.map((g, n) => (
        <section key={g.g} className={`losas g-${g.g}`} aria-label={g.t} style={{ '--s3': ocupa(g.l.length, 3), '--s6': ocupa(g.l.length, 6) } as CSSProperties}>
          <h2 data-s3={ocupa(g.l.length, 3)}>{g.corto}</h2>
          {g.l.map((id, k) => { const j = juegoDe(id)!; return (
            <button key={id} type="button" className="losa" data-id={id} style={{ '--k': Math.min(18, n * 5 + k) } as CSSProperties} data-t3={tono(k, g.l.length, 3)} data-t6={tono(k, g.l.length, 6)} data-sigue={siguen.some(x => x.j.id === id) || undefined} title={j.sub} onClick={e => abre(id, e.currentTarget)}>
              <Trazos d={DIBUJO[id]} /><b>{j.t}</b>
            </button>
          ); })}
        </section>
      ))}</div>
      <footer className="inicio-abajo"><Renglones><Instalar /><Sonidos /></Renglones><Version /></footer>
    </main>
  );
}
