import { useState } from 'react';
import { compartir, enlaceSala } from '../compartir';
import { codigoDe } from '../nube';
import { AvisameCuandoEntren } from '../piezas/AvisosCel';
import { EnlaceBorrar } from '../piezas/BorrarSala';
import { CambiarJuego } from '../piezas/ListaModos';
import { IconoModo } from '../piezas/Carta';
import { Hoja } from '../piezas/Hoja';
import { NombreSala } from '../piezas/NombreSala';
import { Cara } from '../piezas/Persona';
import { Qr } from '../piezas/Qr';
import type { Estado } from '../tipos';
import { R, T, comoVa, esJuntos, mensajeError, minimoDe, modoDe } from '../textos';
import type { Conexion } from '../useSala';

export function Espera({ estado, conexion, alSalir }: { estado: Estado; conexion: Conexion; alSalir: (m?: string) => void }) {
  const { sala, yo, jugadores } = estado;
  const [mensaje, setMensaje] = useState('');
  const [qr, setQr] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const pareja = sala.modo === 'pareja';
  const otro = jugadores.find(j => j.id !== yo.id);
  const creador = jugadores.find(j => j.creador);
  const caliente = sala.tipo === 'caliente', modo = modoDe(sala.tipo);
  const juntos = esJuntos(sala.tipo), faltan = minimoDe(sala.tipo) - jugadores.length;
  const faltaAceptar = caliente && !jugadores.every(j => j.aceptaPicantes);

  const hacer = async (funcion: string, args: Record<string, unknown> = {}) => {
    if (ocupado) return false;
    setOcupado(true); setMensaje('');
    try { await conexion.accion(funcion, { p_sala: sala.id, ...args }); return true; }
    catch (e) { setMensaje(mensajeError(codigoDe(e))); return false; }
    finally { setOcupado(false); }
  };
  const invitar = async () => {
    const r = await compartir(T.invitacion(yo.nombre, sala.nombre), enlaceSala(sala.codigo));
    setMensaje(r === 'copiado' ? T.copiado : r === 'fallo' ? T.noCopio(sala.codigo) : '');
  };

  return (
    <main className="pantalla entra">
      <div className="columna crece">
        <button type="button" className="volver" onClick={() => alSalir()}>{T.volver}</button>
        <h1 className="titulo">{T.pasaCodigo}</h1>
        <div className="ficha-codigo">
          <NombreSala sala={sala} conexion={conexion} />
          <div className="codigo-grande" aria-label={Array.from(sala.codigo).join(' ')}>{sala.codigo}</div>
          <div className="opciones">
            <button type="button" className="boton oscuro" onClick={invitar}>{T.compartir}</button>
            <button type="button" className="boton oscuro" onClick={() => setQr(true)}>{T.verQr}</button>
          </div>
        </div>
        <p className="mensaje" role="status">{mensaje}</p>
        <h2 className="subtitulo">{pareja ? (jugadores.length === 2 ? T.yaEstanLosDos : T.faltaPareja) : T.vanDe10(jugadores.length)}</h2>
        <ul className="gente">
          {jugadores.map((j, i) => (
            <li key={j.id} data-largo={Array.from(j.nombre).length > 8 || undefined}>
              <Cara nombre={j.nombre} i={i} />
              <span className="nombre">{j.id === yo.id ? T.tu(j.nombre) : j.nombre}</span>
              {sala.soyCreador && j.id !== yo.id && <button type="button" className="equis" aria-label={T.sacar(j.nombre)} onClick={() => hacer('sacar', { p_jugador: j.id })}>
                <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M5 5 L19 19 M19 5 L5 19" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>
              </button>}
            </li>
          ))}
        </ul>
        {sala.soyCreador && faltan > 0 && <AvisameCuandoEntren />}
        {pareja && otro && (
          <label className="panel interruptor">
            <span><strong>{caliente ? T.calientes : T.picantes}</strong><small>{caliente ? T.calientesSub : T.picantesSub}</small>
              {(yo.aceptaPicantes || otro.aceptaPicantes) && <small className="nota-picante">{yo.aceptaPicantes && otro.aceptaPicantes ? T.picantesListas : yo.aceptaPicantes ? T.picantesFalta(otro.nombre) : T.picantesElla(otro.nombre)}</small>}</span>
            <input type="checkbox" role="switch" checked={yo.aceptaPicantes} disabled={ocupado} onChange={e => hacer('picantes', { p_acepto: e.target.checked })} />
          </label>
        )}
        <div className="crece" />
        <div className="modo-sala" role="group" aria-label={T.modoSala}><span className={`modo-icono f-${modo.color}`}><IconoModo tipo={sala.tipo} /></span><span><b>{modo.t}</b>{comoVa(sala)}</span></div>
        {sala.soyCreador
          ? <button type="button" className="boton verde" disabled={ocupado || faltan > 0 || faltaAceptar} onClick={() => hacer('empezar')}>{faltan > 0 ? (minimoDe(sala.tipo) > 2 ? R.faltanPersonas(faltan) : T.faltaAlguien) : faltaAceptar ? T.faltaAceptar : juntos ? T.empezar : ocupado ? T.repartiendo : T.repartir}</button>
          : <p className="centrado"><strong>{(juntos ? T.empiezaA : T.esperaA)(creador?.nombre ?? '')}</strong></p>}
        {juntos && <CambiarJuego estado={estado} conexion={conexion} enlace />}
        <button type="button" className="enlace" onClick={async () => { if (await hacer('salir')) alSalir(); }}>{T.salirSala}</button>
        <EnlaceBorrar id={sala.id} nombre={sala.nombre} con={jugadores.filter(j => j.activo && j.id !== yo.id).map(j => j.nombre)} alSalir={alSalir} />
      </div>
      {qr && <Hoja titulo={sala.codigo} alCerrar={() => setQr(false)}><Qr texto={enlaceSala(sala.codigo)} titulo={T.verQr} /><p className="centrado">{T.qrSub}</p></Hoja>}
    </main>
  );
}
