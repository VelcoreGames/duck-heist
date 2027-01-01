import { useRef, useState, type CSSProperties } from 'react';
import { codigoDe } from '../nube';
import type { Estado, Tipo } from '../tipos';
import { GRUPOS, R, T, esCaliente, esDeGrandes, maximoDe, mensajeError, minimoDe, modoDe } from '../textos';
import type { Conexion } from '../useSala';
import { quieto, recordarIcono } from '../efectos';
import { F } from '../textosFamilia';
import { G } from '../textosGente';
import { plano } from '../utiles';
import { IconoModo } from './Trazos';
import { Hoja } from './Hoja';
import { Falla } from './Falla';
import { Icono } from './Icono';
import { Conocidos, Sugerir } from './Sugerir';

/** Los modos de juego en cuadros de color, de dos en dos y por grupos. `noSePuede` explica por qué uno está apagado. */
export function ListaModos({ soloJuntos = false, escoger, noSePuede: no = () => '', orden, sala, solo = false, familiar = false }: {
  soloJuntos?: boolean; escoger: (t: Tipo) => void; noSePuede?: (t: Tipo) => string;
  /** Para armar la lista de la noche: los que ya van, en orden. Ahí no salen los calientes. */
  orden?: Tipo[];
  /** Cuántos están y si es de pareja, cuando ya se sabe. */
  sala?: { son: number; pareja: boolean };
  /** Nada más la lista y el buscador, sin proponer nada. */
  solo?: boolean;
  /** En modo familiar los de grandes ni se enseñan. */
  familiar?: boolean;
}) {
  let van = 0;
  const noSePuede = (t: Tipo) => (familiar && esDeGrandes(t) ? F.noVa : no(t));
  const [busca, setBusca] = useState(''), q = plano(busca), campo = useRef<HTMLInputElement>(null);
  const todos = GRUPOS.map(g => ({ ...g, ...(familiar && g.familia), modos: g.modos.map(modoDe).filter(m => (m.juntos || !soloJuntos) && !(orden && esCaliente(m.id)) && !(familiar && esDeGrandes(m.id))) })).filter(g => g.modos.length), secciones = useRef<HTMLDivElement>(null);
  // Primero los que empiezan con lo que escribió; luego los que lo traen en el nombre, en lo que dicen o en su grupo.
  const va = (m: ReturnType<typeof modoDe>, g: string) => { const t = plano(m.t); return t.startsWith(q) || t.startsWith(`¿${q}`) || t.startsWith(`¡${q}`) ? 0 : t.includes(q) ? 1 : plano(`${m.sub} ${g}`).includes(q) ? 2 : 9; };
  const hallados = q ? todos.flatMap(g => g.modos.map(m => ({ m, va: va(m, g.t) }))).filter(x => x.va < 9).sort((a, b) => a.va - b.va).map(x => x.m) : [];
  const grupos = q ? (hallados.length ? [{ t: G.hallados(hallados.length), corto: '', modos: hallados }] : []) : todos;
  // Con tantos juegos, estos botones brincan directo a cada grupo.
  const irA = (i: number) => secciones.current?.children[i]?.scrollIntoView({ behavior: quieto() ? 'auto' : 'smooth', block: 'start' });
  return <>
    <label className="buscador"><Icono de="lupa" /><input ref={campo} type="search" value={busca} placeholder={G.buscar} aria-label={G.buscar} autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="search" onChange={e => setBusca(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } }} />{busca && <button type="button" className="equis" aria-label={G.limpiar} onClick={() => { setBusca(''); campo.current?.focus(); }}><Icono de="cerrar" tam={18} /></button>}</label>
    {q && !hallados.length && <p className="suave centrado" role="status">{G.nadaAsi(busca.trim())}</p>}
    {!orden && !solo && !q && <><Sugerir key={String(familiar)} son={sala?.son} pareja={sala?.pareja} escoger={escoger} noSePuede={noSePuede} /><Conocidos escoger={escoger} noSePuede={noSePuede} /></>}
    {!q && grupos.length > 3 && <nav className="grupos" aria-label={R.grupos}>{grupos.map((g, i) => <button key={g.t} type="button" className="chico" onClick={() => irA(i)}>{g.corto}</button>)}</nav>}
    <div ref={secciones} className="columna">{grupos.map(g => (
    <section key={g.t} className="columna-corta grupo" aria-label={g.t}>
    <h2 className="subtitulo">{g.t}</h2>
    <div className="modos">{g.modos.map(m => {
      const no = noSePuede(m.id), lugar = orden ? orden.indexOf(m.id) + 1 : 0;
      return (
        <button key={m.id} type="button" className={`modo-juego f-${m.color}`} aria-pressed={orden ? lugar > 0 : undefined} disabled={!!no} style={{ '--i': Math.min(van++, 9) } as CSSProperties} onClick={e => { recordarIcono(e.currentTarget.querySelector('svg')); escoger(m.id); }}>
          <span className="modo-juego-texto"><b>{m.t}</b><small>{no || m.sub}</small></span>
          {lugar > 0 ? <span key={lugar} className="modo-juego-lugar">{lugar}</span> : <span className="modo-juego-gente"><span aria-hidden="true">{m.gente}</span><span className="solo-voz">{T.personas(m.gente)}</span></span>}
          <IconoModo tipo={m.id} />
        </button>
      );
    })}</div>
    </section>
    ))}</div>
  </>;
}

