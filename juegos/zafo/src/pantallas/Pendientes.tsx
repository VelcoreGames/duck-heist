import { useState, type ReactNode } from 'react';
import { CARTAS } from '../cartas';
import { compartir, enlaceSala } from '../compartir';
import { codigoDe } from '../nube';
import { Carta } from '../piezas/Carta';
import type { Estado, Jugada } from '../tipos';
import { T, cronica, mensajeError } from '../textos';
import type { Conexion } from '../useSala';
import { abierta, porHacer, tiempoRestante } from '../utiles';

export function Pendientes({ estado, conexion, ver, fallo }: { estado: Estado; conexion: Conexion; ver: (g: Jugada) => void; fallo: (m: string) => void }) {
  const { yo, sala } = estado;
  const [ocupada, setOcupada] = useState('');
  const nombre = (id: string) => estado.jugadores.find(j => j.id === id)?.nombre ?? '';
  const queda = (g: Jugada) => tiempoRestante(g.vence, conexion.ahora());
  const { responder, cumplir, confirmar } = porHacer(estado);
  const mias = estado.jugadas.filter(g => g.de === yo.id && (g.estado === 'lanzada' || g.estado === 'aceptada'));
  const falta = estado.jugadas.filter(g => g.para === yo.id && g.estado === 'por_confirmar');
  const ajenas = estado.jugadas.filter(g => abierta(g) && g.de !== yo.id && g.para !== yo.id);
  const cerradas = estado.jugadas.filter(g => !abierta(g));

  const hacer = async (g: Jugada, funcion: string, args: Record<string, unknown> = {}) => {
    if (ocupada) return;
    setOcupada(g.id);
    try { await conexion.accion(funcion, { p_jugada: g.id, ...args }); }
    catch (e) { fallo(mensajeError(codigoDe(e))); }
    finally { setOcupada(''); }
  };
  const avisarle = async (g: Jugada) => {
    const r = await compartir(T.aviso(CARTAS[g.carta].nombre), enlaceSala(sala.codigo));
    if (r === 'copiado') fallo(T.copiado); else if (r === 'fallo') fallo(T.noCopio(sala.codigo));
  };

  const fila = (g: Jugada, quien: string, detalle: string, botones?: ReactNode) => (
    <li key={g.id} className="pendiente">
      <span className="mini-carta" aria-hidden="true"><Carta num={g.carta} mini /></span>
      <div className="pendiente-texto">
        <h3>{CARTAS[g.carta].nombre}</h3>
        <p className="suave">{quien}</p>
        <p>{CARTAS[g.carta].texto}</p>
        {g.nota && <p className="globo-nota">{g.nota}</p>}
        {g.trato && <p className="globo-nota trato">{T.cambio(g.trato)}</p>}
        {g.respuesta && !g.trato && <p className="suave">{`${CARTAS[g.respuesta].nombre}: ${CARTAS[g.respuesta].texto}`}</p>}
        <p className="suave">{detalle}</p>
        {botones && <div className="opciones">{botones}</div>}
      </div>
    </li>
  );
  const grupo = (titulo: string, lista: ReactNode[]) => lista.length > 0 && <section><h2 className="subtitulo">{titulo}</h2><ul className="pendientes">{lista}</ul></section>;

  return (
    <div className="columna entra">
      {estado.jugadas.length === 0 && <div className="vacio"><h2>{T.nadaPendiente}</h2><p>{T.nadaPendienteSub}</p></div>}
      {grupo(T.tocaResponder, responder.map(g => fila(g, T.de(nombre(g.de)), T.teQuedan(queda(g)), <button type="button" className="boton amarillo" onClick={() => ver(g)}>{T.ver}</button>)))}
      {grupo(T.confirma, confirmar.map(g => fila(g, T.para(nombre(g.para)), T.seConfirma(queda(g)), <>
        <button type="button" className="boton verde" disabled={!!ocupada} onClick={() => hacer(g, 'confirmar', { p_ok: true })}>{T.siCumplio}</button>
        {g.rechazos === 0 && <button type="button" className="boton oscuro" disabled={!!ocupada} onClick={() => hacer(g, 'confirmar', { p_ok: false })}>{T.todaviaNo}</button>}
      </>)))}
      {grupo(T.tocaCumplir, cumplir.map(g => fila(g, T.de(nombre(g.de)), T.teQuedan(queda(g)), <button type="button" className="boton amarillo" data-suena="va" disabled={!!ocupada} onClick={() => hacer(g, 'cumplir')}>{T.yaCumpli}</button>)))}
      {grupo(T.falta, falta.map(g => fila(g, T.de(nombre(g.de)), T.seConfirma(queda(g)))))}
      {grupo(T.esperandoA, mias.map(g => fila(g, T.para(nombre(g.para)), g.estado === 'lanzada' ? T.sinResponder(queda(g)) : T.laVaACumplir(queda(g)),
        g.estado === 'lanzada' ? <button type="button" className="boton oscuro" onClick={() => avisarle(g)}>{T.avisar}</button> : undefined)))}
      {grupo(T.entreOtros, ajenas.map(g => fila(g, T.deA(nombre(g.de), nombre(g.para)), cronica(g, yo.id, nombre, n => CARTAS[n].nombre))))}
      {cerradas.length > 0 && <section><h2 className="subtitulo">{T.ultimo}</h2><ul className="cronica">{cerradas.map(g => <li key={g.id} className={`f-${CARTAS[g.carta].familia}`}>{cronica(g, yo.id, nombre, n => CARTAS[n].nombre)}</li>)}</ul></section>}
    </div>
  );
}
