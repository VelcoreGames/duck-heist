import { useState } from 'react';
import { compartir, enlaceSala } from '../compartir';
import { codigoDe } from '../nube';
import { EnlaceBorrar } from '../piezas/BorrarSala';
import { Hoja } from '../piezas/Hoja';
import { NombreSala } from '../piezas/NombreSala';
import { Cara } from '../piezas/Persona';
import type { Estado } from '../tipos';
import { T, mensajeError } from '../textos';
import type { Conexion } from '../useSala';
import { lugares, tiempoRestante } from '../utiles';
import { Guia } from './Guia';

export function Marcador({ estado, conexion, alSalir }: { estado: Estado; conexion: Conexion; alSalir: (m?: string) => void }) {
  const { sala, yo, jugadores } = estado;
  const [saliendo, setSaliendo] = useState(false);
  const [guia, setGuia] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const activos = jugadores.filter(j => j.activo).length;

  const salir = async () => {
    try { await conexion.accion('salir', { p_sala: sala.id }); alSalir(); }
    catch (e) { setSaliendo(false); setMensaje(mensajeError(codigoDe(e))); }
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
            <span className="nombre"><b>{j.id === yo.id ? T.tu(j.nombre) : j.nombre}</b><small>{T.cartasMano(j.cartas)}{j.escudo ? `, ${T.conEscudo.toLowerCase()}` : ''}</small></span>
            <span className="puntos">{j.puntos}</span>
          </li>
        ))}
      </ol>
      {yo.proximaCarta && estado.mano.length < 10 && <p className="suave centrado">{T.proximaCarta(tiempoRestante(yo.proximaCarta, conexion.ahora()))}</p>}
      {sala.modo === 'amigos' && activos < 10 && (
        <div className="panel"><strong>{T.invitaMas}</strong><p className="sin-margen">{T.invitaMasSub(sala.codigo)}</p><button type="button" className="boton oscuro" onClick={invitar}>{T.compartir}</button></div>
      )}
      <p className="mensaje" role="status">{mensaje}</p>
      <section><h2 className="subtitulo">{T.comoSeJuega}</h2><ul className="reglas">{T.reglas.map(r => <li key={r}>{r}</li>)}</ul></section>
      <button type="button" className="boton oscuro" onClick={() => setGuia(true)}>{T.verGuia}</button>
      <button type="button" className="enlace" onClick={() => alSalir()}>{T.irInicio}</button>
      <button type="button" className="enlace" onClick={() => setSaliendo(true)}>{T.salirPartida}</button>
      <EnlaceBorrar id={sala.id} nombre={sala.nombre} con={jugadores.filter(j => j.activo && j.id !== yo.id).map(j => j.nombre)} alSalir={alSalir} />
      {guia && <Guia repaso duracion={sala.duracion} rival={jugadores.find(j => j.activo && j.id !== yo.id)?.nombre ?? ''} alTerminar={() => setGuia(false)} />}
      {saliendo && (
        <Hoja titulo={T.salirSeguro} alCerrar={() => setSaliendo(false)}>
          <p>{T.salirSub}</p>
          <div className="opciones"><button type="button" className="boton amarillo" onClick={() => setSaliendo(false)}>{T.meQuedo}</button><button type="button" className="boton rojo" onClick={salir}>{T.siSalir}</button></div>
        </Hoja>
      )}
    </div>
  );
}