/** Cambia de juego sin salir de la sala: antes de empezar, a media partida o al terminar. */
export function HojaCambiar({ estado: { sala, jugadores }, conexion, alCerrar }: { estado: Estado; conexion: Conexion; alCerrar: () => void }) {
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const son = jugadores.filter(j => j.activo).length, espera = sala.estado === 'espera';
  const noSePuede = (t: Tipo) => (t === sala.tipo && sala.estado !== 'terminada' ? R.jugando
    : esCaliente(t) && sala.modo !== 'pareja' ? R.soloPareja
    : esCaliente(t) && !espera && !(sala.picantes && sala.nivel) ? R.faltaNivel
    : minimoDe(t) > (sala.modo === 'pareja' ? 2 : espera ? 10 : son) ? R.deTres
    : son > maximoDe(t) ? R.sobran : '');
  const cambiar = async (tipo: Tipo) => {
    if (ocupado) return;
    setOcupado(true); setError('');
    try { await conexion.accion('cambiar', { p_sala: sala.id, p_tipo: tipo, p_estado: sala.estado }); alCerrar(); }
    catch (e) { setError(mensajeError(codigoDe(e))); }
    finally { setOcupado(false); }
  };
  return (
    <Hoja titulo={R.cambiar} alCerrar={alCerrar}>
      <p className="suave">{sala.estado === 'espera' ? R.cambiarEspera : sala.estado === 'jugando' ? R.cambiarJugando : R.cambiarFinal}</p>
      {error && <Falla>{error}</Falla>}
      <ListaModos soloJuntos escoger={cambiar} noSePuede={noSePuede} familiar={sala.familiar} sala={sala.modo === 'pareja' || !espera ? { son: sala.modo === 'pareja' ? 2 : son, pareja: sala.modo === 'pareja' } : undefined} />
    </Hoja>
  );
}

/** El botón de cambiar de juego que está a la vista en la espera y al final. */
export function CambiarJuego({ estado, conexion, corto = false, alAbrir }: { estado: Estado; conexion: Conexion; corto?: boolean; alAbrir?: () => void }) {
  const [abierta, setAbierta] = useState(false);
  return <>
    <button type="button" className={corto ? 'chico' : 'boton oscuro'} aria-label={R.cambiar} onClick={() => { alAbrir?.(); setAbierta(true); }}>{corto ? R.cambiarCorto : R.cambiar}</button>
    {abierta && <HojaCambiar estado={estado} conexion={conexion} alCerrar={() => setAbierta(false)} />}
  </>;
}
