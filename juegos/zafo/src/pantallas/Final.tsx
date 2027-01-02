import { useEffect, useMemo, useRef, useState } from 'react';
import { codigoDe } from '../nube';
import { ESPERA_SIGUIENTE, TARDE, acaboLista, siguienteDe, tablaNoche } from '../noche';
import { IconoModo } from '../piezas/Trazos';
import { CambiarJuego, HojaCambiar } from '../piezas/ListaModos';
import { MenuSala } from '../piezas/MenuSala';
import { PanelEquipos } from '../piezas/Equipos';
import { HojaNoche, TablaNoche } from '../piezas/Noche';
import { Cara, useColores } from '../piezas/Persona';
import { TuOpinion } from '../piezas/Opinion';
import { Podio, useFiesta, type EnPodio } from '../piezas/Podio';
import { Presumir } from '../piezas/Presumir';
import { Atras, Renglon, Renglones } from '../piezas/Renglon';
import { Estrella } from '../piezas/Sugerir';
import { useCuenta } from '../reloj';
import { premiosDe } from '../premios';
import type { Estado, Jugador, Tipo } from '../tipos';
import { R, T, esCaliente, esJuntos, mensajeError, modoDe } from '../textos';
import { F } from '../textosFamilia';
import { H } from '../textosNoche';
import { N } from '../textosNuevos';
import type { Conexion } from '../useSala';
import { lugares } from '../utiles';
import { Falla } from '../piezas/Falla';

interface Props { estado: Estado; conexion: Conexion; alSalir: (m?: string) => void; entrarA: (id: string, codigo: string) => void; }

/** Al terminar un juego va su podio; al terminar la noche, el de la noche. */
export function Final(p: Props) { return p.estado.noche?.fin && esJuntos(p.estado.sala.tipo) ? <FinNoche {...p} /> : <FinJuego {...p} />; }

/** Una sola cosa a la vez, con su error. */
function useHacer(conexion: Conexion, sala: string) {
  const [error, setError] = useState(''), [ocupado, setOcupado] = useState(false);
  const hacer = async <R,>(funcion: string, args: Record<string, unknown> = {}, despues?: (r: R) => void) => {
    if (ocupado) return;
    setOcupado(true); setError('');
    try { const r = await conexion.accion<R>(funcion, { p_sala: sala, ...args }); despues?.(r); }
    catch (e) { setError(mensajeError(codigoDe(e))); }
    finally { setOcupado(false); }
  };
  return { error, ocupado, hacer };
}
const enPodio = (orden: (Jugador & { lugar: number })[], { jugadores, yo }: Estado, detalle?: (j: Jugador) => string): EnPodio[] => orden.map(j => ({ id: j.id, nombre: j.nombre, i: jugadores.findIndex(x => x.id === j.id), puntos: j.puntos, lugar: j.lugar, yo: j.id === yo.id, detalle: detalle?.(j) }));
/** Para la imagen los nombres van siempre completos: "Ganó Ana", no "Ganaste". */
const paraImagen = (orden: EnPodio[], { jugadores }: Estado, colorDe: (i: number) => string) => orden.map(j => ({ nombre: j.nombre, puntos: j.puntos, lugar: j.lugar, color: colorDe(j.i), cara: jugadores[j.i]?.cara ?? j.i }));

