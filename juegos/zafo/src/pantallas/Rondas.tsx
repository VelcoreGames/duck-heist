import { useEffect, useRef, useState, type FormEvent, type ReactNode, type CSSProperties } from 'react';
import { TARJETAS, palabrasDe } from '../tarjetas';
import { codigoDe } from '../nube';
import { Arriba, Pestanas } from '../piezas/Arriba';
import { Aro } from '../piezas/Aro';
import { useAvisos } from '../piezas/Avisos';
import { IconoModo, Reverso } from '../piezas/Trazos';
import { Escala } from '../piezas/Escala';
import { PanelEquipos } from '../piezas/Equipos';
import { Filas } from '../piezas/Filas';
import { NoGusta } from '../piezas/NoGusta';
import { Repite, seOye, useLee } from '../piezas/Voz';
import { leeRonda } from '../lectura';
import { Cara, useColores } from '../piezas/Persona';
import { POR_LA_IZQUIERDA, bum, coloresDe, estalla, sacude, useDespedida } from '../efectos';
import { completar, resultado } from '../rondas';
import { esNuevo } from '../rondasNuevas';
import { deResultado } from '../sonidosDe';
import type { Estado, Jugador, Ronda } from '../tipos';
import { R, T, esCaliente, mensajeError, modoDe } from '../textos';
import { F } from '../textosFamilia';
import { G } from '../textosGente';
import { H } from '../textosNoche';
import { Reparte } from '../piezas/Tragos';
import { useTic, type Conexion } from '../useSala';
import { letras, losDemas, textoLargo } from '../utiles';
import { Marcador } from './Marcador';
import { Bomba, Explica, MINUTO } from './MiTurno';
import { Tapada, finNuevo, tarjetaNueva, vistaNueva, type DeRonda, type QueRonda, type Vista } from './RondasNuevas';

