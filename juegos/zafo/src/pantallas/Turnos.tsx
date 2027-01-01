import { useCallback, useEffect, useRef, useState } from 'react';
import { cartaDe } from '../cartas';
import { codigoDe } from '../nube';
import { Arriba, Pestanas } from '../piezas/Arriba';
import { useAvisos } from '../piezas/Avisos';
import { Carta } from '../piezas/Carta';
import { NoGusta } from '../piezas/NoGusta';
import { Repite, seOye, useLee } from '../piezas/Voz';
import { IconoModo, Reverso } from '../piezas/Trazos';
import { Cara } from '../piezas/Persona';
import { aro, coloresDe, estalla } from '../efectos';
import type { Estado } from '../tipos';
import { tragoDeJugada } from '../tragos';
import { T, cronicaTurno, loQueQueda, mensajeError } from '../textos';
import { useTic, type Conexion } from '../useSala';
import { cerradasNuevas, sigueDe } from '../utiles';
import { Marcador } from './Marcador';

/** Pregunta o reto: una carta a la vez, en la pantalla de todos, y el turno va pasando. */
export function Turnos({ estado, conexion, alSalir }: { estado: Estado; conexion: Conexion; alSalir: (m?: string) => void }) {
  const { sala, yo, jugadores, jugadas } = estado;
  const { accion, ahora } = conexion;
  useTic(5000);
  const [marcador, setMarcador] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [avisar, avisos] = useAvisos(marcador);
  const anterior = useRef<Estado | null>(null);

  const nombre = useCallback((id: string) => jugadores.find(j => j.id === id)?.nombre ?? '', [jugadores]);
  const mio = sala.turno === yo.id;
  const quien = nombre(sala.turno ?? '');
  const abierta = jugadas.find(g => g.estado === 'aceptada');
  const carta = abierta && cartaDe(abierta);
  const sigue = sigueDe(jugadores, sala.turno);
  const leer = carta && !carta.picante ? abierta.propia ?? carta.texto : ''; // las subidas de tono no se dicen en voz alta
  useLee(leer);

  useEffect(() => {
    for (const g of cerradasNuevas(anterior.current, estado)) if (g.para !== yo.id || g.estado === 'vencida') avisar({ texto: cronicaTurno(g, yo.id, nombre, cartaDe(g)) + tragoDeJugada(g, estado), carta: g.propia ? undefined : g.carta });
    anterior.current = estado;
  }, [estado, yo.id, nombre, avisar]);

  const hacer = async (que: 'pregunta' | 'reto' | 'listo' | 'paso' | 'saltar') => {
    if (ocupado) return;
    setOcupado(true);
    try { await accion('turno', { p_sala: sala.id, p_accion: que }); }
    catch (e) { avisar({ texto: mensajeError(codigoDe(e)), malo: true }); }
    finally { setOcupado(false); }
  };

  return (
    <main className="pantalla mesa">
      <Arriba estado={estado} conexion={conexion} alSalir={alSalir} sub={loQueQueda(sala, ahora())} />
      <Pestanas va={marcador ? 'marcador' : 'juego'} ir={p => setMarcador(p === 'marcador')} de={[{ id: 'juego', t: T.juego, icono: 'cartas' }, { id: 'marcador', t: T.marcador, icono: 'copa' }]} />

      {marcador ? <Marcador estado={estado} conexion={conexion} /> : (
        <section className="turno" aria-label={T.juego}>
          <div key={sala.turno} className="turno-quien entra" aria-live="polite">
            <Cara i={jugadores.findIndex(j => j.id === sala.turno)} grande />
            <h1>{mio ? T.teToca : T.leToca(quien)}</h1>
          </div>
          {carta ? (
            <div className="escena">{seOye(leer) && <Repite suelta texto={leer} />}<i className={`rayos f-${carta.familia}`} aria-hidden="true" /><div className="tapete">
              <div key={abierta.id} className="voltea nueva" onAnimationEnd={e => { if (e.animationName === 'voltea') { const c = e.currentTarget.querySelector('.carta'); aro(c, coloresDe(c)[0], 190); } }}><div className="cara-carta"><Carta num={carta.num} propia={abierta.propia} /></div><div className="cara-reverso"><Reverso /></div></div>
            </div></div>
          ) : mio ? (
            <div className="elegir entra">
              <button type="button" className="elige f-pregunta" disabled={ocupado} onClick={() => hacer('pregunta')}><IconoModo tipo="verdad" /><b>{T.pregunta}</b><span>{T.masPuntos(1)}</span></button>
              <button type="button" className="elige f-reto" disabled={ocupado} onClick={() => hacer('reto')}><IconoModo tipo="turbo" /><b>{T.reto}</b><span>{T.masPuntos(2)}</span></button>
            </div>
          ) : (
            <div className="escena"><div className="tapete"><div className="baila"><div className="reverso-solo"><Reverso /></div></div></div></div>
          )}
          <div className="columna turno-abajo">
            {mio && carta && <>
              <button type="button" className="boton amarillo" disabled={ocupado} onClick={e => { estalla(e.currentTarget); void hacer('listo'); }}>{carta.familia === 'pregunta' ? T.yaConteste : T.yaLoHice} ({T.masPuntos(carta.familia === 'pregunta' ? 1 : 2)})</button>
              <button type="button" className="enlace" disabled={ocupado} onClick={() => hacer('paso')}>{T.paso}</button>
            </>}
            {mio && !carta && <p className="suave centrado">{T.escoge}</p>}
            {!mio && !carta && <p className="centrado"><strong>{T.escogiendo(quien)}</strong></p>}
            {abierta && carta && !abierta.propia && !carta.picante && <NoGusta key={carta.num} de="carta" num={carta.num} />}
            {!mio && <p className="suave centrado">{sigue?.id === yo.id ? T.sigues : T.sigue(sigue?.nombre ?? '')}</p>}
            {!mio && sala.saltar && new Date(sala.saltar).getTime() <= ahora() && <button type="button" className="enlace" disabled={ocupado} onClick={() => hacer('saltar')}>{T.saltar(quien)}</button>}
          </div>
        </section>
      )}
      {avisos}
    </main>
  );
}