function FinJuego({ estado, conexion, alSalir, entrarA }: Props) {
  const colorDe = useColores();
  const { sala, yo, jugadores, noche } = estado;
  const { error, ocupado, hacer } = useHacer(conexion, sala.id);
  const juntos = esJuntos(sala.tipo), caliente = esCaliente(sala.tipo);
  const orden = lugares(jugadores);
  const primeros = orden.filter(j => j.lugar === 1);
  // Entre dos, en los juegos de adivinarle al otro los dos ganan lo mismo: es un equipo.
  const equipo = orden.length === 2 && primeros.length === 2 && primeros[0].puntos > 0 && ['prohibida', 'mimica', 'sintonia', 'telepatia'].includes(sala.tipo);
  // Si lo jugaron por equipos, gana un equipo completo.
  const ultimo = noche?.juegos.at(-1), total = (id: string) => jugadores.find(j => j.id === id && j.activo)?.puntos;
  // Un empate a cero no se apunta: ahí la última de la lista sería de una partida anterior.
  const eq = ultimo?.tipo === sala.tipo && ultimo.equipos?.de.every((ids, i) => ids.every(id => (total(id) ?? ultimo.equipos!.total[i]) === ultimo.equipos!.total[i])) ? ultimo.equipos : null, gana = !eq || eq.total[0] === eq.total[1] ? -1 : eq.total[0] > eq.total[1] ? 0 : 1, conmigo = gana >= 0 && !!eq?.de[gana as 0 | 1].includes(yo.id);
  // En los de platicar no gana nadie.
  const cual = sala.tipo as keyof typeof N.finDe, platica = N.finDe[cual];
  const deTodos = platica ? platica : eq ? (gana < 0 ? F.empate : F.gano(gana)) : equipo ? T.equipo : primeros.length > 1 ? T.empate : T.gano(primeros[0]?.nombre ?? '');
  const gane = !platica && (eq ? conmigo : primeros.some(j => j.id === yo.id)), conPuntos = (orden[0]?.puntos ?? 0) > 0;
  const titulo = eq ? (conmigo ? F.ganamos : deTodos) : gane && primeros.length === 1 ? T.ganaste : deTodos;
  useFiesta(gane);
  const podio = enPodio(orden, estado, !juntos || sala.tipo === 'verdad' ? j => T.cumplio(j.cumplidas) : undefined);

  const sigue = juntos ? siguienteDe(estado) : null, campeon = juntos && !sigue && acaboLista(estado), conTabla = juntos && !caliente && (noche?.juegos.length ?? 0) > 1;
  const [armar, setArmar] = useState(false);
  // Quien abre algo en el podio no quiere que el juego que sigue se lo cierre.
  const esperen = () => { if (sigue && noche && !noche.pausa) void hacer('noche', { p_accion: 'pausa' }); };
  const jugar = (tipo: Tipo) => hacer('cambiar', { p_tipo: tipo, p_estado: 'terminada' });
  const otra = <button type="button" className={`boton ${sigue || campeon ? 'oscuro' : 'amarillo'}`} disabled={ocupado} onClick={() => jugar(sala.tipo)}>{R.otraVez}</button>;

  return (
    <main className="pantalla final">
      <i className="rayos de-podio f-favor" aria-hidden="true" />
      <div className="columna crece">
        <header className="barra-arriba"><Atras nombre={T.irInicio} alTocar={() => alSalir()} /><p>{T.fin(sala.nombre)}</p><MenuSala estado={estado} conexion={conexion} alSalir={alSalir} /></header>
        <h1 className="titulo centrado asoma">{titulo}</h1>
        {equipo && <p className="suave centrado">{T.equipoSub(orden[0].puntos + orden[1].puntos)}</p>}
        {platica ? <>
          <p className="suave centrado">{N.finSub[cual]}</p>
          <ul className="platicaron">{jugadores.map((j, i) => <li key={j.id}><Cara i={i} grande /><b className="nombre">{j.nombre}</b></li>)}</ul>
        </> : eq ? <PanelEquipos de={eq.de} puntos={eq.total} gana={gana} yo={yo.id} nombre={id => jugadores.find(j => j.id === id)?.nombre ?? ''} /> : <Podio orden={podio} chico={conTabla || !!sigue} />}
        {/* De los calientes no se enseña el nombre ni se hace imagen. */}
        {!caliente && <div className="de-que">
          <span className={`modo-icono f-${modoDe(sala.tipo).color}`}><IconoModo tipo={sala.tipo} /></span><b>{modoDe(sala.tipo).t}</b><Estrella tipo={sala.tipo} />
          {!platica && <span onClickCapture={esperen}><Presumir clase="boton chica blanco" que={{ tipo: sala.tipo, titulo: deTodos, gente: paraImagen(podio, estado, colorDe) }} /></span>}
        </div>}
        {/* Un juego que se dejó sin puntos no sumó nada. */}
        {conTabla && <section className="panel noche"><div className="entre"><h2 className="subtitulo">{H.tabla}</h2><button type="button" className="chico" disabled={ocupado} onClick={() => hacer('noche', { p_accion: 'campeon' })}>{H.terminarNoche}</button></div><TablaNoche estado={estado} conUltimo={conPuntos} /></section>}
        {!caliente && !sigue && <Renglones>{juntos && !platica && !campeon && <Renglon icono="luna" color="ultima" t={H.noche} sub={H.nocheSub} alTocar={() => setArmar(true)} />}<TuOpinion deJuego tipo={sala.tipo} /></Renglones>}
        {sigue && <div className="opciones">{otra}<CambiarJuego estado={estado} conexion={conexion} alAbrir={esperen} /></div>}
        <div className="pie en-columna">
          {error && <Falla>{error}</Falla>}
          {sigue ? <Sigue estado={estado} tipo={sigue} ahora={conexion.ahora} ocupado={ocupado} jugar={() => void jugar(sigue)} esperen={esperen} armar={() => { esperen(); setArmar(true); }} /> : juntos ? <>
            {campeon && <button type="button" className="boton amarillo" disabled={ocupado} onClick={() => hacer('noche', { p_accion: 'campeon' })}>{H.verCampeon}</button>}
            {campeon ? <div className="opciones">{otra}<CambiarJuego estado={estado} conexion={conexion} /></div> : <>{otra}<CambiarJuego estado={estado} conexion={conexion} /></>}
          </> : <button type="button" className="boton amarillo" disabled={ocupado} onClick={() => hacer<{ sala: string; codigo: string }>('revancha', {}, r => entrarA(r.sala, r.codigo))}>{sala.revancha ? T.revanchaLista : T.revancha}</button>}
        </div>
      </div>
      {armar && <HojaNoche estado={estado} conexion={conexion} armar alCerrar={() => setArmar(false)} />}
    </main>
  );
}

