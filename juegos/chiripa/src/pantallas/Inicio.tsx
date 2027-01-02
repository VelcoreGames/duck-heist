import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { LEMA, NOMBRE } from '../casa';
import { invita, useCuenta } from '../cuenta';
import { quieto, recordarIcono } from '../efectos';
import { favoritos, gustos } from '../gustos';
import { TODOS, cuantosLogros, ganados, revisaLogros } from '../logros';
import { partidaDe } from '../marcas';
import { Cara } from '../piezas/Cara';
import { Icono } from '../piezas/Icono';
import { Instalar } from '../piezas/Instalar';
import { Marca, Nombre } from '../piezas/Marca';
import { Renglones } from '../piezas/Renglon';
import { Sonidos } from '../piezas/Sonidos';
import { TuColor } from '../piezas/TuColor';
import { IconoJuego } from '../piezas/IconoJuego';
import { Version } from '../piezas/Version';
import { NIVELES, claveDia, misRetos, rachaRetos, retosDe, van } from '../reto';
import { GRUPOS, JUEGOS, dichoOp, grupoDe, juegoDe } from '../textos';
import { L, M, R, T } from '../textosApp';
import { lugar } from '../lugar';
import { azar } from '../tipos';

/** Cuántos mosaicos ocupa el título de un grupo para que el piso quede completo, con `col` mosaicos por renglón. */
const ocupa = (n: number, col: number) => col - (n % col);
/** El piso va en damero: un mosaico fuerte y uno claro. Como el título corre a los demás, se cuenta desde él. */
const tono = (k: number, n: number, col: number) => { const c = k + ocupa(n, col); return (Math.floor(c / col) + (c % col)) % 2; };

/** Sin acentos y en minúsculas, para que se encuentre como sea que se escriba. */
const plano = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const BUSCABLE = JUEGOS.map(j => ({ j, t: plano(j.t), todo: plano(`${j.t} ${j.sub} ${GRUPOS.find(g => g.l.includes(j.id))?.t ?? ''}`) }));
/** Primero los que empiezan así, luego los que lo traen en algún lado. */
const encuentra = (q: string) => { const p = plano(q.trim()); return BUSCABLE.filter(x => x.todo.includes(p)).sort((a, b) => Number(b.t.startsWith(p)) - Number(a.t.startsWith(p)) || Number(b.t.includes(p)) - Number(a.t.includes(p))).map(x => x.j); };

