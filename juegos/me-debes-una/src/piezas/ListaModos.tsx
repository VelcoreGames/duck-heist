import { useState } from 'react';
import { codigoDe } from '../nube';
import type { Estado, Tipo } from '../tipos';
import { MODOS, R, T, mensajeError } from '../textos';
import type { Conexion } from '../useSala';
import { IconoModo } from './Carta';
import { Hoja } from './Hoja';

/** Los modos de juego en botones grandes. `noSePuede` explica por qué uno está apagado. */
export function ListaModos({ modos, escoger, noSePuede = () => '' }: { modos: typeof MODOS; escoger: (t: Tipo) => void; noSePuede?: (t: Tipo) => string }) {
  return <>{modos.map(m => {
    const no = noSePuede(m.id);
    return (
      <button key={m.id} type="button" className={`modo-juego f-${m.color}`} disabled={!!no} onClick={() => escoger(m.id)}>
        <IconoModo tipo={m.id} /><span><b>{m.t}</b>{no || m.sub}</span>
      </button>
    );
  })}</>;
}

/** Cambia de juego sin salir de la sala: antes de empezar, a media partida o al terminar. */
export function CambiarJuego({ estado: { sala, jugadores }, conexion, enlace = false }: { estado: Estado; conexion: Conexion; enlace?: boolean }) {
  const [abierta, setAbierta] = useState(false);
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const pocos = sala.modo === 'pareja' || (sala.estado !== 'espera' && jugadores.filter(j => j.activo).length < 3);
  const cambiar = async (tipo: Tipo) => {
    if (ocupado) return;
    setOcupado(true); setError('');
    try { await conexion.accion('cambiar', { p_sala: sala.id, p_tipo: tipo, p_estado: sala.estado }); setAbierta(false); }
    catch (e) { setError(mensajeError(codigoDe(e))); }
    finally { setOcupado(false); }
  };
  return <>
    <button type="button" className={enlace ? 'enlace' : 'boton oscuro'} onClick={() => { setError(''); setAbierta(true); }}>{R.cambiar}</button>
    {abierta && (
      <Hoja titulo={R.cambiar} alCerrar={() => setAbierta(false)}>
        <p className="suave">{sala.estado === 'espera' ? R.cambiarEspera : sala.estado === 'jugando' ? R.cambiarJugando : R.cambiarFinal}</p>
        {error && <p className="error" role="alert">{error}</p>}
        <ListaModos modos={MODOS.filter(m => m.juntos)} escoger={cambiar} noSePuede={t => (t === sala.tipo && sala.estado !== 'terminada' ? R.jugando : pocos && MODOS.find(m => m.id === t)?.minimo ? R.deTres : '')} />
        <button type="button" className="enlace" onClick={() => setAbierta(false)}>{T.cerrar}</button>
      </Hoja>
    )}
  </>;
}