/** El juego que sigue en la lista. Empieza solo cuando se acaba la cuenta, si alguien lo está viendo. */
function Sigue({ estado: { sala, noche, jugadores, yo }, tipo, ahora, ocupado, jugar, esperen, armar }: { estado: Estado; tipo: Tipo; ahora: () => number; ocupado: boolean; jugar: () => void; esperen: () => void; armar: () => void }) {
  const hasta = (sala.termina ? new Date(sala.termina).getTime() : 0) + ESPERA_SIGUIENTE * 1000, quedan = useCuenta(hasta, ahora), pausa = !!noche?.pausa;
  const [tarde] = useState(() => ahora() > hasta + TARDE * 1000), corre = !pausa && !tarde, va = useRef(jugar);
  va.current = jugar;
  useEffect(() => {
    if (quedan || !corre || ahora() > hasta + TARDE * 1000) return;
    // Lo empieza un solo celular; los demás nada más esperan por si ese se apagó.
    const turno = jugadores.filter(j => j.activo).findIndex(j => j.id === yo.id), t = setTimeout(() => va.current(), Math.max(0, turno) * 1600);
    return () => clearTimeout(t);
  }, [quedan === 0, corre]);
  return (
    <section className={`panel sigue f-${modoDe(tipo).color}`} aria-label={H.siguen}>
      <div className="sigue-que"><IconoModo tipo={tipo} /><span><small role="timer">{corre ? H.empieza(quedan) : pausa ? H.enPausa : H.siguen}</small><b>{modoDe(tipo).t}</b></span>{(noche?.lista.length ?? 0) > 1 && <button type="button" className="chico" aria-label={H.lista} onClick={armar}>{H.listaCorta}</button>}</div>
      {corre && <div className="sigue-va" aria-hidden="true"><i style={{ transform: `scaleX(${quedan / ESPERA_SIGUIENTE})` }} /></div>}
      <div className="opciones"><button type="button" className="boton amarillo" disabled={ocupado} onClick={jugar}>{H.jugarSigue(modoDe(tipo).corto ?? modoDe(tipo).t)}</button>{corre && <button type="button" className="boton oscuro" disabled={ocupado} onClick={esperen}>{H.esperen}</button>}</div>
    </section>
  );
}

