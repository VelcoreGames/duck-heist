import { useEffect, useState } from 'react';
import { codigoDe, haySesion, llamar, miCorreo } from '../nube';
import { Cuenta } from '../piezas/Cuenta';
import { Falla } from '../piezas/Falla';
import { Hoja } from '../piezas/Hoja';
import { Icono } from '../piezas/Icono';
import { Cara } from '../piezas/Persona';
import { Atras } from '../piezas/Renglon';
import { IconoModo } from '../piezas/Trazos';
import { T, lista, mensajeError, modoDe } from '../textos';
import { G } from '../textosGente';
import type { Historial as Datos } from '../tipos';

/** "Hoy", "Ayer", "sáb 12 dic" o, si ya es de otro año, también el año. */
export function cuando(iso: string, ahora = new Date()) {
  const d = new Date(iso), dia = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(), hace = Math.round((dia(ahora) - dia(d)) / 864e5);
  return hace === 0 ? G.hoy : hace === 1 ? G.ayer : d.toLocaleDateString('es-MX', { weekday: hace < 7 ? 'long' : undefined, day: 'numeric', month: 'short', year: d.getFullYear() === ahora.getFullYear() ? undefined : 'numeric' });
}

/** Quién gana más y las últimas partidas. Con `sala`, solo entre quienes están ahí. */
export function LoJugado({ sala }: { sala?: string }) {
  const [d, setD] = useState<Datos | null>(null), [error, setError] = useState(''), [vez, setVez] = useState(0), [borra, setBorra] = useState(false), [ocupado, setOcupado] = useState(false);
  useEffect(() => {
    let vivo = true;
    if (!haySesion()) return setD({ gente: [], partidas: [] });
    setError('');
    llamar<Datos>('historial', sala ? { p_sala: sala } : {}, { crear: false }).then(r => { if (vivo) setD(r); }, e => { if (vivo) setError(mensajeError(codigoDe(e))); });
    return () => { vivo = false; };
  }, [sala, vez]);
  const borrar = async () => {
    if (ocupado) return;
    setOcupado(true); setError('');
    try { await llamar('historial_borrar', {}, { crear: false }); setBorra(false); setVez(v => v + 1); }
    catch (e) { setError(mensajeError(codigoDe(e))); }
    finally { setOcupado(false); }
  };
  if (!d) return error ? <><Falla>{error}</Falla><button type="button" className="boton oscuro" onClick={() => setVez(v => v + 1)}>{T.reintentar}</button></> : <p className="suave" role="status">{G.buscando}</p>;
  if (!d.partidas.length) return <div className="vacio"><Icono de="copa" tam={54} /><h2>{G.vacio}</h2><p>{sala ? G.vacioSala : G.vacioSub}</p></div>;
  return <>
    <section className="columna-corta" aria-label={G.quienGana}>
      <h2 className="subtitulo">{G.quienGana}</h2>
      <ol className="ganadores">{d.gente.map((q, i) => (
        <li key={i} data-yo={q.yo || undefined}>
          <Cara i={i} cual={q.cara ?? i} color={q.color ?? i} grande />
          <span className="nombre"><b>{q.yo ? T.tu(q.nombre) : q.nombre}</b><small>{(q.yo ? G.tuGano : G.gano)(q.gano, q.jugo)}</small>{q.mejor && <small className="lo-suyo"><IconoModo tipo={q.mejor.tipo} />{(q.yo ? G.tuMejor : G.mejorEn)(modoDe(q.mejor.tipo).t)}</small>}</span>
          {q.noches > 0 && <span className="noches"><b>{q.noches}</b><small>{G.noches(q.noches).replace(/^\d+ /, '')}</small></span>}
        </li>
      ))}</ol>
    </section>
    <section className="columna-corta" aria-label={G.ultimas}>
      <h2 className="subtitulo">{G.ultimas}</h2>
      <ol className="partidas">{d.partidas.map(p => {
        const gano = p.gente.filter(q => q.gano), yo = gano.some(q => q.yo), ellos = gano.filter(q => !q.yo).map(q => q.nombre), con = p.gente.filter(q => !q.yo && !q.gano).map(q => q.nombre);
        return (
          <li key={p.id}>
            <span className={`modo-icono f-${p.tipo === 'noche' ? 'ultima' : modoDe(p.tipo).color}`}>{p.tipo === 'noche' ? <Icono de="luna" tam={30} /> : <IconoModo tipo={p.tipo} />}</span>
            <span className="nombre"><b>{p.tipo === 'noche' ? G.unaNoche : modoDe(p.tipo).t}</b><small className={yo ? 'gane' : undefined}>{yo ? (ellos.length ? G.ganasteCon(lista(ellos)) : G.ganaste) : ellos.length ? G.ganaron(lista(ellos), ellos.length > 1) : G.sinGanador}</small>{con.length > 0 && <small>{G.con(lista(con))}</small>}</span>
            <time dateTime={p.jugada}>{cuando(p.jugada)}</time>
          </li>
        );
      })}</ol>
    </section>
    {!sala && <>
      <p className="suave">{miCorreo() ? G.guardadoEn : G.guardadoAqui} {G.calientesNo}</p>
      <button type="button" className="enlace" onClick={() => setBorra(true)}>{G.borrarMio}</button>
      {borra && <Hoja titulo={G.borrarSeguro} alCerrar={() => setBorra(false)}>
        <p>{G.borrarMioSub}</p>
        {error && <Falla>{error}</Falla>}
        <div className="opciones"><button type="button" className="boton amarillo" onClick={() => setBorra(false)}>{T.mejorNo}</button><button type="button" className="boton rojo" disabled={ocupado} onClick={borrar}>{ocupado ? G.borrando : G.siBorrar}</button></div>
      </Hoja>}
    </>}
  </>;
}

/** La página del historial, desde la entrada. */
export function Historial({ alVolver }: { alVolver: () => void }) {
  return (
    <main className="pantalla">
      <div className="columna crece">
        <header className="barra-arriba"><Atras nombre={T.volver} alTocar={alVolver} /><h1 className="titulo">{G.historial}</h1></header>
        <LoJugado />
        {!miCorreo() && <div className="historial-cuenta"><Cuenta ofrecer={false} para={G.conGoogle} sala="" alSalir={() => {}} /></div>}
      </div>
    </main>
  );
}

/** El mismo historial desde una sala: solo entre quienes están ahí. */
export const HojaHistorial = ({ sala, alCerrar }: { sala: string; alCerrar: () => void }) => <Hoja titulo={G.historial} alCerrar={alCerrar}><p className="suave">{G.historialSala}</p><LoJugado sala={sala} /></Hoja>;
