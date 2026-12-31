import { useEffect, useRef, useState, type ReactNode } from 'react';
import { TARJETAS, palabrasDe } from '../cartas';
import { codigoDe } from '../nube';
import { useAvisos } from '../piezas/Avisos';
import { IconoModo, Reverso } from '../piezas/Carta';
import { Cara } from '../piezas/Persona';
import { completar, resultado } from '../rondas';
import type { Estado, Ronda } from '../tipos';
import { R, T, mensajeError, modoDe } from '../textos';
import { useTic, type Conexion } from '../useSala';
import { Marcador } from './Marcador';

/** Los juegos por rondas: sale una carta, todos contestan en secreto en su celular y se revela a la vez. */
export function Rondas({ estado, ronda: r, conexion, alSalir }: { estado: Estado; ronda: Ronda; conexion: Conexion; alSalir: (m?: string) => void }) {
  const { sala, yo, jugadores } = estado;
  const { accion, ahora } = conexion;
  useTic(5000);
  const [marcador, setMarcador] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [avisar, avisos] = useAvisos(marcador);
  // Lo que acabo de tocar se marca sin esperar al servidor. `aqui` hace que no pase de una carta a otra.
  const aqui = `${r.num} ${r.fase}`;
  const [tocada, setTocada] = useState({ aqui, valor: null as string | null });
  const mia = tocada.aqui === aqui ? tocada.valor ?? r.mia : r.mia;
  const [elegida, setElegida] = useState({ aqui, carta: null as number | null });
  const antes = useRef(r);

  const nombre = (id: string | null) => jugadores.find(j => j.id === id)?.nombre ?? '';
  const modo = modoDe(r.juego);
  const carta = r.carta === null ? null : TARJETAS[r.carta];
  const mio = r.quien === yo.id;
  const gente = jugadores.filter(j => r.van.includes(j.id) && j.activo);

  useEffect(() => {
    const a = antes.current;
    antes.current = r;
    if (a.num === r.num) return;
    window.scrollTo(0, 0);
    if (a.juego !== r.juego) { setMarcador(false); avisar({ texto: R.ahoraJuegan(modoDe(r.juego).t) }); } else if (a.va === r.va && a.fase !== 'resultado') avisar({ texto: R.seCambio });
  }, [r, avisar]);

  const hacer = async (que: 'responder' | 'votar' | 'seguir' | 'siguiente', valor: string | null = null) => {
    if (ocupado) return;
    setOcupado(true);
    if (que === 'responder') setTocada({ aqui, valor });
    try { await accion('ronda', { p_sala: sala.id, p_ronda: r.num, p_fase: r.fase, p_accion: que, p_valor: valor }); }
    catch (e) { setTocada({ aqui, valor: null }); if (codigoDe(e) !== 'ronda_cerrada') avisar({ texto: mensajeError(codigoDe(e)), malo: true }); }
    finally { setOcupado(false); }
  };
  const boton = (valor: string, contenido: ReactNode, clase: string, apagado = false) => (
    <button key={valor} type="button" className={clase} aria-pressed={mia === valor} disabled={apagado} onClick={() => hacer('responder', valor)}>{contenido}</button>
  );
  const personas = (ids = gente) => <div className="personas">{ids.map(j => boton(j.id, <><Cara nombre={j.nombre} i={jugadores.indexOf(j)} /><span className="nombre">{j.id === yo.id ? T.tu(j.nombre) : j.nombre}</span></>, 'persona'))}</div>;

  const contestar = (): { titulo: string; sub?: string; cuerpo?: ReactNode } => {
    if (r.fase === 'adivinar') return mio
      ? { titulo: R.adivinaTu, sub: R.adivinaTuSub, cuerpo: <div className="palabras">{palabrasDe(r.grupo).map(p => boton(String(p.num), p.nombre, 'respuesta'))}</div> }
      : { titulo: R.adivinaOtro(nombre(r.quien)), sub: R.adivinaOtroSub };
    if (r.fase === 'elegir') return { titulo: R.fraseElegir, cuerpo: <div className="columna-corta">{r.opciones?.map(n => boton(String(n), <>{TARJETAS[n].nombre}{n === r.jugue && <small>{R.esTuya}</small>}</>, 'respuesta', !r.voy || n === r.jugue))}</div> };
    switch (r.juego) {
      case 'impostor': return { titulo: R.impostorVotar, cuerpo: personas(gente.filter(j => j.id !== yo.id)) };
      case 'probable': return { titulo: R.probable, cuerpo: personas() };
      case 'nunca': return { titulo: R.nunca, cuerpo: <div className="par">{boton('si', R.yoSi, 'grandote')}{boton('no', R.yoNunca, 'grandote')}</div> };
      case 'conoces': return { titulo: mio ? R.conocesMia : R.conocesOtra(nombre(r.quien)), cuerpo: <div className="columna-corta">{carta?.opciones?.map((o, i) => boton(String(i), o, 'respuesta'))}</div> };
      default: {
        if (r.jugue !== null) return { titulo: R.fraseJugada };
        const lista = elegida.aqui === aqui ? elegida.carta : null;
        return { titulo: R.frase, cuerpo: <>
          <div className="columna-corta">{r.mano?.map(n => <button key={n} type="button" className="respuesta" aria-pressed={lista === n} onClick={() => setElegida({ aqui, carta: n })}>{TARJETAS[n].nombre}</button>)}</div>
          <button type="button" className="boton amarillo pegado" disabled={ocupado || lista === null} onClick={() => hacer('responder', String(lista))}>{lista === null ? R.escogeUna : R.jugarEsta}</button>
        </> };
      }
    }
  };

  const puesta = r.juego !== 'frase' ? null : r.fase === 'elegir' ? (mia ? Number(mia) : null) : r.jugue ?? (elegida.aqui === aqui ? elegida.carta : null);
  const faltan = r.faltan.filter(id => id !== yo.id).map(id => nombre(id));
  const contesto = !r.voy || !r.faltan.includes(yo.id);
  const fin = r.fase === 'resultado' ? resultado(estado, r, n => TARJETAS[n]) : null;
  const ganadora = r.juego === 'frase' && fin ? fin.filas.filter(f => f.marca) : [];
  const toca = fin ?? (r.fase === 'ver' ? null : r.voy || r.fase === 'adivinar' ? contestar() : { titulo: R.entrasLuego, sub: undefined, cuerpo: undefined });
  const cuerpo = toca && 'cuerpo' in toca ? toca.cuerpo : null;

  return (
    <main className="pantalla mesa">
      <header className="mesa-arriba">
        <span className="mesa-sala"><b>{sala.nombre ?? modo.t}</b><span>{R.carta(r.va, r.de)}</span></span>
        <span className="pastilla">{T.puntos(yo.puntos)}</span>
      </header>
      <nav className="pestanas">
        {([[false, T.juego], [true, T.marcador]] as const).map(([es, t]) => (
          <button key={t} type="button" aria-current={marcador === es ? 'page' : undefined} onClick={() => { setMarcador(es); window.scrollTo(0, 0); }}>{t}</button>
        ))}
      </nav>

      {marcador ? <Marcador estado={estado} conexion={conexion} alSalir={alSalir} /> : (
        <section className={`ronda f-${modo.color}`} aria-label={T.juego}>
          {r.fase === 'ver' ? <Secreta key={r.num} ronda={r} empieza={r.empieza === yo.id ? R.empiezasTu : R.empieza(nombre(r.empieza))} ocupado={ocupado} aVotar={() => hacer('votar')} /> : <>
            {(r.juego !== 'impostor' || fin) && (
              <div key={r.num} className="tarjeta" data-chica={!!fin || undefined}>
                <div className="tarjeta-marco">
                  <div className="tarjeta-arriba"><span>{r.juego === 'impostor' ? R.laPalabra : modo.t}</span><IconoModo tipo={r.juego} /></div>
                  <p className="tarjeta-texto">{r.juego === 'frase' ? <Frase frase={carta!.nombre} respuesta={ganadora.length === 1 ? ganadora[0].titulo : puesta && TARJETAS[puesta] ? TARJETAS[puesta].nombre : null} /> : carta?.nombre}</p>
                </div>
              </div>
            )}
            <div key={aqui} className="ronda-titulo entra" aria-live="polite">
              <h1>{toca!.titulo}</h1>
              {toca!.sub && <p className="suave">{toca!.sub}</p>}
            </div>
            {fin ? <>
              <ul className="filas">{fin.filas.map((f, i) => (
                <li key={f.id} data-marca={f.marca || undefined} style={{ animationDelay: `${0.12 * i}s` }}>
                  {f.cara && <Cara nombre={f.cara.nombre} i={jugadores.indexOf(f.cara)} />}
                  <span className="fila-texto"><b>{f.titulo}</b>{f.detalle && <small>{f.detalle}</small>}</span>
                  {f.n > 0 && <span className="fila-n">{f.n}</span>}
                </li>
              ))}</ul>
              {(r.puntos[yo.id] ?? 0) > 0 && <p className="sumaste">{R.sumaste(r.puntos[yo.id])}</p>}
              <div className="crece" />
              <button type="button" className="boton amarillo" disabled={ocupado} onClick={() => hacer('siguiente')}>{r.va < r.de ? R.siguiente : R.verGanador}</button>
            </> : <>
              {cuerpo}
              <div className="ronda-abajo">
                {contesto && faltan.length > 0 && <p className="suave centrado">{R.faltan(faltan)}</p>}
                {contesto && faltan.length > 0 && r.saltar && new Date(r.saltar).getTime() <= ahora() && <button type="button" className="enlace" disabled={ocupado} onClick={() => hacer('seguir')}>{R.seguirSin(faltan)}</button>}
              </div>
            </>}
          </>}
        </section>
      )}
      {avisos}
    </main>
  );
}