/** Quién ganó la noche completa. */
function FinNoche({ estado, conexion, alSalir }: Props) {
  const colorDe = useColores();
  const { sala, yo, jugadores, noche } = estado, juegos = noche!.juegos;
  const { error, ocupado, hacer } = useHacer(conexion, sala.id);
  const orden = useMemo(() => tablaNoche(jugadores, { juegos }), [jugadores, juegos]), primeros = orden.filter(j => j.lugar === 1), gane = primeros.some(j => j.id === yo.id);
  useFiesta(gane);
  const deTodos = primeros.length > 1 ? H.empateNoche : H.ganoNoche(primeros[0]?.nombre ?? ''), podio = enPodio(orden, estado, j => (j.cumplidas ? H.gano(j.cumplidas) : ''));
  const premios = useMemo(() => (noche!.hazanas && orden.length > 1 ? premiosDe(jugadores, noche!.hazanas) : []), [jugadores, noche]), deQuien = (id: string) => jugadores.findIndex(j => j.id === id);
  const [otra, setOtra] = useState(false), nombres = (p: Record<string, number>) => jugadores.filter(j => p[j.id] === 3).map(j => (j.id === yo.id ? T.tu(j.nombre) : j.nombre)).join(', ');
  return (
    <main className="pantalla final">
      <i className="rayos de-podio f-favor" aria-hidden="true" />
      <div className="columna crece">
        <header className="barra-arriba"><Atras nombre={T.irInicio} alTocar={() => alSalir()} /><p>{H.noche}</p><MenuSala estado={estado} conexion={conexion} alSalir={alSalir} /></header>
        <h1 className="titulo centrado asoma">{gane && primeros.length === 1 ? H.ganasteNoche : deTodos}</h1>
        <p className="suave centrado">{H.jugaron(juegos.length)}</p>
        <Podio orden={podio} chico />
        {premios.length > 0 && <section className="panel premios"><div className="entre"><h2 className="subtitulo">{F.premios}</h2><Presumir clase="chico" que={{ tipo: null, titulo: F.premios, gente: [], premios: premios.map(p => { const i = deQuien(p.id); return { nombre: jugadores[i].nombre, color: colorDe(i), cara: jugadores[i].cara ?? i, t: p.t, d: p.d }; }) }} /></div>
          <ul>{premios.map((p, n) => <li key={p.id} data-yo={p.id === yo.id || undefined} style={{ animationDelay: `${1.2 + n * 0.25}s` }}><Cara i={deQuien(p.id)} /><span><small>{p.id === yo.id ? T.tu(yo.nombre) : jugadores[deQuien(p.id)].nombre}</small><b>{p.t}</b><span>{p.d}</span></span></li>)}</ul></section>}
        <section className="panel noche"><ol className="jugados">{juegos.map((j, i) => <li key={i}><span className={`modo-icono f-${modoDe(j.tipo).color}`}><IconoModo tipo={j.tipo} /></span><span><b>{modoDe(j.tipo).t}</b><small>{nombres(j.puntos)}</small></span></li>)}</ol></section>
        <div className="pie en-columna">
          {error && <Falla>{error}</Falla>}
          <div className="opciones"><Presumir clase="boton amarillo" que={{ tipo: null, titulo: deTodos, sub: H.jugaron(juegos.length), gente: paraImagen(podio, estado, colorDe) }} />
          <button type="button" className="boton oscuro" onClick={() => setOtra(true)}>{H.otraNoche}</button></div>
          <button type="button" className="enlace" disabled={ocupado} onClick={() => hacer('noche', { p_accion: 'seguir' })}>{H.sigamos}</button>
        </div>
      </div>
      {otra && <HojaCambiar estado={estado} conexion={conexion} alCerrar={() => setOtra(false)} />}
    </main>
  );
}
