import { useState } from 'react';
import { CARTAS } from '../cartas';
import { compartir, enlaceSala } from '../compartir';
import { codigoDe } from '../nube';
import { AvisosCel } from '../piezas/AvisosCel';
import { EnlaceBorrar } from '../piezas/BorrarSala';
import { Hoja } from '../piezas/Hoja';
import { CambiarJuego } from '../piezas/ListaModos';
import { NombreSala } from '../piezas/NombreSala';
import { Cara } from '../piezas/Persona';
import type { Estado } from '../tipos';
import { R, T, comoVa, cronicaTurno, esJuntos, mensajeError, modoDe } from '../textos';
import type { Conexion } from '../useSala';
import { abierta, lugares, tiempoRestante } from '../utiles';
import { Guia } from './Guia';

export function Marcador({ estado, conexion, alSalir }: { estado: Estado; conexion: Conexion; alSalir: (m?: string) => void }) {
  const { sala, yo, jugadores } = estado;
  const [saliendo, setSaliendo] = useState(false);
  const [terminando, setTerminando] = useState(false);
  const [guia, setGuia] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const activos = jugadores.filter(j => j.activo).length;
  const porTurnos = sala.tipo === 'verdad', juntos = esJuntos(sala.tipo), juego = estado.ronda?.juego;
  const cerradas = porTurnos ? estado.jugadas.filter(g => !abierta(g)) : [];
  const reglas = juego ? [...R.reglas[juego], ...R.reglasFin] : porTurnos ? T.reglasTurno : sala.picantes ? [...T.reglas, T.reglaPicantes(sala.tipo === 'caliente' ? 'calientes' : 'picantes')] : T.reglas;

  const salir = async () => {
    try { await conexion.accion('salir', { p_sala: sala.id }); alSalir(); }
    catch (e) { setSaliendo(false); setMensaje(mensajeError(codigoDe(e))); }
  };
  const terminar = async () => {
    try { await conexion.accion('acabar', { p_sala: sala.id }); }
    catch (e) { setTerminando(false); setMensaje(mensajeError(codigoDe(e))); }
  };
  const invitar = async () => {
    const r = await compartir(T.invitacion(yo.nombre, sala.nombre), enlaceSala(sala.codigo));
    setMensaje(r === 'copiado' ? T.copiado : r === 'fallo' ? T.noCopio(sala.codigo) : '');
  };

  return (
    <div className="columna entra">
      <NombreSala sala={sala} conexion={conexion} corto />
      <ol className="marcador">
        {lugares(jugadores).map(j => (
          <li key={j.id} data-yo={j.id === yo.id || undefined}>
            <span className="lugar">{T.lugar(j.lugar)}</span>
            <Cara nombre={j.nombre} i={jugadores.findIndex(x => x.id === j.id)} />
            <span className="nombre"><b>{j.id === yo.id ? T.tu(j.nombre) : j.nombre}</b>{!juego && <small>{porTurnos ? T.cumplio(j.cumplidas) : T.cartasMano(j.cartas)}{j.escudo ? `, ${T.conEscudo.toLowerCase()}` : ''}</small>}</span>
            <span className="puntos">{j.puntos}</span>
          </li>
        ))}
      </ol>
      {juntos && <CambiarJuego estado={estado} conexion={conexion} />}
      {yo.proximaCarta && estado.mano.length < 10 && <p className="suave centrado">{T.proximaCarta(tiempoRestante(yo.proximaCarta, conexion.ahora()))}</p>}
      {sala.modo === 'amigos' && activos < 10 && (
        <div className="panel"><strong>{T.invitaMas}</strong><p className="sin-margen">{(juego ? R.invitaMas : porTurnos ? T.invitaMasTurno : T.invitaMasSub)(sala.codigo)}</p><button type="button" className="boton oscuro" onClick={invitar}>{T.compartir}</button></div>
      )}
      <AvisosCel />
      <p className="mensaje" role="status">{mensaje}</p>
      {cerradas.length > 0 && <section><h2 className="subtitulo">{T.ultimo}</h2><ul className="cronica">{cerradas.slice(0, 8).map(g => <li key={g.id} className={`f-${CARTAS[g.carta].familia}`}>{cronicaTurno(g, yo.id, id => jugadores.find(j => j.id === id)?.nombre ?? '', CARTAS[g.carta])}</li>)}</ul></section>}
      <section><h2 className="subtitulo">{T.comoSeJuega}</h2><p className="reglas"><span><strong>{modoDe(sala.tipo).t}.</strong> {comoVa(sala)}</span></p><ul className="reglas">{reglas.map(r => <li key={r}>{r}</li>)}</ul></section>
      {!juntos && <button type="button" className="boton oscuro" onClick={() => setGuia(true)}>{T.verGuia}</button>}
      <button type="button" className="enlace" onClick={() => alSalir()}>{T.irInicio}</button>
      <button type="button" className="enlace" onClick={() => setTerminando(true)}>{T.terminar}</button>
      <button type="button" className="enlace" onClick={() => setSaliendo(true)}>{T.salirPartida}</button>
      <EnlaceBorrar id={sala.id} nombre={sala.nombre} con={jugadores.filter(j => j.activo && j.id !== yo.id).map(j => j.nombre)} alSalir={alSalir} />
      {guia && <Guia repaso sala={sala} rival={jugadores.find(j => j.activo && j.id !== yo.id)?.nombre ?? ''} alTerminar={() => setGuia(false)} />}
      {terminando && (
        <Hoja titulo={T.terminarSeguro} alCerrar={() => setTerminando(false)}>
          <p>{T.terminarSub}</p>
          <div className="opciones"><button type="button" className="boton amarillo" onClick={() => setTerminando(false)}>{T.seguimos}</button><button type="button" className="boton rojo" onClick={terminar}>{T.siTerminar}</button></div>
        </Hoja>
      )}
      {saliendo && (
        <Hoja titulo={T.salirSeguro} alCerrar={() => setSaliendo(false)}>
          <p>{T.salirSub}</p>
          <div className="opciones"><button type="button" className="boton amarillo" onClick={() => setSaliendo(false)}>{T.meQuedo}</button><button type="button" className="boton rojo" onClick={salir}>{T.siSalir}</button></div>
        </Hoja>
      )}
    </div>
  );
}