/** Los juegos por rondas: sale una carta, cada quien contesta en su celular y se revela a la vez. En algunos, primero una persona prepara o actúa. */
export function Rondas({ estado, ronda: r, conexion, alSalir }: { estado: Estado; ronda: Ronda; conexion: Conexion; alSalir: (m?: string) => void }) {
  const color = useColores();
  const { sala, yo, jugadores } = estado;
  const { accion, ahora } = conexion;
  useTic(5000);
  const [marcador, setMarcador] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [avisar, avisos] = useAvisos(marcador);
  // Lo que acabo de tocar se marca sin esperar al servidor. `aqui` hace que no pase de una carta a otra.
  const aqui = `${r.num} ${r.clave}`;
  const [tocada, setTocada] = useState({ aqui, valor: null as string | null });
  const mia = tocada.aqui === aqui ? tocada.valor ?? r.mia : r.mia;
  const [elegida, setElegida] = useState({ aqui, carta: null as number | null });
  const [marca, setMarca] = useState({ aqui, valor: null as number | null });
  const [pista, setPista] = useState('');
  const antes = useRef(r);

  const nombre = (id: string | null) => jugadores.find(j => j.id === id)?.nombre ?? '';
  const modo = modoDe(r.juego);
  // Si es de las del grupo llega su texto y no hay carta.
  const carta = r.carta === null ? null : TARJETAS[r.carta], texto = r.propia ?? carta?.nombre, deCarta = r.propia ?? r.carta;
  const mio = r.quien === yo.id;
  const gente = jugadores.filter(j => r.van.includes(j.id) && j.activo);

  useEffect(() => {
    const a = antes.current;
    antes.current = r;
    if (a.num !== r.num || a.carta !== r.carta) setPista('');
    if (a.num !== r.num || a.clave !== r.clave) window.scrollTo(0, 0);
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

  const hacer = async (que: QueRonda, valor: string | null = null): Promise<boolean> => {
    if (ocupado) return false;
    setOcupado(true);
    if (que === 'responder') setTocada({ aqui, valor });
    try { await accion('ronda', { p_sala: sala.id, p_ronda: r.num, p_fase: r.clave, p_accion: que, p_valor: valor }); return true; }
    catch (e) { setTocada({ aqui, valor: null }); if (codigoDe(e) !== 'ronda_cerrada') avisar({ texto: mensajeError(codigoDe(e)), malo: true }); return false; }
    finally { setOcupado(false); }
  };
  const boton = (valor: string, contenido: ReactNode, clase: string, apagado = false) => (
    <button key={valor} type="button" data-suena="voto" className={clase} aria-pressed={mia === valor} disabled={apagado} onClick={e => { estalla(e.currentTarget, coloresDe(e.currentTarget), 9); void hacer('responder', valor); }}>{contenido}</button>
  );
  const personas = (ids: Jugador[] = gente, extra?: (id: string) => ReactNode, apagado = false) => <div className="personas">{ids.map(j => boton(j.id, <><Cara i={jugadores.indexOf(j)} /><span className="nombre">{j.id === yo.id ? T.tu(j.nombre) : j.nombre}{extra?.(j.id)}</span></>, 'persona', apagado))}</div>;
  const nuevo = esNuevo(r.juego), de: DeRonda = { estado, r, mio, mia, gente, ocupado, ahora, nombre, tu: id => (id === yo.id ? 'tú' : nombre(id ?? null)), hacer, boton, personas };

  const quien = nombre(r.quien), extremos = carta?.opciones ?? [];
  // Por equipos: el de quien tiene el turno y el mío.
  const eq = r.equipos ?? null, suyo = eq?.de.findIndex(e => e.includes(r.quien ?? '')) ?? -1, conmigo = !!eq && suyo >= 0 && eq.de[suyo].includes(yo.id);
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
      default: return mio ? { titulo: r.juego === 'mimica' ? R.teTocaActuar : R.teTocaExplicar, sub: `${r.juego === 'mimica' ? R.actuaTu : R.explicaTu}${eq ? ` ${F.soloTuEquipo}` : ''}`, cuerpo: <><div className="crece" />{prender(R.minuto)}</> } : { titulo: R.leToca(quien), sub: !eq ? R.preparense : conmigo ? F.preparate : F.adivinanEllos };
    }
  };

  const contestar = (): Vista => {
    if (nuevo) return vistaNueva(de);
    if (r.fase === 'preparar') return preparar();
    if (r.fase === 'jugar') return r.juego === 'bomba' ? { titulo: R.laBombaEs(quien), sub: R.bombaOtros } : eq ? { titulo: F.leToca(suyo), sub: conmigo ? F.adivinaTu : F.adivinanEllos } : { titulo: (r.juego === 'mimica' ? R.actua : R.explica)(quien) };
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
      marcas={r.fase !== 'resultado' ? [] : r.respuestas.filter(a => a.fase === 'responder').map(a => ({ id: a.jugador, nombre: nombre(a.jugador), valor: Number(a.valor), color: color(jugadores.findIndex(j => j.id === a.jugador)) }))} />
  );
  const puesta = r.juego !== 'frase' ? null : r.fase === 'elegir' ? (mia ? Number(mia) : null) : r.jugue ?? (elegida.aqui === aqui ? elegida.carta : null);
  const faltan = losDemas(r.faltan, yo.id, jugadores).map(id => nombre(id));
  const contesto = !r.voy || !r.faltan.includes(yo.id);
  const fin = r.fase === 'resultado' ? resultado(estado, r, n => TARJETAS[n]) : null;
  const ganadora = r.juego === 'frase' && fin ? fin.filas.filter(f => f.marca) : [];
  const leer = leeRonda(r, carta ?? null, ganadora.length === 1 ? completar(carta!.nombre, ganadora[0].titulo).join('') : null);
  useLee(leer);
  const toca = fin ?? (r.fase === 'ver' ? null : r.voy || r.fase === 'adivinar' || r.fase === 'album' ? contestar() : { titulo: R.entrasLuego, sub: undefined, cuerpo: undefined });
  const vista: Vista | null = fin ? null : toca, cuerpo = vista?.cuerpo ?? null, enTarjeta = nuevo ? tarjetaNueva(de) : null;

  // El turno de quien explica, actúa o trae la bomba llena la pantalla: ese celular se enseña o se pasa de mano en mano.
  if (r.fase === 'jugar' && mio && !nuevo) {
    const MiTurno = r.juego === 'bomba' ? Bomba : Explica;
    return <main className="pantalla mesa"><MiTurno key={r.num} sala={sala.id} ronda={r} yo={yo.id} gente={gente} todos={jugadores} ahora={ahora} ocupado={ocupado} enviar={v => hacer('responder', v)} />{avisos}</main>;
  }
  // De las que dicen algo se puede decir que no gustó; las palabras sueltas y las subidas de tono, no.
  const gustarle = !!carta && !r.propia && !carta.picante && !esCaliente(r.juego) && !['impostor', 'prohibida', 'mimica', 'basta', 'dibujado', 'lobo'].includes(r.juego);
  const conTarjeta = nuevo ? !!enTarjeta && !(fin && r.juego === 'dibujado') : r.juego === 'impostor' ? !!fin : !(actuan && fin);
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
              <Tarjeta key={`${r.num} ${deCarta}`} chica={!!fin || !!enTarjeta?.chica}>
                <div className="tarjeta-marco">
                  <div className="tarjeta-arriba"><span>{r.juego === 'impostor' ? R.laPalabra : enTarjeta?.arriba ?? (r.propia ? H.delGrupo : carta?.temporada ? G.temporadas[carta.temporada] : modo.t)}</span>{seOye(leer) ? <Repite texto={leer} /> : !soloDibujo && !(enTarjeta && !enTarjeta.texto && !enTarjeta.letra) && <IconoModo tipo={r.juego} />}</div>
                  {enTarjeta ? (enTarjeta.letra ? <p className="tarjeta-letra">{enTarjeta.letra}</p> : enTarjeta.texto ? <p className="tarjeta-texto" data-largo={textoLargo(enTarjeta.texto)}>{enTarjeta.texto}</p> : <Tapada juego={r.juego} />) : soloDibujo ? <div className="tarjeta-dibujo"><IconoModo tipo={r.juego} /></div> : r.juego === 'sintonia' ? <>{r.pista && <p className="tarjeta-texto">{R.laPista(r.pista)}</p>}{escala}</> : <p className="tarjeta-texto" data-largo={textoLargo(r.juego === 'frase' ? carta!.nombre : texto)}>{r.juego === 'frase' ? <Frase frase={carta!.nombre} respuesta={ganadora.length === 1 ? ganadora[0].titulo : puesta && TARJETAS[puesta] ? TARJETAS[puesta].nombre : null} /> : texto}</p>}
                </div>
                {r.juego === 'cuento' && fin && <b className="sello-chico" data-va={r.pista === 'si' || undefined} data-t={r.pista === 'si' ? R.selloVerdad : R.selloCuento} aria-hidden="true" />}
              </Tarjeta>
            )}
            {vista?.arriba}
            <div key={aqui} className="ronda-titulo entra" aria-live="polite">
              {toca!.titulo && <h1>{toca!.titulo}</h1>}
              {toca!.sub && <p className="suave">{toca!.sub}</p>}
            </div>
            {r.fase === 'jugar' && actuan && r.voy && <Aro key={r.desde} hasta={new Date(r.desde).getTime() + MINUTO * 1000} dura={MINUTO} ahora={ahora} />}
            {fin ? <>
              {r.juego === 'bomba' && <div className="pum" aria-hidden="true"><span>{R.bum}</span></div>}
              {fin.filas.length > 0 && <Filas filas={fin.filas} jugadores={jugadores} />}
              {nuevo && finNuevo(de)}
              {eq && <PanelEquipos de={eq.de} puntos={eq.lleva.map((n, i) => n + (eq.gano?.[i] ?? 0))} yo={yo.id} nombre={nombre} />}
              {(r.puntos[yo.id] ?? 0) > 0 && <p className="sumaste">{R.sumaste(r.puntos[yo.id])}</p>}
              <Reparte estado={estado} />
              <div className="crece" />
              {gustarle && <NoGusta key={r.carta} de="tarjeta" num={r.carta!} />}
              <button type="button" className="boton amarillo" disabled={ocupado} onClick={() => hacer('siguiente')}>{r.va < r.de ? R.siguiente(r.juego) : R.verGanador}</button>
            </> : <>
              {cuerpo && <div key={aqui} className="ronda-cuerpo">{cuerpo}</div>}
              {eq && actuan && <PanelEquipos de={eq.de} puntos={eq.lleva} va={suyo} yo={yo.id} nombre={nombre} />}
              <div className="ronda-abajo">
                {contesto && !vista?.callado && faltan.length > 0 && r.fase !== 'preparar' && r.fase !== 'jugar' && <p className="suave centrado espera-puntos">{R.faltan(faltan)}</p>}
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
