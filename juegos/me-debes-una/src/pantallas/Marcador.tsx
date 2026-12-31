import { useRef, useState, type CSSProperties } from 'react';
import { CARTAS } from '../cartas';
import { compartir, enlaceSala } from '../compartir';
import { useAcomodo } from '../efectos';
import { Icono } from '../piezas/Icono';
import { Cara } from '../piezas/Persona';
import { Renglon, Renglones } from '../piezas/Renglon';
import { conFichas } from '../baraja';
import { fichasDe } from '../mesas';
import type { Estado } from '../tipos';
import { R, T, cronicaTurno, esJuntos } from '../textos';
import { B } from '../textosBaraja';
import type { Conexion } from '../useSala';
import { abierta, lugares, tiempoRestante } from '../utiles';

/** Quién va ganando. Lo demás de la sala vive en su menú (MenuSala). */
export function Marcador({ estado, conexion }: { estado: Estado; conexion: Conexion }) {
  const { sala, yo, jugadores } = estado;
  const [mensaje, setMensaje] = useState('');
  const activos = jugadores.filter(j => j.activo).length;
  const porTurnos = sala.tipo === 'verdad', juntos = esJuntos(sala.tipo) && !porTurnos;
  const cerradas = porTurnos ? estado.jugadas.filter(g => !abierta(g)) : [];
  const orden = lugares(jugadores), mejor = orden[0]?.puntos ?? 0, tope = sala.meta ?? Math.max(mejor, 1);

  // En los de casino los puntos se dan hasta la última mano: mientras, se ve cuántas fichas trae cada quien.
  const m = estado.mesa, corre = !!m && m.fase === 'correr' && new Date(m.saltar).getTime() > conexion.ahora();
  const fichas = m && conFichas(m.juego) ? Object.fromEntries(m.asientos.map(a => [a.id, fichasDe(m, a, corre) - a.fiado])) : null;

  const lista = useRef<HTMLOListElement>(null);
  useAcomodo(lista, orden.map(j => j.id).join());

  const invitar = async () => {
    const r = await compartir(T.invitacion(yo.nombre, sala.nombre), enlaceSala(sala.codigo));
    setMensaje(r === 'copiado' ? T.copiado : r === 'fallo' ? T.noCopio(sala.codigo) : '');
  };

  return (
    <div className="columna entra">
      <ol ref={lista} className="marcador">
        {orden.map(j => (
          <li key={j.id} data-k={j.id} data-yo={j.id === yo.id || undefined} style={{ '--va': Math.min(1, Math.max(0, j.puntos / tope)) } as CSSProperties}>
            {mejor > 0 && <span className="lugar">{T.lugar(j.lugar)}</span>}
            <Cara nombre={j.nombre} i={jugadores.findIndex(x => x.id === j.id)} />
            <span className="nombre"><b>{j.id === yo.id ? T.tu(j.nombre) : j.nombre}</b>{fichas ? <small>{B.fichas(fichas[j.id] ?? 0)}</small> : !juntos && <small>{porTurnos ? T.cumplio(j.cumplidas) : T.cartasMano(j.cartas)}{j.escudo ? `, ${T.conEscudo.toLowerCase()}` : ''}</small>}</span>
            {j.lugar === 1 && mejor > 0 && <span className="corona"><Icono de="corona" tam={26} /></span>}
            <span className="puntos">{j.puntos}</span>
          </li>
        ))}
      </ol>
      {fichas && <p className="suave centrado">{B.fichasPuntos}</p>}
      {yo.proximaCarta && estado.mano.length < 10 && <p className="suave centrado">{T.proximaCarta(tiempoRestante(yo.proximaCarta, conexion.ahora()))}</p>}
      {sala.modo === 'amigos' && activos < 10 && <Renglones><Renglon icono="compartir" color="verde" t={T.invitarMas} sub={(juntos ? R.invitaMas : porTurnos ? T.invitaMasTurno : T.invitaMasSub)(sala.codigo, sala.tipo)} alTocar={invitar} /></Renglones>}
      <p className="mensaje" role="status">{mensaje}</p>
      {cerradas.length > 0 && <section><h2 className="subtitulo">{T.ultimo}</h2><ul className="cronica">{cerradas.slice(0, 8).map(g => <li key={g.id} className={`f-${CARTAS[g.carta].familia}`}>{cronicaTurno(g, yo.id, id => jugadores.find(j => j.id === id)?.nombre ?? '', CARTAS[g.carta])}</li>)}</ul></section>}
    </div>
  );
}
