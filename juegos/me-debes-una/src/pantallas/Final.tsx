import { useEffect, useState, type CSSProperties } from 'react';
import { codigoDe } from '../nube';
import { CambiarJuego } from '../piezas/ListaModos';
import { MenuSala } from '../piezas/MenuSala';
import { Cara } from '../piezas/Persona';
import { Atras } from '../piezas/Renglon';
import { suena } from '../sonidos';
import type { Estado } from '../tipos';
import { R, T, esJuntos, mensajeError } from '../textos';
import type { Conexion } from '../useSala';
import { colorDe, lugares } from '../utiles';
import { Falla } from '../piezas/Falla';

const PAPEL = ['#ffc42e', '#2257e8', '#6d3be0', '#d4264a', '#ff8432', '#36cc80'];

export function Final({ estado, conexion, alSalir, entrarA }: { estado: Estado; conexion: Conexion; alSalir: (m?: string) => void; entrarA: (id: string, codigo: string) => void }) {
  const { sala, yo, jugadores } = estado;
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const juntos = esJuntos(sala.tipo);
  const orden = lugares(jugadores);
  const primeros = orden.filter(j => j.lugar === 1);
  // Entre dos, en los juegos de adivinarle al otro los dos ganan lo mismo: es un equipo.
  const equipo = orden.length === 2 && primeros.length === 2 && primeros[0].puntos > 0 && ['prohibida', 'mimica', 'sintonia'].includes(sala.tipo);
  const titulo = equipo ? T.equipo : primeros.length > 1 ? T.empate : primeros[0]?.id === yo.id ? T.ganaste : T.gano(primeros[0]?.nombre ?? '');
  const gane = primeros.some(j => j.id === yo.id);
  useEffect(() => suena(gane ? 'gana' : 'termina', { cuando: 0.3 }), [gane]);
  // En el podio el primer lugar va al centro.
  const podio = orden.length > 2 ? [orden[1], orden[0], orden[2]] : orden;

  const revancha = async () => {
    if (ocupado) return;
    setOcupado(true); setError('');
    try { const r = await conexion.accion<{ sala: string; codigo: string }>('revancha', { p_sala: sala.id }); entrarA(r.sala, r.codigo); }
    catch (e) { setError(mensajeError(codigoDe(e))); setOcupado(false); }
  };

  // En los juegos de todos juntos se sigue en la misma sala: nadie tiene que volver a entrar.
  const otraVez = async () => {
    if (ocupado) return;
    setOcupado(true); setError('');
    try { await conexion.accion('cambiar', { p_sala: sala.id, p_tipo: sala.tipo, p_estado: 'terminada' }); }
    catch (e) { setError(mensajeError(codigoDe(e))); setOcupado(false); }
  };

  return (
    <main className="pantalla final">
      <div className="papelitos" aria-hidden="true">{Array.from({ length: 18 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, background: PAPEL[i % 6], animationDelay: `${(i * 0.17) % 1.6}s`, animationDuration: `${2.4 + (i % 5) * 0.35}s` }} />)}</div>
      <div className="columna crece">
        <header className="barra-arriba"><Atras nombre={T.irInicio} alTocar={() => alSalir()} /><p>{T.fin(sala.nombre)}</p><MenuSala estado={estado} conexion={conexion} alSalir={alSalir} /></header>
        <h1 className="titulo centrado">{titulo}</h1>
        {equipo && <p className="suave centrado">{T.equipoSub(orden[0].puntos + orden[1].puntos)}</p>}
        <div className="podio">
          {podio.map(j => {
            const i = jugadores.findIndex(x => x.id === j.id);
            return (
              <div key={j.id} className="escalon" style={{ '--alto': `${{ 1: 170, 2: 118, 3: 82 }[j.lugar] ?? 82}px`, '--color': colorDe(i), animationDelay: `${(3 - Math.min(j.lugar, 3)) * 0.35}s` } as CSSProperties}>
                <Cara nombre={j.nombre} i={i} grande /><b className="nombre">{j.nombre}</b>
                <div className="barra"><span>{j.puntos}</span><small>{T.lugar(j.lugar)}</small></div>
              </div>
            );
          })}
        </div>
        {orden.length > 3 && <ol className="marcador">{orden.slice(3).map(j => (
          <li key={j.id} data-yo={j.id === yo.id || undefined}><span className="lugar">{T.lugar(j.lugar)}</span><Cara nombre={j.nombre} i={jugadores.findIndex(x => x.id === j.id)} /><span className="nombre"><b>{j.nombre}</b>{(!juntos || sala.tipo === 'verdad') && <small>{T.cumplio(j.cumplidas)}</small>}</span><span className="puntos">{j.puntos}</span></li>
        ))}</ol>}
        <div className="pie en-columna">
          {error && <Falla>{error}</Falla>}
          {juntos ? <>
            <button type="button" className="boton amarillo" disabled={ocupado} onClick={otraVez}>{R.otraVez}</button>
            <CambiarJuego estado={estado} conexion={conexion} />
          </> : <button type="button" className="boton amarillo" disabled={ocupado} onClick={revancha}>{sala.revancha ? T.revanchaLista : T.revancha}</button>}
        </div>
      </div>
    </main>
  );
}