function Frase({ frase, respuesta }: { frase: string; respuesta: string | null }) {
  const [antes, puesta, despues] = completar(frase, respuesta);
  return <>{antes}{puesta ? <mark>{puesta}</mark> : <i className="hueco" role="img" aria-label="espacio en blanco" />}{despues}</>;
}

/** La carta secreta del Impostor: se voltea al tocarla. Se ve igual para todos, para que nadie se delate de reojo. */
function Secreta({ ronda: r, empieza, ocupado, aVotar }: { ronda: Ronda; empieza: string; ocupado: boolean; aVotar: () => void }) {
  const [vista, setVista] = useState(false);
  const [ya, setYa] = useState(false);
  if (!r.voy) return <><div className="escena"><div className="tapete"><Reverso /></div></div><p className="centrado"><strong>{R.entrasLuego}</strong></p></>;
  const palabra = r.soyImpostor ? R.eresImpostor : TARJETAS[r.carta!].nombre;
  return <>
    <div className="ronda-titulo" aria-live="polite"><h1>{ya ? empieza : R.impostorVer}</h1><p className="suave">{ya ? R.pistas : R.impostorVerSub}</p></div>
    <button type="button" className="escena secreta" aria-pressed={vista} aria-label={vista ? `${palabra}. ${R.esconder}` : R.secreta} onClick={() => { setVista(v => !v); setYa(true); }}>
      <span className="tapete"><span className="voltea" data-abajo={!vista || undefined}>
        <span className="cara-carta tarjeta alta"><span className="tarjeta-marco">
          <span className="tarjeta-arriba"><span>{r.grupo}</span></span><IconoModo tipo="impostor" />
          <span className="tarjeta-texto">{vista ? palabra : ''}</span>{vista && r.soyImpostor && <span className="tarjeta-sub">{R.disimula(r.grupo ?? '')}</span>}
        </span></span>
        <span className="cara-reverso"><Reverso /></span>
      </span></span>
    </button>
    <div className="ronda-abajo">
      <p className="suave centrado">{vista ? R.esconder : ' '}</p>
      <button type="button" className="boton amarillo" disabled={!ya || ocupado} onClick={aVotar}>{R.aVotar}</button>
    </div>
  </>;
}
