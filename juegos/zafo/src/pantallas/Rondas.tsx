import { useEffect, useRef, useState, type FormEvent, type ReactNode, type CSSProperties } from 'react';
import { TARJETAS, palabrasDe } from '../cartas';
import { codigoDe } from '../nube';
import { Arriba, Pestanas } from '../piezas/Arriba';
import { useAvisos } from '../piezas/Avisos';
import { IconoModo, Reverso } from '../piezas/Carta';
import { Escala } from '../piezas/Escala';
import { Cara } from '../piezas/Persona';
import { POR_LA_IZQUIERDA, bum, coloresDe, estalla, sacude, useDespedida } from '../efectos';
import { useCuenta } from '../reloj';
import { completar, resultado } from '../rondas';
import { deResultado } from '../sonidosDe';
import type { Estado, Ronda } from '../tipos';
import { R, T, mensajeError, modoDe } from '../textos';
import { useTic, type Conexion } from '../useSala';
import { colorDe, letras } from '../utiles';
import { Marcador } from './Marcador';
import { Bomba, Explica, MINUTO } from './MiTurno';

/** Los juegos por rondas: sale una carta, cada quien contesta en su celular y se revela a la vez. En algunos, primero una persona prepara o actúa. */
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
  const [marca, setMarca] = useState({ aqui, valor: null as number | null });
  const [pista, setPista] = useState('');
  const antes = useRef(r);

  const nombre = (id: string | null) => jugadores.find(j => j.id === id)?.nombre ?? '';
  const modo = modoDe(r.juego);
  const carta = r.carta === null ? null : TARJETAS[r.carta];
  const mio = r.quien === yo.id;
  const gente = jugadores.filter(j => r.van.includes(j.id) && j.activo);

  useEffect(() => {
    const a = antes.current;
    antes.current = r;
    if (a.num !== r.num || a.carta !== r.carta) setPista('');
    if (a.num !== r.num || a.fase !== r.fase) window.scrollTo(0, 0);
    if (a.num === r.num) {
      if (r.fase !== 'resultado' || a.fase === r.fase) return;
      // Se revela: lo que se ve va a la par de lo que se oye.
      const como = deResultado(r, yo.id), q = (s: string) => document.querySelector(s);
      if (r.juego === 'bomba') { bum(q('.pum')); sacude(q('.ronda'), 12, 520); }
      setTimeout(() => {
        if (como === 'bien' || como === 'escapa') estalla(q('.sumaste') ?? q('.ronda-titulo h1'), undefined, 26);
        else if (como === 'mal' && r.juego !== 'bomba') sacude(q('.ronda-titulo'), 8);
      }, 700);
      return;
    }
    if (a.juego !== r.juego) { setMarcador(false); avisar({ texto: R.ahoraJuegan(modoDe(r.juego).t) }); } else if (a.va === r.va && a.fase !== 'resultado') avisar({ texto: R.seCambio });
  }, [r, avisar]);

  const hacer = async (que: 'responder' | 'votar' | 'seguir' | 'siguiente' | 'otra', valor: string | null = null): Promise<boolean> => {
    if (ocupado) return false;
    setOcupado(true);
    if (que === 'responder') setTocada({ aqui, valor });
    try { await accion('ronda', { p_sala: sala.id, p_ronda: r.num, p_fase: r.fase, p_accion: que, p_valor: valor }); return true; }
    catch (e) { setTocada({ aqui, valor: null }); if (codigoDe(e) !== 'ronda_cerrada') avisar({ texto: mensajeError(codigoDe(e)), malo: true }); return false; }
    finally { setOcupado(false); }
  };
  const boton = (valor: string, contenido: ReactNode, clase: string, apagado = false) => (
    <button key={valor} type="button" data-suena="voto" className={clase} aria-pressed={mia === valor} disabled={apagado} onClick={e => { estalla(e.currentTarget, coloresDe(e.currentTarget), 9); void hacer('responder', valor); }}>{contenido}</button>
  );
  const personas = (ids = gente) => <div className="personas">{ids.map(j => boton(j.id, <><Cara nombre={j.nombre} i={jugadores.indexOf(j)} /><span className="nombre">{j.id === yo.id ? T.tu(j.nombre) : j.nombre}</span></>, 'persona'))}</div>;

  const quien = nombre(r.quien), extremos = carta?.opciones ?? [];
  const actuan = r.juego === 'prohibida' || r.juego === 'mimica';
  const otroTema = <button type="button" className="enlace" disabled={ocupado} onClick={() => hacer('otra')}>{R.otroTema}</button>;
  const prender = (t: string) => <button type="button" className="boton amarillo" disabled={ocupado} onClick={() => hacer('responder', 'ya')}>{t}</button>;

  const preparar = (): { titulo: string; sub?: string; cuerpo?: ReactNode } => {
    switch (r.juego) {
      case 'cuento': return mio ? { titulo: R.quePasa, sub: R.quePasaSub, cuerpo: <><div className="par">{boton('si', R.seraVerdad, 'grandote', ocupado)}{boton('no', R.seraCuento, 'grandote', ocupado)}</div>{otroTema}</> } : { titulo: R.pensandoCuento(quien) };
      case 'sintonia': {
        if (!mio) return { titulo: R.pensandoPista(quien) };
        const mandar = (e: FormEvent) => { e.preventDefault(); if (pista.trim()) void hacer('responder', pista.trim()); };
        return { titulo: R.daPista, sub: R.daPistaSub, cuerpo: <form className="columna" onSubmit={mandar}><input className="campo" aria-label={R.tuPista} placeholder={R.tuPistaEj} value={pista} maxLength={40} autoComplete="off" enterKeyHint="send" onChange={e => setPista(e.target.value)} /><button type="submit" className="boton amarillo" disabled={ocupado || !pista.trim()}>{R.mandarPista}</button>{otroTema}</form> };
      }
      case 'bomba': return mio ? { titulo: R.tienesBomba, sub: R.bombaTu, cuerpo: <><div className="crece" />{prender(R.prender)}{otroTema}</> } : { titulo: R.tieneBomba(quien), sub: R.bombaOtros };
      default: return mio ? { titulo: r.juego === 'mimica' ? R.teTocaActuar : R.teTocaExplicar, sub: r.juego === 'mimica' ? R.actuaTu : R.explicaTu, cuerpo: <><div className="crece" />{prender(R.minuto)}</> } : { titulo: R.leToca(quien), sub: R.preparense };
    }
  };

  const contestar = (): { titulo: string; sub?: string; cuerpo?: ReactNode } => {
    if (r.fase === 'preparar') return preparar();
    if (r.fase === 'jugar') return r.juego === 'bomba' ? { titulo: R.laBombaEs(quien), sub: R.bombaOtros } : { titulo: (r.juego === 'mimica' ? R.actua : R.explica)(quien) };
    if (r.fase === 'adivinar') return mio
      ? { titulo: R.adivinaTu, sub: R.adivinaTuSub, cuerpo: <div className="palabras">{palabrasDe(r.grupo).map(p => boton(String(p.num), p.nombre, 'respuesta'))}</div> }
      : { titulo: R.adivinaOtro(nombre(r.quien)), sub: R.adivinaOtroSub };
    if (r.fase === 'elegir') return { titulo: R.fraseElegir, cuerpo: <div className="columna-corta">{r.opciones?.map(n => boton(String(n), <>{TARJETAS[n].nombre}{n === r.jugue && <small>{R.esTuya}</small>}</>, 'respuesta', !r.voy || n === r.jugue))}</div> };
    switch (r.juego) {
      case 'impostor': return { titulo: R.impostorVotar, cuerpo: personas(gente.filter(j => j.id !== yo.id)) };
      case 'probable': return { titulo: R.probable, cuerpo: personas() };
      case 'nunca': return { titulo: R.nunca, cuerpo: <div className="par">{boton('si', R.yoSi, 'grandote')}{boton('no', R.yoNunca, 'grandote')}</div> };
      case 'conoces': return { titulo: mio ? R.conocesMia : R.conocesOtra(nombre(r.quien)), cuerpo: <div className="columna-corta">{carta?.opciones?.map((o, i) => boton(String(i), o, 'respuesta'))}</div> };
      case 'cuento': return mio ? { titulo: R.cuentame, sub: r.pista === 'si' ? R.cuentaVerdad : R.cuentaCuento } : { titulo: R.leCrees(quien), sub: R.leCreesSub, cuerpo: <div className="par">{boton('si', R.leCreo, 'grandote')}{boton('no', R.puroCuento, 'grandote')}</div> };
      case 'sintonia': return mio ? { titulo: R.buscando } : { titulo: R.dondeVa, sub: R.dondeVaSub(quien), cuerpo: <button type="button" className="boton amarillo" data-suena="voto" disabled={ocupado || mia === String(puesto)} onClick={() => hacer('responder', String(puesto))}>{mia === null ? R.aqui : R.moverla}</button> };
      default: {
        if (r.jugue !== null) return { titulo: R.fraseJugada };
        const lista = elegida.aqui === aqui ? elegida.carta : null;
        return { titulo: R.frase, cuerpo: <>
          <div className="columna-corta">{r.mano?.map(n => <button key={n} type="button" data-suena="escoge" className="respuesta" aria-pressed={lista === n} onClick={() => setElegida({ aqui, carta: n })}>{TARJETAS[n].nombre}</button>)}</div>
          <button type="button" className="boton amarillo pegado" data-suena="voto" disabled={ocupado || lista === null} onClick={() => hacer('responder', String(lista))}>{lista === null ? R.escogeUna : R.jugarEsta}</button>
        </> };
      }
    }
  };

  // Dónde va mi marca de Sintonía: la que estoy moviendo, la que ya mandé o a la mitad.
  const puesto = marca.aqui === aqui && marca.valor !== null ? marca.valor : Number(mia ?? 50);
  const escala = r.juego !== 'sintonia' || !carta ? null : (
    <Escala extremos={extremos} meta={r.dato} valor={puesto} mover={r.fase === 'responder' && r.voy && !mio ? v => setMarca({ aqui, valor: v }) : undefined}
      marcas={r.fase !== 'resultado' ? [] : r.respuestas.filter(a => a.fase === 'responder').map(a => ({ id: a.jugador, nombre: nombre(a.jugador), valor: Number(a.valor), color: colorDe(jugadores.findIndex(j => j.id === a.jugador)) }))} />
  );
  const puesta = r.juego !== 'frase' ? null : r.fase === 'elegir' ? (mia ? Number(mia) : null) : r.jugue ?? (elegida.aqui === aqui ? elegida.carta : null);
  const faltan = r.faltan.filter(id => id !== yo.id).map(id => nombre(id));
  const contesto = !r.voy || !r.faltan.includes(yo.id);
  const fin = r.fase === 'resultado' ? resultado(estado, r, n => TARJETAS[n]) : null;
  const ganadora = r.juego === 'frase' && fin ? fin.filas.filter(f => f.marca) : [];
  const toca = fin ?? (r.fase === 'ver' ? null : r.voy || r.fase === 'adivinar' ? contestar() : { titulo: R.entrasLuego, sub: undefined, cuerpo: undefined });
  const cuerpo = toca && 'cuerpo' in toca ? toca.cuerpo : null;

  // El turno de quien explica, actúa o trae la bomba llena la pantalla: ese celular se enseña o se pasa de mano en mano.
  if (r.fase === 'jugar' && mio) {
    const MiTurno = r.juego === 'bomba' ? Bomba : Explica;
    return <main className="pantalla mesa"><MiTurno key={r.num} sala={sala.id} ronda={r} yo={yo.id} gente={gente} todos={jugadores} ahora={ahora} ocupado={ocupado} enviar={v => hacer('responder', v)} />{avisos}</main>;
  }
  const conTarjeta = r.juego === 'impostor' ? !!fin : !(actuan && fin);
  // En estos solo va el dibujo: las palabras son secretas, y el tema de la bomba nadie lo ve antes de que se prenda.
  const soloDibujo = actuan || (r.juego === 'bomba' && r.fase === 'preparar' && !mio);

  return (
    <main className="pantalla mesa">
      <Arriba estado={estado} conexion={conexion} alSalir={alSalir} sub={R.carta(r.va, r.de, r.juego)} />
      <Pestanas va={marcador ? 'marcador' : 'juego'} ir={p => setMarcador(p === 'marcador')} de={[{ id: 'juego', t: T.juego, icono: 'cartas' }, { id: 'marcador', t: T.marcador, icono: 'copa' }]} />

      {marcador ? <Marcador estado={estado} conexion={conexion} /> : (
        <section className={`ronda f-${modo.color}`} aria-label={T.juego}>
          {r.fase === 'ver' ? <Secreta key={r.num} ronda={r} empieza={r.empieza === yo.id ? R.empiezasTu : R.empieza(nombre(r.empieza))} ocupado={ocupado} aVotar={() => hacer('votar')} /> : <>
            {conTarjeta && (
              <Tarjeta key={`${r.num} ${r.carta}`} chica={!!fin}>
                <div className="tarjeta-marco">
                  <div className="tarjeta-arriba"><span>{r.juego === 'impostor' ? R.laPalabra : modo.t}</span>{!soloDibujo && <IconoModo tipo={r.juego} />}</div>
                  {soloDibujo ? <div className="tarjeta-dibujo"><IconoModo tipo={r.juego} /></div> : r.juego === 'sintonia' ? <>{r.pista && <p className="tarjeta-texto">{R.laPista(r.pista)}</p>}{escala}</> : <p className="tarjeta-texto">{r.juego === 'frase' ? <Frase frase={carta!.nombre} respuesta={ganadora.length === 1 ? ganadora[0].titulo : puesta && TARJETAS[puesta] ? TARJETAS[puesta].nombre : null} /> : carta?.nombre}</p>}
                </div>
                {r.juego === 'cuento' && fin && <b className="sello-chico" data-va={r.pista === 'si' || undefined} data-t={r.pista === 'si' ? R.selloVerdad : R.selloCuento} aria-hidden="true" />}
              </Tarjeta>
            )}
            <div key={aqui} className="ronda-titulo entra" aria-live="polite">
              <h1>{toca!.titulo}</h1>
              {toca!.sub && <p className="suave">{toca!.sub}</p>}
            </div>
            {r.fase === 'jugar' && actuan && r.voy && <Cuenta key={r.desde} hasta={new Date(r.desde).getTime() + MINUTO * 1000} ahora={ahora} />}
            {fin ? <>
              {r.juego === 'bomba' && <div className="pum" aria-hidden="true"><span>{R.bum}</span></div>}
              <ul className="filas" data-muchas={fin.filas.length > 9 || undefined}>{fin.filas.map((f, i) => (
                <li key={f.id} data-marca={f.marca || undefined} style={{ animationDelay: `${0.12 * i}s` }}>
                  {f.cara && <Cara nombre={f.cara.nombre} i={jugadores.indexOf(f.cara)} />}
                  <span className="fila-texto"><b>{f.titulo}</b>{f.detalle && <small>{f.detalle}</small>}</span>
                  {f.n > 0 && <span className="fila-n">{f.n}</span>}
                </li>
              ))}</ul>
              {(r.puntos[yo.id] ?? 0) > 0 && <p className="sumaste">{R.sumaste(r.puntos[yo.id])}</p>}
              <div className="crece" />
              <button type="button" className="boton amarillo" disabled={ocupado} onClick={() => hacer('siguiente')}>{r.va < r.de ? R.siguiente(r.juego) : R.verGanador}</button>
            </> : <>
              {cuerpo}
              <div className="ronda-abajo">
                {contesto && faltan.length > 0 && r.fase !== 'preparar' && r.fase !== 'jugar' && <p className="suave centrado espera-puntos">{R.faltan(faltan)}</p>}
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

/** La carta de la ronda. Cuando sale la siguiente, esta se va por la izquierda. */
function Tarjeta({ chica, children }: { chica: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useDespedida(ref, POR_LA_IZQUIERDA);
  return <div ref={ref} className="tarjeta" data-chica={chica || undefined}>{children}</div>;
}

/** El minuto de quien está explicando, en el celular de los demás. El aro se va gastando con el tiempo. */
function Cuenta({ hasta, ahora }: { hasta: number; ahora: () => number }) {
  const n = useCuenta(hasta, ahora), [lleva] = useState(() => MINUTO - (hasta - ahora()) / 1000);
  return (
    <div className="cuenta grande" role="timer" aria-label={n ? R.segundos(n) : R.seAcabo} data-poco={n <= 10 || undefined}>
      <svg className="cuenta-aro" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" pathLength={1} style={{ animationDuration: `${MINUTO}s`, animationDelay: `${-lleva}s` }} /></svg>
      <span key={n <= 10 ? n : 'va'} className={n <= 10 ? 'pulso' : undefined}>{n}</span>
    </div>
  );
}

function Frase({ frase, respuesta }: { frase: string; respuesta: string | null }) {
  const [antes, puesta, despues] = completar(frase, respuesta);
  return <>{antes}{puesta ? <mark key={puesta}>{puesta}</mark> : <i className="hueco" role="img" aria-label="espacio en blanco" />}{despues}</>;
}

/** La carta secreta del Impostor: se voltea al tocarla. Se ve igual para todos, para que nadie se delate de reojo. */
function Secreta({ ronda: r, empieza, ocupado, aVotar }: { ronda: Ronda; empieza: string; ocupado: boolean; aVotar: () => void }) {
  const [vista, setVista] = useState(false);
  const [ya, setYa] = useState(false);
  if (!r.voy) return <><div className="escena"><div className="tapete"><Reverso /></div></div><p className="centrado"><strong>{R.entrasLuego}</strong></p></>;
  const palabra = r.soyImpostor ? R.eresImpostor : TARJETAS[r.carta!].nombre;
  return <>
    <div className="ronda-titulo" aria-live="polite"><h1>{ya ? empieza : R.impostorVer}</h1><p className="suave">{ya ? R.pistas : R.impostorVerSub}</p></div>
    <button type="button" className="escena secreta" data-suena="voltea" aria-pressed={vista} aria-label={vista ? `${palabra}. ${R.esconder}` : R.secreta} onClick={() => { setVista(v => !v); setYa(true); }}>
      <span className="tapete"><span className="voltea" data-abajo={!vista || undefined}>
        <span className="cara-carta tarjeta alta"><span className="tarjeta-marco">
          <span className="tarjeta-arriba"><span>{r.grupo}</span></span><IconoModo tipo="impostor" />
          <span className="tarjeta-texto" style={{ '--letras': letras(palabra) } as CSSProperties}>{vista ? palabra : ''}</span>{vista && r.soyImpostor && <span className="tarjeta-sub">{R.disimula(r.grupo ?? '')}</span>}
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