let entro = false;
/** El menú: un piso de mosaicos, uno por juego. */
export function Inicio({ escoge, ve }: { escoge: (id: string) => void; ve: (v: 'perfil' | 'reto' | 'logros' | 'personaliza') => void }) {
  const secciones = useRef<HTMLDivElement>(null), cuenta = useCuenta();
  const [siguen] = useState(() => JUEGOS.flatMap(j => { const g = partidaDe(j.id); return g ? [{ j, g }] : []; }));
  const [entra] = useState(() => !entro); // los mosaicos llegan en ola solo al abrir la app
  useEffect(() => { entro = true; void invita(); }, []);
  // Lo que ya se había ganado antes de que hubiera logros se anota aquí, sin aviso.
  const [{ hechos, gane }] = useState(() => { revisaLogros(); return { hechos: cuantosLogros(), gane: ganados() }; }), [fav] = useState(() => favoritos().flatMap(id => juegoDe(id) ?? []));
  const [reto] = useState(() => { const dia = claveDia(), r = misRetos(); return { l: retosDe(dia), v: r[dia] ?? [], racha: rachaRetos(r, dia) }; });
  const [busca, setBusca] = useState<string | null>(null), hallados = useMemo(() => (busca?.trim() ? encuentra(busca) : null), [busca]), barra = useRef<HTMLElement>(null);
  useEffect(() => { const al = (e: KeyboardEvent) => { if (e.key === '/' && !(e.target as Element).closest('input,dialog')) { e.preventDefault(); setBusca(b => b ?? ''); } }; window.addEventListener('keydown', al); return () => window.removeEventListener('keydown', al); }, []);
  // Al buscar, lo que sale queda justo debajo de la barra, aunque el teclado tape media pantalla.
  useEffect(() => { if (busca !== null) { const n = barra.current; if (n && n.getBoundingClientRect().top > 0) scrollTo({ top: scrollY + n.getBoundingClientRect().top }); } }, [busca]);
  // Al bajar por el piso, la barra marca en qué grupo vas. Si tocaste uno, se queda ese hasta que te muevas tú: los últimos no siempre alcanzan a llegar arriba.
  const [aqui, setAqui] = useState(-1), toco = useRef(0);
  useEffect(() => {
    const mira = () => {
      if (performance.now() < toco.current) { toco.current = performance.now() + 200; return; }
      const l = [...secciones.current!.children].map(n => n.getBoundingClientRect().top), abajo = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
      setAqui(abajo && l[0] < 90 ? l.length - 1 : l.filter(t => t < 130).length - 1);
    };
    const suelta = () => { toco.current = 0; }, TUYO = ['wheel', 'touchmove', 'keydown', 'pointerdown'];
    window.addEventListener('scroll', mira, { passive: true }); for (const e of TUYO) window.addEventListener(e, suelta, { passive: true });
    return () => { window.removeEventListener('scroll', mira); for (const e of TUYO) window.removeEventListener(e, suelta); };
  }, []);
  useEffect(() => { const n = barra.current, b = n?.querySelector<HTMLElement>('[aria-current]'); if (n && b) n.scrollTo({ left: b.offsetLeft - (n.clientWidth - b.offsetWidth) / 2, behavior: quieto() ? 'auto' : 'smooth' }); }, [aqui]);
  const abre = (id: string, n: Element | null) => { recordarIcono(n?.querySelector('svg') ?? null); escoge(id); };
  const irA = (i: number) => { toco.current = performance.now() + 400; setAqui(i); secciones.current?.children[i]?.scrollIntoView({ behavior: quieto() ? 'auto' : 'smooth', block: 'start' }); };
  const suerte = () => { const id = JUEGOS[azar(JUEGOS.length)].id; abre(id, secciones.current?.querySelector(`[data-id="${id}"]`) ?? null); };
  return (
    <main className="pantalla clara inicio">
      <header className="inicio-arriba">
        <Marca />
        <div><Nombre de={NOMBRE} /><p>{LEMA}</p></div>
        <button type="button" className="mi-ficha" data-dentro={cuenta.quien ? '' : undefined} aria-label={cuenta.quien ? T.abrePerfil(cuenta.nombre) : T.entrar} onClick={() => ve('perfil')}>{cuenta.quien ? <Cara nombre={cuenta.nombre} /> : gustos().cara ? <Cara nombre="" /> : <Icono de="gente" tam={20} />}<span>{cuenta.quien ? cuenta.nombre : T.entrar}</span></button>
      </header>
      <section className="reto-menu" aria-label={R.titulo}>
        <button type="button" className="reto-t" onClick={() => ve('reto')}><b>{R.titulo}</b><small>{van(reto.v).hechos ? R.van(van(reto.v).hechos) : R.corto}</small>{reto.racha > 0 && <em aria-label={R.racha(reto.racha)}><Icono de="llama" tam={20} />{reto.racha}</em>}</button>
        <div>{reto.l.map(r => <button key={r.n} type="button" className={`g-${grupoDe(r.id)}`} data-ya={(reto.v[r.n] ?? 0) > 0 || undefined} onClick={() => ve('reto')}><IconoJuego de={r.id} /><span><small>{NIVELES[r.n]}</small><b>{juegoDe(r.id)!.t}</b></span></button>)}</div>
      </section>
      <div className="atajos">
        <button type="button" onClick={() => ve('logros')}><i><Icono de="copa" /></i><span><b>{L.titulo}</b><small>{hechos} de {TODOS.length}</small></span></button>
        <button type="button" onClick={() => ve('personaliza')}><i><Icono de="pincel" /></i><span><b>{L.personaliza}</b><small>{M.aTuGusto}</small></span></button>
        <button type="button" className="suerte" onClick={suerte}><i><Icono de="revolver" /></i><span><b>{T.alAzar}</b><small>{T.alAzarSub}</small></span></button>
      </div>
      {siguen.length > 0 && <section className="siguen" aria-label={T.siguen}><h2>{T.siguen}</h2><div>{siguen.map(({ j, g }) => (
        <button key={j.id} type="button" className={`sigue g-${grupoDe(j.id)}`} onClick={e => abre(j.id, e.currentTarget)}><IconoJuego de={j.id} /><span><b>{j.t}</b><small>{dichoOp(j, g.op) || T.hace}</small></span></button>
      ))}</div></section>}
      {fav.length > 0 && <section className="siguen" aria-label={M.favoritos}><h2>{M.favoritos}</h2><div>{fav.map(j => <button key={j.id} type="button" className={`sigue g-${grupoDe(j.id)}`} onClick={e => abre(j.id, e.currentTarget)}><IconoJuego de={j.id} /><span><b>{j.t}</b></span></button>)}</div></section>}
      {busca !== null ? <nav ref={barra} className="grupos buscando" role="search"><Icono de="lupa" /><input autoFocus type="search" enterKeyHint="search" autoComplete="off" autoCorrect="off" spellCheck={false} placeholder={M.busca} aria-label={M.busca} value={busca} onChange={e => setBusca(e.target.value)} onKeyDown={e => { if (e.key === 'Escape') setBusca(null); if (e.key === 'Enter' && hallados?.length) abre(hallados[0].id, document.querySelector(`.hallados [data-id="${hallados[0].id}"]`)); }} /><button type="button" className="cierra" aria-label={M.cierra} onClick={() => setBusca(null)}><Icono de="cerrar" tam={18} /></button></nav>
      : <nav ref={barra} className="grupos" aria-label={T.grupos}><button type="button" className="lupa" aria-label={M.busca} title={lugar === 'pc' ? M.tecla : undefined} onClick={() => setBusca('')}><Icono de="lupa" tam={20} /></button>{GRUPOS.map((g, i) => <button key={g.g} type="button" className={`g-${g.g}`} aria-current={aqui === i || undefined} onClick={() => irA(i)}>{g.corto}</button>)}</nav>}
      {hallados && <div className="hallados" aria-live="polite">{hallados.length ? hallados.map(j => <button key={j.id} type="button" className={`sigue g-${grupoDe(j.id)}`} data-id={j.id} onClick={e => abre(j.id, e.currentTarget)}><IconoJuego de={j.id} /><span><b>{j.t}</b><small>{j.sub}</small></span></button>) : <p>{M.nada(busca!.trim())}</p>}</div>}
      <div ref={secciones} className="piso" hidden={!!hallados} data-entra={entra || undefined}>{GRUPOS.map((g, n) => (
        <section key={g.g} className={`losas g-${g.g}`} aria-label={g.t} style={{ '--s3': ocupa(g.l.length, 3), '--s6': ocupa(g.l.length, 6), '--s7': ocupa(g.l.length, 7) } as CSSProperties}>
          <h2 data-s3={ocupa(g.l.length, 3)} data-s6={ocupa(g.l.length, 6)} data-s7={ocupa(g.l.length, 7)}>{g.corto}<small>{M.cuantos(g.l.length)}</small></h2>
          {g.l.map((id, k) => { const j = juegoDe(id)!; return (
            <button key={id} type="button" className="losa" data-id={id} style={{ '--k': Math.min(18, n * 5 + k) } as CSSProperties} data-t3={tono(k, g.l.length, 3)} data-t6={tono(k, g.l.length, 6)} data-t7={tono(k, g.l.length, 7)} data-sigue={siguen.some(x => x.j.id === id) || undefined} data-gane={gane.has(id) || undefined} aria-label={gane.has(id) ? `${j.t}, ya ganado` : undefined} title={j.sub} onClick={e => abre(id, e.currentTarget)}>
              <IconoJuego de={id} /><b>{j.t}</b>
            </button>
          ); })}
        </section>
      ))}</div>
      {gane.size > 0 && !hallados && <p className="prendidos"><i aria-hidden="true" />{L.prendidos(gane.size, JUEGOS.length)}</p>}
      <footer className="inicio-abajo"><Renglones><Instalar /><Sonidos /><TuColor /></Renglones><Version /></footer>
    </main>
  );
}
